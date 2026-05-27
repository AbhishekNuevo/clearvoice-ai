import { CHUNK_SAMPLES, CHUNK_OVERLAP_SAMPLES } from '../constants/model';

export function planChunks(totalSamples) {
  if (totalSamples <= CHUNK_SAMPLES) {
    return [{ start: 0, end: totalSamples, index: 0, total: 1 }];
  }

  const chunks = [];
  const step = CHUNK_SAMPLES - CHUNK_OVERLAP_SAMPLES;
  let start = 0;
  let index = 0;

  while (start < totalSamples) {
    const end = Math.min(start + CHUNK_SAMPLES, totalSamples);
    chunks.push({ start, end, index, total: 0 });
    if (end >= totalSamples) break;
    start += step;
    index += 1;
  }

  const total = chunks.length;
  return chunks.map((c) => ({ ...c, total }));
}

export function stitchChunks(chunkOutputs, chunkPlan, totalSamples) {
  const output = new Float32Array(totalSamples);
  const weight = new Float32Array(totalSamples);

  for (let i = 0; i < chunkPlan.length; i++) {
    const { start, end } = chunkPlan[i];
    const chunk = chunkOutputs[i];
    const len = end - start;

    for (let j = 0; j < len; j++) {
      const idx = start + j;
      const w = 1;
      output[idx] += (chunk[j] ?? 0) * w;
      weight[idx] += w;
    }
  }

  for (let i = 0; i < totalSamples; i++) {
    if (weight[i] > 0) output[i] /= weight[i];
  }

  return output;
}
