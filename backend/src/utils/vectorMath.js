/** Cosine similarity for equal-length numeric vectors. Returns 0 on mismatch. */
export function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/** Clamp a number into [min, max]. */
export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/** Round a 0..1 similarity into a 0..100 integer percentage. */
export function toPercent(score01) {
  return Math.round(clamp(score01, 0, 1) * 100);
}

export default { cosineSimilarity, clamp, toPercent };
