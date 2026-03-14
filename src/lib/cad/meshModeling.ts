export interface MeshEditOptions {
  intensity: number;
  radius: number;
}

export function sculpt(vertices: Float32Array, options: MeshEditOptions) {
  const next = new Float32Array(vertices);
  for (let i = 2; i < next.length; i += 3) {
    next[i] += options.intensity * 0.01;
  }
  return next;
}

export function smooth(vertices: Float32Array, iterations = 1) {
  const next = new Float32Array(vertices);
  for (let it = 0; it < iterations; it++) {
    for (let i = 3; i < next.length - 3; i += 3) {
      next[i] = (next[i - 3] + next[i] + next[i + 3]) / 3;
    }
  }
  return next;
}

export function decimate(indices: Uint32Array, ratio: number) {
  const keep = Math.max(3, Math.floor(indices.length * ratio));
  return indices.slice(0, keep - (keep % 3));
}
