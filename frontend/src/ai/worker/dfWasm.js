import init, { df_create, df_process_frame, df_get_frame_length } from '../wasm/df.js';
import { HOP_SIZE, FRAMES_PER_YIELD } from '../../constants/model';

let wasmReady = false;
let dfState = null;
let frameLength = HOP_SIZE;

function yieldToWorker() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

export async function initDfWasm(wasmUrl, modelBytes) {
  if (wasmReady && dfState) return { frameLength };

  const response = await fetch(wasmUrl);
  if (!response.ok) {
    throw new Error(`Failed to load WASM (${response.status})`);
  }
  const wasmBytes = await response.arrayBuffer();
  await init(wasmBytes);

  wasmReady = true;

  if (!dfState) {
    const handle = df_create(new Uint8Array(modelBytes), 50);
    dfState = handle;
    frameLength = df_get_frame_length(handle);
  }

  return { frameLength };
}

/**
 * Process PCM frame-by-frame with periodic yields and progress callbacks.
 */
export async function processPcmOfflineAsync(pcm, onProgress, shouldAbort) {
  if (!dfState) {
    throw new Error('DeepFilter WASM not initialized');
  }

  const fl = frameLength;
  const input = new Float32Array(fl);
  const output = new Float32Array(pcm.length);
  let outPos = 0;
  let pos = 0;
  let frameIndex = 0;
  const totalFrames = Math.ceil(pcm.length / fl);

  while (pos < pcm.length) {
    if (shouldAbort?.()) {
      throw new Error('Processing cancelled');
    }

    const remaining = pcm.length - pos;
    const n = Math.min(fl, remaining);

    input.fill(0);
    for (let i = 0; i < n; i++) {
      input[i] = pcm[pos + i];
    }

    const enhanced = df_process_frame(dfState, input);

    for (let i = 0; i < n && outPos < output.length; i++) {
      output[outPos++] = enhanced[i];
    }

    pos += fl;
    frameIndex += 1;

    if (frameIndex % FRAMES_PER_YIELD === 0 || pos >= pcm.length) {
      const percent = Math.min(99, Math.round((frameIndex / totalFrames) * 100));
      onProgress?.({ frameIndex, totalFrames, percent });
      await yieldToWorker();
    }
  }

  onProgress?.({ frameIndex: totalFrames, totalFrames, percent: 100 });
  return output.subarray(0, outPos);
}

export function resetDfState() {
  dfState = null;
  wasmReady = false;
}
