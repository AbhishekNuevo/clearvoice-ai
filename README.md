# ClearVoice AI

Browser-based voice enhancement app. Upload noisy speech audio, denoise with **DeepFilterNet3 ONNX** via **onnxruntime-web** in a Web Worker, compare original vs enhanced waveforms, and download `originalname-enhanced.wav`.

**All audio processing runs locally in the browser.** No API keys. Audio is never uploaded for enhancement.

## Architecture

```
Upload → Web Audio decode → 48kHz mono PCM → Web Worker
  → onnxruntime-web loads enc / erb_dec / df_dec ONNX (cached once)
  → libdf WASM runs frame-wise enhancement (DeepFilterNet3_onnx.tar.gz)
  → WAV blob → playback + download
```

The official [DeepFilterNet3 ONNX](https://github.com/Rikorose/DeepFilterNet/tree/main/models) bundle contains `enc.onnx`, `erb_dec.onnx`, and `df_dec.onnx`. The worker loads these with **onnxruntime-web** (singleton sessions, WASM backend, SIMD). Frame processing uses the **libdf WebAssembly** bridge (`df_process_frame`), which executes the same ONNX graphs for STFT, masking, and synthesis.

## Monorepo

```
clearvoice-ai/
  frontend/   React + Vite + Tailwind + WaveSurfer + onnxruntime-web
  backend/    Minimal Express (health + optional analytics only)
```

## Prerequisites

- Node.js 18+
- ~25MB model assets (downloaded once — see below)

## Model assets

```bash
cd frontend
chmod +x scripts/fetch-model.sh
./scripts/fetch-model.sh
```

This downloads into `frontend/public/`:

- `models/DeepFilterNet3_onnx.tar.gz` + extracted ONNX files
- `pkg/df_bg.wasm` + `pkg/df.js` (libdf WASM)
- `ort/*.wasm` (onnxruntime-web runtime)

## Local development

### Backend (optional — health/analytics)

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Runs at `http://localhost:3001`.

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
./scripts/fetch-model.sh   # if models not present
npm run dev
```

Open `http://localhost:5173`.

### Environment

**Frontend** (`frontend/.env`):

```env
VITE_API_BASE_URL=http://localhost:3001
```

**Backend** (`backend/.env`):

```env
PORT=3001
FRONTEND_URL=http://localhost:5173
```

## Supported audio

| Constraint | Value |
|------------|-------|
| Formats | mp3, wav, m4a, ogg, webm |
| Max size | 50 MB |
| Max duration | 15 minutes |
| Output | WAV (`*-enhanced.wav`) |

## Deployment

### Frontend (Vercel)

- Root directory: `frontend`
- Build: `npm run build`
- Output: `dist`
- Env: `VITE_API_BASE_URL` → production API URL (optional)
- Ensure model assets are in `public/` before build (run `fetch-model.sh` in CI or commit assets)

### Backend (Railway / Render)

- Root: `backend`
- Start: `npm start`
- Env: `PORT`, `FRONTEND_URL` (your Vercel URL, e.g. `https://clearvoice-ai-eta.vercel.app`)
- Use `render.yaml` in `backend/` for a one-click Render blueprint

**What the deployed backend is:** a small Express API only — **no database**, **no admin dashboard**, **no audio storage**. Analytics events are written to **server logs** (`console.log`) in your host’s log viewer (Render → Logs, Railway → Deploy Logs).

After the API is live, set `VITE_API_BASE_URL` on Vercel to that URL and redeploy the frontend.

## API (minimal backend)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | `{ "status": "ok" }` |
| POST | `/analytics` | `{ event, durationMs?, success? }` — logged only, no DB |

Analytics events today: `enhance_complete`, `enhance_failed` (duration + success flag). No user accounts or file uploads on the server.

## Browser requirements

- WebAssembly
- Web Workers
- AudioContext
- Modern Chrome, Edge, Firefox, Safari (latest)

## License note

DeepFilterNet models and algorithms are subject to the [DeepFilterNet](https://github.com/Rikorose/DeepFilterNet) license (MIT / Apache-2.0). See upstream repository for details.
