import { useEffect, useRef } from 'react';
import WaveSurfer from 'wavesurfer.js';

export default function Waveform({ audioUrl, currentTime = 0, onSeek, onReady }) {
  const containerRef = useRef(null);
  const wavesurferRef = useRef(null);

  useEffect(() => {
    if (!audioUrl || !containerRef.current) return;

    const ws = WaveSurfer.create({
      container: containerRef.current,
      waveColor: '#c7d2fe',
      progressColor: '#4f46e5',
      cursorColor: '#4f46e5',
      barWidth: 2,
      barGap: 2,
      height: 64,
      normalize: true,
      interact: true,
    });

    wavesurferRef.current = ws;
    ws.load(audioUrl);

    ws.on('ready', () => {
      onReady?.(ws.getDuration());
    });

    ws.on('click', () => {
      onSeek?.(ws.getCurrentTime());
    });

    ws.on('interaction', () => {
      onSeek?.(ws.getCurrentTime());
    });

    return () => {
      ws.destroy();
      wavesurferRef.current = null;
    };
  }, [audioUrl]);

  useEffect(() => {
    const ws = wavesurferRef.current;
    if (!ws || !ws.getDuration()) return;
    const progress = currentTime / ws.getDuration();
    if (Number.isFinite(progress) && progress >= 0 && progress <= 1) {
      ws.seekTo(progress);
    }
  }, [currentTime]);

  return <div ref={containerRef} className="w-full rounded-lg bg-slate-50" />;
}
