export const STAT_RANGES = {
  "30": { label: "30 days", phrase: "in the last 30 days", days: 30 },
  "90": { label: "90 days", phrase: "in the last 90 days", days: 90 },
  "365": { label: "12 months", phrase: "in the last 12 months", days: 365 },
  ytd: { label: "This year", phrase: "this year", days: 0 },
  all: { label: "All time", phrase: "at any time", days: 0 },
} as const;
export type StatRange = keyof typeof STAT_RANGES;

/** True when a YYYY-MM-DD date falls inside the range. */
export function inRange(day: string, range: StatRange, now = new Date()) {
  if (range === "all") return true;
  const start = range === "ytd" ? new Date(now.getFullYear(), 0, 1) : new Date(now.getTime() - STAT_RANGES[range].days * 864e5);
  return day >= start.toISOString().slice(0, 10);
}
