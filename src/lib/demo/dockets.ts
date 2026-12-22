// Demo data (front end only). Court connections, docket entries, suggested deadlines and the e-filing steps.
// Deterministic, so screens look the same on every load; every screen that shows it labels it "Demo".
import type { CaseView } from "../types";
import { hash, pick } from "./hash";
import { fmtDate } from "../format";

/* ───────────── Dockets & e-filing ───────────── */
export type CourtConnection = { id: string; name: string; system: string; status: "Connected" | "Syncing" | "Needs login"; lastSync: string; cases: number };
export const COURT_CONNECTIONS: CourtConnection[] = [
  { id: "cc1", name: "U.S. District Court, C.D. Cal.", system: "PACER / CM-ECF (federal)", status: "Connected", lastSync: "12 min ago", cases: 2 },
  { id: "cc2", name: "Superior Court of California, Los Angeles", system: "State e-filing portal", status: "Connected", lastSync: "1 h ago", cases: 3 },
  { id: "cc3", name: "Orange County Superior & Family Court", system: "State e-filing portal", status: "Syncing", lastSync: "now", cases: 2 },
  { id: "cc4", name: "Superior Court, San Diego", system: "State e-filing portal", status: "Needs login", lastSync: "3 days ago", cases: 0 },
  { id: "cc5", name: "Immigration Court, Los Angeles (EOIR)", system: "EOIR Courts & Appeals System (ECAS)", status: "Connected", lastSync: "2 h ago", cases: 1 },
  { id: "cc6", name: "Probate Court, Los Angeles", system: "State e-filing portal", status: "Connected", lastSync: "5 h ago", cases: 1 },
];

export type DocketEntry = { id: string; no: number; date: string; title: string; filedBy: string; pages: number; isNew: boolean };
export type CalendarSuggestion = { id: string; title: string; date: string; rule: string; fromEntry: number };
const addDays = (iso: string, n: number) => { const d = new Date(iso + "T00:00:00"); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

export function docketFor(c: CaseView, todayIso: string) {
  const opp = c.title.split(/\s+v\.?\s+/i)[1] ?? "Defendant";
  const base = [
    { d: c.opened, t: "Complaint filed", by: c.client },
    { d: addDays(c.opened, 2), t: "Summons issued", by: "Clerk" },
    { d: addDays(c.opened, 9), t: "Proof of service of summons", by: c.client },
    { d: addDays(c.opened, 31), t: "Answer to complaint", by: opp },
    ...c.hearings.map((hh) => ({ d: hh.date, t: `Minute order: ${hh.title}`, by: "Court" })),
    { d: addDays(todayIso, -2), t: `Notice of motion and motion to compel further responses`, by: opp },
    { d: addDays(todayIso, -1), t: "Order setting case management conference", by: "Court" },
  ].filter((e) => e.d && e.d <= todayIso).sort((a, b) => a.d.localeCompare(b.d));
  const entries: DocketEntry[] = base.map((e, i) => ({ id: `${c.id}-k${i}`, no: i + 1, date: e.d, title: e.t, filedBy: e.by, pages: pick(hash(c.id + e.t), 2, 38), isNew: e.d >= addDays(todayIso, -3) })).reverse();
  const suggestions: CalendarSuggestion[] = entries.filter((e) => e.isNew).flatMap((e) => e.title.includes("motion to compel")
    ? [{ id: e.id + "-opp", title: "Opposition to motion to compel due", date: addDays(e.date, 14), rule: "9 court days before hearing (demo rule)", fromEntry: e.no }]
    : e.title.includes("case management")
      ? [{ id: e.id + "-cmc", title: "Case management statement due", date: addDays(e.date, 20), rule: "15 days before conference (demo rule)", fromEntry: e.no }, { id: e.id + "-mc", title: "Meet and confer with opposing counsel", date: addDays(e.date, 10), rule: "Before the statement is filed", fromEntry: e.no }]
      : []);
  return { entries, suggestions };
}

export const FILING_TYPES = [
  { type: "Motion", fee: 60 }, { type: "Opposition / reply", fee: 0 }, { type: "Declaration / exhibit", fee: 0 },
  { type: "Proposed order", fee: 0 }, { type: "Complaint (new case)", fee: 435 }, { type: "Notice", fee: 0 },
];
export const FILING_STEPS = ["Court", "Documents", "Fees", "Review", "Submitted"] as const;
export type FilingStatus = "Submitted" | "Under clerk review" | "Accepted" | "Rejected";

/** Past e-filings shown on the Dockets page, built from the firm's own cases and documents. */
export type SampleFiling = { id: string; caseTitle: string; court: string; docs: { name: string; type: string }[]; fee: number; status: FilingStatus; at: string };
export function sampleFilings(cases: CaseView[]): SampleFiling[] {
  const statuses: FilingStatus[] = ["Accepted", "Under clerk review", "Accepted", "Rejected", "Accepted"];
  return cases
    .filter((c) => c.status !== "Closed" && c.docs.some((d) => /motion|complaint|petition|pleading|opposition/i.test(d.name + d.type)))
    .slice(0, 5)
    .map((c, i) => {
      const doc = c.docs.find((d) => /motion|complaint|petition|pleading|opposition/i.test(d.name + d.type))!;
      const motion = /motion/i.test(doc.name);
      return {
        id: `sf-${c.id}`, caseTitle: c.title, court: c.court, docs: [{ name: doc.name, type: motion ? "Motion" : "Notice" }],
        fee: motion ? 60 : 0, status: statuses[i % statuses.length], at: fmtDate(doc.uploaded),
      };
    });
}
