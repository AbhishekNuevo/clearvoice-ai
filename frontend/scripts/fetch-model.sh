#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PUBLIC="$ROOT/public"
mkdir -p "$PUBLIC/pkg" "$PUBLIC/models/deepfilternet3"

require_min_size() {
  local file="$1"
  local min_bytes="$2"
  local label="$3"
  if [[ ! -f "$file" ]]; then
    echo "ERROR: Missing $label at $file" >&2
    exit 1
  fi
  local size
  size=$(wc -c < "$file" | tr -d ' ')
  if [[ "$size" -lt "$min_bytes" ]]; then
    echo "ERROR: $label looks corrupt (${size} bytes, expected >= ${min_bytes}): $file" >&2
    exit 1
  fi
}

echo "Downloading DeepFilterNet3 ONNX tarball..."
curl -fsSL "https://github.com/Rikorose/DeepFilterNet/raw/main/models/DeepFilterNet3_onnx.tar.gz" \
  -o "$PUBLIC/models/DeepFilterNet3_onnx.tar.gz"

# Non-.gz name avoids dev/CDN double-decompression when fetching the model bundle.
cp -f "$PUBLIC/models/DeepFilterNet3_onnx.tar.gz" "$PUBLIC/models/DeepFilterNet3_onnx.bundle"

echo "Extracting ONNX models..."
tar -xzf "$PUBLIC/models/DeepFilterNet3_onnx.tar.gz" -C "$PUBLIC/models/deepfilternet3" --strip-components=2

echo "Downloading libdf WASM..."
curl -fsSL "https://cdn.mezon.ai/AI/models/datas/noise_suppression/deepfilternet3/v2/pkg/df_bg.wasm" \
  -o "$PUBLIC/pkg/df_bg.wasm"

curl -fsSL "https://raw.githubusercontent.com/mezonai/mezon-noise-suppression/main/src/df3/df.js" \
  -o "$PUBLIC/pkg/df.js"

echo "Validating assets (ORT runtime is bundled via onnxruntime-web in the worker)..."
require_min_size "$PUBLIC/models/deepfilternet3/enc.onnx" 1000000 "enc.onnx"
require_min_size "$PUBLIC/models/deepfilternet3/erb_dec.onnx" 1000000 "erb_dec.onnx"
require_min_size "$PUBLIC/models/deepfilternet3/df_dec.onnx" 1000000 "df_dec.onnx"
require_min_size "$PUBLIC/models/DeepFilterNet3_onnx.tar.gz" 5000000 "DeepFilterNet3_onnx.tar.gz"
require_min_size "$PUBLIC/pkg/df_bg.wasm" 5000000 "df_bg.wasm"

echo "Done. Model assets are in frontend/public/"
ls -lh "$PUBLIC/models/deepfilternet3/" "$PUBLIC/pkg/" "$PUBLIC/models/DeepFilterNet3_onnx.tar.gz"
