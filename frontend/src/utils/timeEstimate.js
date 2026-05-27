/**
 * Rough on-device processing estimates (seconds).
 * First run includes ~25MB model download + ONNX/WASM init.
 */
export function estimateProcessingTimes(audioDurationSec, isFirstRun = true) {
  const duration = Math.max(1, audioDurationSec || 0);

  const decode = Math.max(1, Math.ceil(duration * 0.05));
  const modelLoad = isFirstRun ? 35 : 12;
  const enhance = Math.max(8, Math.ceil(duration * 1.5));
  const generate = 2;
  const total = decode + modelLoad + enhance + generate;

  return {
    total,
    decode,
    modelLoad,
    enhance,
    generate,
  };
}

export function formatEta(seconds) {
  if (seconds < 60) return `~${Math.ceil(seconds)} sec`;
  const mins = Math.ceil(seconds / 60);
  return mins === 1 ? '~1 min' : `~${mins} min`;
}

export function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
