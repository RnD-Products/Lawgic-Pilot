// Small text helpers shared by the demo modules.

export const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
export const overlap = (a: string, b: string) => { const B = new Set(words(b)); return words(a).filter((w) => B.has(w)).length; };

/** "A v. B" -> { first: A, second: B }; "In re Marriage of X" -> { first: X }. */
export function splitParties(title: string) {
  const m = title.match(/^(.+?)\s+v\.?\s+(.+)$/i);
  if (m) return { first: m[1].trim(), second: m[2].trim() };
  const re = title.match(/^In re (?:the )?(?:Marriage of )?(.+)$/i);
  return { first: re ? re[1].trim() : title, second: undefined as string | undefined };
}
