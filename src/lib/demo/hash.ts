// Demo data (front end only). Stable hashing so a name always produces the same demo numbers.
// Deterministic, so screens look the same on every load; every screen that shows it labels it "Demo".

/** Small stable hash so a judge/court name always produces the same demo numbers. */
export function hash(s: string) {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}
export const pick = (seed: number, lo: number, hi: number) => lo + (Math.abs(Math.trunc(seed)) % (hi - lo + 1));
