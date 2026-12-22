// Demo data (front end only). Suggested time entries built from case activity.
// Deterministic, so screens look the same on every load; every screen that shows it labels it "Demo".
import type { CaseView } from "../types";
import { type SourceRef, src } from "./sources";

/* ---------- Time capture ---------- */

export type TimeSuggestion = { id: string; caseId: string; caseTitle: string; date: string; activity: string; hours: number; source: SourceRef };
export const DEFAULT_RATE = 350;

export function suggestTime(c: CaseView): TimeSuggestion[] {
  const base = { caseId: c.id, caseTitle: c.title };
  const minsToHours = (d: string) => { const n = parseInt(d, 10); return isNaN(n) ? 0.5 : Math.max(0.1, Math.round((n / 60) * 10) / 10); };
  return [
    ...c.meetings.map((m) => ({ ...base, id: `ts-m-${m.id}`, date: m.date, activity: `Client meeting: ${m.title} (incl. notes review)`, hours: Math.round((minsToHours(m.duration) + 0.2) * 10) / 10, source: src.meeting(m) })),
    ...c.hearings.map((h) => ({ ...base, id: `ts-h-${h.id}`, date: h.date, activity: `Court appearance: ${h.title}`, hours: 2, source: src.hearing(h) })),
    ...c.docs.map((d) => ({ ...base, id: `ts-d-${d.id}`, date: d.uploaded, activity: `Review document: ${d.name}`, hours: 0.3, source: src.doc(d) })),
  ].sort((a, b) => b.date.localeCompare(a.date));
}
