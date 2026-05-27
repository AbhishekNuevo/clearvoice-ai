import { useState, useCallback, useEffect, useRef } from 'react';
import { decodeAudioFile } from '../audio/decodeAudio';
import { audioBufferToMono48k } from '../audio/resampleMono';
import { encodeWav } from '../audio/encodeWav';
import {
  initDenoiseWorker,
  enhancePcmInWorker,
  terminateWorker,
  isModelsCached,
} from '../ai/workerClient';
import { trackEvent } from '../services/api';
import { mapWorkerError } from '../constants/errors';
import { logStep, logError, logTiming, logProgress } from '../utils/logger';
import { estimateProcessingTimes, formatEta, formatDuration } from '../utils/timeEstimate';

export function useDenoise({ onToast } = {}) {
  const [status, setStatus] = useState('idle');
  const [stage, setStage] = useState('');
  const [progressText, setProgressText] = useState('');
  const [progressPercent, setProgressPercent] = useState(0);
  const [error, setError] = useState(null);
  const [enhancedAudioUrl, setEnhancedAudioUrl] = useState(null);
  const [enhancedBlob, setEnhancedBlob] = useState(null);
  const abortRef = useRef(false);

  const toast = useCallback(
    (message, type = 'info') => {
      if (!onToast) return;
      if (type === 'error') onToast.error(message);
      else if (type === 'success') onToast.success(message);
      else onToast.info(message);
    },
    [onToast]
  );

  useEffect(() => {
    return () => {
      abortRef.current = true;
      if (enhancedAudioUrl) URL.revokeObjectURL(enhancedAudioUrl);
      terminateWorker();
    };
  }, [enhancedAudioUrl]);

  const reset = useCallback(() => {
    abortRef.current = false;
    if (enhancedAudioUrl) URL.revokeObjectURL(enhancedAudioUrl);
    setStatus('idle');
    setStage('');
    setProgressText('');
    setProgressPercent(0);
    setError(null);
    setEnhancedAudioUrl(null);
    setEnhancedBlob(null);
  }, [enhancedAudioUrl]);

  const cancel = useCallback(() => {
    logStep('Processing cancelled by user');
    abortRef.current = true;
    terminateWorker();
    setStatus('error');
    setError('Processing cancelled.');
    setProgressText('');
    setProgressPercent(0);
    toast('Processing cancelled.', 'error');
  }, [toast]);

  const enhance = useCallback(
    async (file, originalPreviewUrl) => {
      const started = Date.now();
      abortRef.current = false;
      setStatus('processing');
      setError(null);
      setProgressPercent(0);

      if (enhancedAudioUrl) URL.revokeObjectURL(enhancedAudioUrl);
      setEnhancedAudioUrl(null);
      setEnhancedBlob(null);

      const firstRun = !isModelsCached();
      let audioDurationSec = 0;

      try {
        logStep('Enhance started', file.name);
        toast(`Starting enhancement for "${file.name}"…`);

        setStage('decode');
        setProgressText('Decoding audio…');
        toast(`Step 1/4: Decoding audio… ${formatEta(2)}`, 'info');
        logStep('Decoding audio');

        const decodeStart = Date.now();
        const audioBuffer = await decodeAudioFile(file);
        audioDurationSec = audioBuffer.duration;
        logTiming('Decode', decodeStart);

        const estimates = estimateProcessingTimes(audioDurationSec, firstRun);
        logStep(
          'Audio ready',
          `${formatDuration(audioDurationSec)} — estimated total ${formatEta(estimates.total)}`
        );
        toast(
          `Audio: ${formatDuration(audioDurationSec)}. Estimated total time: ${formatEta(estimates.total)}`,
          'info'
        );

        const pcm = audioBufferToMono48k(audioBuffer);
        logStep('Resampled', `${pcm.length} samples @ 48kHz mono`);

        if (pcm.length > 48000 * 60 * 15) {
          throw new Error('File too large to process in browser. Try a shorter clip.');
        }

        setStage('loading');
        setProgressText('Loading AI model…');
        toast(
          `Step 2/4: Loading AI model… ${formatEta(estimates.modelLoad)}${firstRun ? ' (first run downloads ~25MB)' : ''}`,
          'info'
        );
        logStep('Loading models', firstRun ? 'first run' : 'cached');

        const modelStart = Date.now();
        const appOrigin = typeof window !== 'undefined' ? window.location.origin : '';
        await initDenoiseWorker(appOrigin, ({ stage: loadStage, message }) => {
          if (abortRef.current) return;
          const label = message || 'Loading AI model…';
          setProgressText(label);
          logProgress('Model load', null, `${loadStage}: ${label}`);
        });
        logTiming('Model load', modelStart);
        toast('AI model ready.', 'success');

        setStage('enhancing');
        setProgressText('Enhancing voice… 0%');
        toast(`Step 3/4: Enhancing voice… ${formatEta(estimates.enhance)}`, 'info');
        logStep('Enhancing', `~${Math.ceil(pcm.length / 480)} frames`);

        const enhanceStart = Date.now();
        const enhancedPcm = await enhancePcmInWorker(pcm, ({ percent, message, frameIndex, totalFrames }) => {
          if (abortRef.current) return;
          const pct = percent ?? 0;
          setProgressPercent(pct);
          const label = message || `Enhancing voice… ${pct}%`;
          setProgressText(label);
          if (pct % 10 === 0 || pct >= 99) {
            logProgress('Enhance', pct, `${frameIndex}/${totalFrames} frames`);
          }
          if (pct === 0 || pct === 25 || pct === 50 || pct === 75 || pct >= 99) {
            toast(
              `${label} — ~${formatEta(Math.max(3, ((100 - pct) / 100) * estimates.enhance))} left`,
              'info'
            );
          }
        });
        logTiming('Enhance', enhanceStart);

        setStage('generating');
        setProgressText('Generating audio…');
        setProgressPercent(100);
        toast(`Step 4/4: Generating WAV… ${formatEta(estimates.generate)}`, 'info');
        logStep('Encoding WAV');

        const blob = encodeWav(enhancedPcm);
        const url = URL.createObjectURL(blob);

        setEnhancedBlob(blob);
        setEnhancedAudioUrl(url);
        setStatus('success');

        const totalSec = (Date.now() - started) / 1000;
        logStep('Complete', `total ${totalSec.toFixed(1)}s`);
        toast(`Done in ${formatDuration(totalSec)}! Your enhanced audio is ready.`, 'success');

        trackEvent({
          event: 'enhance_complete',
          durationMs: Date.now() - started,
          success: true,
        }).catch(() => {});

        return { enhancedAudioUrl: url, originalAudioUrl: originalPreviewUrl, blob };
      } catch (err) {
        const message = err.message || mapWorkerError(err.code);

        logError('Enhance failed', err);
        setError(message);
        setStatus('error');
        setProgressText('');
        toast(message, 'error');

        trackEvent({
          event: 'enhance_failed',
          durationMs: Date.now() - started,
          success: false,
        }).catch(() => {});

        throw err;
      }
    },
    [enhancedAudioUrl, toast]
  );

  return {
    status,
    stage,
    progressText,
    progressPercent,
    error,
    enhancedAudioUrl,
    enhancedBlob,
    enhance,
    reset,
    cancel,
  };
}
