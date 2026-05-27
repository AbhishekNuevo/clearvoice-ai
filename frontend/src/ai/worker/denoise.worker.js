import { initDfWasm, processPcmOfflineAsync, resetDfState } from './dfWasm.js';
import { PROCESSING_TIMEOUT_MS } from '../../constants/model.js';

const MODEL_PATHS = {
  tarball: '/models/DeepFilterNet3_onnx.bundle',
  wasm: '/pkg/df_bg.wasm',
};

let initialized = false;
let processAborted = false;

function post(msg, transfer) {
  if (transfer) {
    self.postMessage(msg, transfer);
  } else {
    self.postMessage(msg);
  }
}

function resolveUrl(path, baseUrl) {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const origin =
    baseUrl ||
    (typeof self !== 'undefined' && self.location?.origin) ||
    '';
  return `${origin}${path}`;
}

async function fetchAsset(url, label) {
  console.log('[ClearVoice Worker] Fetching', label, url);
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${label} (HTTP ${res.status}): ${url}`);
  }
  const buf = await res.arrayBuffer();
  if (buf.byteLength < 1000) {
    throw new Error(`${label} file too small (${buf.byteLength} bytes) — download may be corrupt`);
  }
  if (label.includes('tarball') || url.includes('.tar.gz') || url.includes('.bundle')) {
    const magic = new Uint8Array(buf, 0, 2);
    if (magic[0] !== 0x1f || magic[1] !== 0x8b) {
      throw new Error(
        `${label} is not a valid gzip archive (got 0x${magic[0]?.toString(16)} 0x${magic[1]?.toString(16)}). ` +
          'Restart the dev server after updating vite.config.js, or hard-refresh the page.'
      );
    }
  }
  return buf;
}

async function handleInit(baseUrl = '') {
  const paths = {
    wasm: resolveUrl(MODEL_PATHS.wasm, baseUrl),
    tarball: resolveUrl(MODEL_PATHS.tarball, baseUrl),
  };

  try {
    post({ type: 'MODEL_LOADING', stage: 'tarball', message: 'Downloading AI model bundle…' });
    const modelBytes = await fetchAsset(paths.tarball, 'DeepFilterNet3 tarball');
    console.log('[ClearVoice Worker] Tarball OK', (modelBytes.byteLength / 1e6).toFixed(1), 'MB');

    post({ type: 'MODEL_LOADING', stage: 'wasm', message: 'Loading WASM runtime…' });
    await fetchAsset(paths.wasm, 'df_bg.wasm');
    const { frameLength } = await initDfWasm(paths.wasm, modelBytes);
    console.log('[ClearVoice Worker] WASM ready, frameLength=', frameLength);

    initialized = true;
    post({ type: 'MODEL_READY' });
  } catch (err) {
    console.error('[ClearVoice Worker] init failed:', err);
    post({
      type: 'ERROR',
      code: 'MODEL_LOAD_FAILED',
      message: err?.message || 'Model load failed',
    });
  }
}

async function handleProcess(payload) {
  if (!initialized) {
    post({ type: 'ERROR', code: 'MODEL_LOAD_FAILED', message: 'Model not ready' });
    return;
  }

  const { pcm, startTime } = payload;
  const timeoutAt = startTime + PROCESSING_TIMEOUT_MS;
  processAborted = false;

  try {
    const input = new Float32Array(pcm);
    const totalFrames = Math.ceil(input.length / 480);
    console.log('[ClearVoice Worker] Processing', input.length, 'samples (~', totalFrames, 'frames)');

    post({
      type: 'PROGRESS',
      stage: 'enhancing',
      percent: 0,
      frameIndex: 0,
      totalFrames,
      message: 'Enhancing voice…',
    });

    const enhanced = await processPcmOfflineAsync(
      input,
      ({ frameIndex, totalFrames: total, percent }) => {
        if (Date.now() > timeoutAt) {
          processAborted = true;
          return;
        }
        post({
          type: 'PROGRESS',
          stage: 'enhancing',
          percent,
          frameIndex,
          totalFrames: total,
          message: `Enhancing voice… ${percent}%`,
        });
      },
      () => processAborted || Date.now() > timeoutAt
    );

    if (Date.now() > timeoutAt) {
      throw new Error('Processing timed out');
    }

    console.log('[ClearVoice Worker] Done', enhanced.length, 'samples');
    post({ type: 'CHUNK_DONE', pcm: enhanced }, [enhanced.buffer]);
  } catch (err) {
    console.error('[ClearVoice Worker] process failed:', err);
    const code = err.message?.includes('timed out')
      ? 'TIMEOUT'
      : err.message?.includes('cancelled')
        ? 'TIMEOUT'
        : 'PROCESSING_FAILED';
    post({ type: 'ERROR', code, message: err?.message });
  }
}

function handleDispose() {
  processAborted = true;
  resetDfState();
  initialized = false;
}

self.onmessage = async (event) => {
  const { type, payload } = event.data || {};

  try {
    switch (type) {
      case 'INIT':
        await handleInit(payload?.baseUrl ?? '');
        break;
      case 'PROCESS':
        await handleProcess(payload);
        break;
      case 'DISPOSE':
        handleDispose();
        break;
      case 'ABORT':
        processAborted = true;
        break;
      default:
        break;
    }
  } catch (err) {
    console.error('[ClearVoice Worker] unhandled:', err);
    post({ type: 'ERROR', code: 'WORKER_CRASH', message: err?.message });
  }
};

self.onerror = (e) => {
  console.error('[ClearVoice Worker] onerror:', e.message);
  post({ type: 'ERROR', code: 'WORKER_CRASH', message: e.message });
};
