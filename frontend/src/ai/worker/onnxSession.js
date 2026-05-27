import * as ort from 'onnxruntime-web';

let sessions = null;
let ortConfigured = false;

function configureOrt() {
  if (ortConfigured) return;
  // Use ORT's bundled WASM (resolved by Vite in the worker bundle).
  // Do NOT set wasmPaths to /public/*.mjs — Vite forbids importing public files as modules.
  ort.env.wasm.simd = true;
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.proxy = false;
  ortConfigured = true;
}

export async function loadOnnxModels(modelPaths) {
  if (sessions) return sessions;

  configureOrt();

  console.log('[ClearVoice Worker] Loading ONNX sessions', modelPaths);

  const [enc, erbDec, dfDec] = await Promise.all([
    ort.InferenceSession.create(modelPaths.enc, { executionProviders: ['wasm'] }),
    ort.InferenceSession.create(modelPaths.erbDec, { executionProviders: ['wasm'] }),
    ort.InferenceSession.create(modelPaths.dfDec, { executionProviders: ['wasm'] }),
  ]);

  sessions = { enc, erbDec, dfDec, ort };
  return sessions;
}

export function getOnnxSessions() {
  return sessions;
}

export async function warmupOnnxSessions() {
  if (!sessions) return;
  const T = 1;
  const featErb = new sessions.ort.Tensor('float32', new Float32Array(T * 32).fill(0), [1, 1, T, 32]);
  const featSpec = new sessions.ort.Tensor('float32', new Float32Array(T * 96 * 2).fill(0), [1, 2, T, 96]);

  const encOut = await sessions.enc.run({ feat_erb: featErb, feat_spec: featSpec });
  featErb.dispose();
  featSpec.dispose();

  const emb = encOut.emb;
  const c0 = encOut.c0;
  const e0 = encOut.e0;
  const e1 = encOut.e1;
  const e2 = encOut.e2;
  const e3 = encOut.e3;

  const erbOut = await sessions.erbDec.run({ emb, e3, e2, e1, e0 });
  const dfOut = await sessions.dfDec.run({ emb, c0 });

  Object.values(encOut).forEach((t) => t?.dispose?.());
  erbOut.m?.dispose?.();
  Object.values(dfOut).forEach((t) => t?.dispose?.());
}

export function disposeOnnxSessions() {
  if (!sessions) return;
  sessions.enc?.release?.();
  sessions.erbDec?.release?.();
  sessions.dfDec?.release?.();
  sessions = null;
  ortConfigured = false;
}
