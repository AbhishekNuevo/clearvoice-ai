export const SAMPLE_RATE = 48000;
export const FFT_SIZE = 960;
export const HOP_SIZE = 480;
export const NB_ERB = 32;
export const NB_DF = 96;

export const MODEL_PATHS = {
  tarball: '/models/DeepFilterNet3_onnx.bundle',
  enc: '/models/deepfilternet3/enc.onnx',
  erbDec: '/models/deepfilternet3/erb_dec.onnx',
  dfDec: '/models/deepfilternet3/df_dec.onnx',
  wasm: '/pkg/df_bg.wasm',
};

export const CHUNK_SECONDS = 8;
export const CHUNK_SAMPLES = CHUNK_SECONDS * SAMPLE_RATE;
export const CHUNK_OVERLAP_SAMPLES = HOP_SIZE * 2;

export const INIT_TIMEOUT_MS = 120000;
export const PROCESSING_TIMEOUT_MS = 15 * 60 * 1000;
export const FRAMES_PER_YIELD = 25;
