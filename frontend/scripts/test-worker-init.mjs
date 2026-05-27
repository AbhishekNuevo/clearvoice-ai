import { chromium } from 'playwright';

const base = process.argv[2] || 'http://localhost:5173';

const browser = await chromium.launch();
const page = await browser.newPage();
const logs = [];
page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 30000 });

const fetchCheck = await page.evaluate(async () => {
  const r = await fetch('/models/DeepFilterNet3_onnx.tar.gz');
  const b = await r.arrayBuffer();
  const u = new Uint8Array(b);
  return {
    status: r.status,
    byteLength: b.byteLength,
    magic: [u[0], u[1], u[2], u[3]],
    contentEncoding: r.headers.get('content-encoding'),
  };
});

const mainThread = await page.evaluate(async () => {
  const init = (await import('/src/ai/wasm/df.js')).default;
  const { df_create, df_get_frame_length } = await import('/src/ai/wasm/df.js');
  const [wasmRes, modelRes] = await Promise.all([
    fetch('/pkg/df_bg.wasm'),
    fetch('/models/DeepFilterNet3_onnx.tar.gz'),
  ]);
  const wasmBytes = await wasmRes.arrayBuffer();
  const modelBytes = await modelRes.arrayBuffer();
  try {
    await init(wasmBytes);
    const h = df_create(new Uint8Array(modelBytes), 50);
    return { ok: true, handle: h, frame: df_get_frame_length(h), wasmLen: wasmBytes.byteLength, modelLen: modelBytes.byteLength };
  } catch (e) {
    return { ok: false, message: e?.message || String(e), wasmLen: wasmBytes.byteLength, modelLen: modelBytes.byteLength };
  }
});

const result = await page.evaluate(async () => {
  const { initDenoiseWorker } = await import('/src/ai/workerClient.js');
  try {
    await initDenoiseWorker(window.location.origin, () => {});
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e?.message || String(e) };
  }
});

console.log('main thread df_create:', JSON.stringify(mainThread, null, 2));

console.log('fetch check:', JSON.stringify(fetchCheck, null, 2));

console.log('init result:', JSON.stringify(result, null, 2));
console.log('recent logs:\n', logs.filter((l) => l.includes('ClearVoice') || l.includes('Worker')).join('\n'));
await browser.close();
process.exit(result.ok ? 0 : 1);
