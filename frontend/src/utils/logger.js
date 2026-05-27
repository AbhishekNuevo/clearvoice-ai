const PREFIX = '[ClearVoice]';

export function logStep(step, detail = '') {
  const msg = detail ? `${step} — ${detail}` : step;
  console.log(`${PREFIX} ${msg}`);
}

export function logProgress(step, percent, detail = '') {
  const pct = percent != null ? ` ${percent}%` : '';
  const extra = detail ? ` (${detail})` : '';
  console.log(`${PREFIX} ${step}${pct}${extra}`);
}

export function logError(step, error) {
  const err = error instanceof Error ? error : new Error(String(error));
  console.error(`${PREFIX} ERROR @ ${step}:`, err.message, err);
  return err;
}

export function logTiming(step, startedAt) {
  const ms = Date.now() - startedAt;
  console.log(`${PREFIX} ${step} completed in ${(ms / 1000).toFixed(1)}s`);
  return ms;
}
