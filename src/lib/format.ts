// Client-safe constants and formatting helpers (no database access).

export type CaseStage = "Intake" | "Investigation" | "Pleadings" | "Discovery" | "Negotiation" | "Trial prep" | "Trial" | "Closed";

export const PRACTICE_AREAS = [
  "Personal injury", "Family law", "Criminal defense", "Immigration", "Employment",
  "Estate planning & probate", "Real estate", "Business & corporate", "Bankruptcy",
  "Intellectual property", "Civil litigation", "Tax",
] as const;

export const STAGES_BY_AREA: Record<string, CaseStage[]> = {
  default: ["Intake", "Investigation", "Pleadings", "Discovery", "Negotiation", "Trial prep", "Trial", "Closed"],
};
export const stagesFor = (area: string) => STAGES_BY_AREA[area] ?? STAGES_BY_AREA.default;

/** US dollars, exact to the cent: whole amounts show no decimals ($1,250), others always two ($99.50). */
export const money = (n: number) => {
  const cents = Math.round(n * 100);
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 });
};
/** Formats a YYYY-MM-DD (or ISO) date string. */
export const fmtDate = (d?: string | null) =>
  d ? new Date(d.length === 10 ? d + "T00:00:00" : d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";
// Calendar day in local time (toISOString would shift dates in time zones ahead of or behind UTC).
export const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const today = () => isoDay(new Date());
// Whole calendar days from a date to today, in local time; the time of day (and clock changes) never shift the count.
const dayNumber = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
export const daysSince = (d: string) => Math.max(0, dayNumber(new Date()) - dayNumber(new Date(d.length === 10 ? d + "T00:00:00" : d)));
export const fmtSize = (bytes: number) =>
  bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : bytes >= 1e3 ? `${Math.round(bytes / 1e3)} KB` : `${bytes} B`;
export const fmtDuration = (sec?: number | null) => (sec ? `${Math.max(1, Math.round(sec / 60))} min` : "—");
export const daysFromToday = (n: number) => isoDay(new Date(Date.now() + n * 864e5));
