import { INIT_TIMEOUT_MS, PROCESSING_TIMEOUT_MS } from '../constants/model';
import { mapWorkerError } from '../constants/errors';

let worker = null;
let initPromise = null;
let modelsLoadedOnce = false;

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL('./worker/denoise.worker.js', import.meta.url), {
      type: 'module',
    });
    worker.onerror = (e) => {
      console.error('[ClearVoice] Worker error', e.message, e);
      initPromise = null;
    };
    worker.onmessageerror = (e) => {
      console.error('[ClearVoice] Worker message error', e);
    };
  }
  return worker;
}

function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s`)), ms);
    }),
  ]);
}

export function isModelsCached() {
  return modelsLoadedOnce;
}

export function terminateWorker() {
  if (worker) {
    worker.postMessage({ type: 'ABORT' });
    worker.postMessage({ type: 'DISPOSE' });
    worker.terminate();
    worker = null;
    initPromise = null;
  }
}

export function initDenoiseWorker(baseUrl = '', onStatus) {
  if (initPromise) return initPromise;

  const w = getWorker();

  initPromise = new Promise((resolve, reject) => {
    const onMessage = (event) => {
      const { type, code, message, stage, message: statusMsg } = event.data || {};

      if (type === 'MODEL_LOADING') {
        onStatus?.({ type: 'model_loading', stage, message: statusMsg });
      } else if (type === 'MODEL_READY') {
        w.removeEventListener('message', onMessage);
        modelsLoadedOnce = true;
        resolve();
      } else if (type === 'ERROR') {
        w.removeEventListener('message', onMessage);
        initPromise = null;
        reject(new Error(mapWorkerError(code, message)));
      }
    };

    w.addEventListener('message', onMessage);
    w.postMessage({ type: 'INIT', payload: { baseUrl } });
  });

  return withTimeout(initPromise, INIT_TIMEOUT_MS, 'Model loading');
}

export async function enhancePcmInWorker(pcm, onProgress) {
  const w = getWorker();
  const startTime = Date.now();
  const copy = new Float32Array(pcm);

  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      w.postMessage({ type: 'ABORT' });
      cleanup();
      reject(new Error(mapWorkerError('TIMEOUT')));
    }, PROCESSING_TIMEOUT_MS);

    const onMessage = (event) => {
      const { type, code, message, stage, percent, frameIndex, totalFrames, message: progressMsg } =
        event.data || {};

      if (type === 'PROGRESS') {
        onProgress?.({
          stage,
          percent,
          frameIndex,
          totalFrames,
          message: progressMsg,
        });
      } else if (type === 'CHUNK_DONE') {
        cleanup();
        resolve(new Float32Array(event.data.pcm));
      } else if (type === 'ERROR') {
        cleanup();
        reject(new Error(mapWorkerError(code, message)));
      }
    };

    const cleanup = () => {
      clearTimeout(timeoutId);
      w.removeEventListener('message', onMessage);
    };

    w.addEventListener('message', onMessage);
    w.postMessage(
      {
        type: 'PROCESS',
        payload: { pcm: copy, startTime },
      },
      [copy.buffer]
    );
  });
}
