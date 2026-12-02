/** Güven puanı kural seti */
export const TRUST = {
  initial: 100,
  completeBonus: 5,
  cancelPenalty: 10,
  lowThreshold: 80,
} as const;

export function clampTrust(score: number) {
  return Math.max(0, Math.min(200, score));
}

export function trustLabel(score: number) {
  if (score >= 110) return 'Yüksek güven';
  if (score >= TRUST.lowThreshold) return 'İyi güven';
  return 'Dikkatli ilerleyin';
}
