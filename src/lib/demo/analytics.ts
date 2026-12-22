// Demo data (front end only). Judge, court and opposing-counsel analytics, and the case Outlook. Made-up numbers.
// Deterministic, so screens look the same on every load; every screen that shows it labels it "Demo".
import type { CaseView } from "../types";
import type { SourceRef } from "./sources";
import { SAMPLE_CASES } from "./research";
import { hash, pick } from "./hash";

/* ───────────── Judge & court analytics ───────────── */
export const MOTION_TYPES = ["Motion to dismiss", "Summary judgment", "Motion to compel", "Preliminary injunction", "Motion in limine", "Continuance"] as const;
export type MotionStat = { type: string; n: number; grant: number; partial: number; deny: number; medianDays: number };
export type JudgeProfile = {
  name: string; court: string; since: number; caseload: number; medianDaysToRuling: number; reversalRate: number;
  motions: MotionStat[]; notes: string[]; firmCases: number;
};

export const SAMPLE_JUDGES: { name: string; court: string }[] = [
  { name: "Hon. R. Alvarez", court: "Superior Court of California, Los Angeles" },
  { name: "Hon. M. Brooks", court: "Family Court, Orange County" },
  { name: "Hon. T. Nguyen", court: "U.S. District Court, C.D. Cal." },
  { name: "Hon. K. Wallace", court: "Superior Court, San Diego" },
  { name: "Hon. P. Kim", court: "Superior Court, Los Angeles" },
  { name: "Hon. D. Okafor", court: "U.S. District Court, N.D. Cal." },
  { name: "Hon. S. Lindqvist", court: "Superior Court, Orange County" },
  { name: "Hon. A. Patel", court: "Court of Appeal, Second District" },
];

export function judgeProfile(name: string, court: string, firmCases = 0): JudgeProfile {
  const h = hash(name);
  const motions = MOTION_TYPES.map((type, i) => {
    const s = hash(name + type);
    const n = pick(s, 18, 140);
    const grant = pick(s >>> 3, 12, 68);
    const partial = pick(s >>> 7, 4, Math.min(22, 96 - grant));
    return { type, n, grant, partial, deny: 100 - grant - partial, medianDays: pick(s >>> 11, 9, 75) + i * 2 };
  });
  return {
    name, court, firmCases,
    since: pick(h, 2004, 2019),
    caseload: pick(h >>> 4, 280, 940),
    medianDaysToRuling: pick(h >>> 8, 21, 64),
    reversalRate: pick(h >>> 12, 4, 19),
    motions,
    notes: [
      motions[0].grant > 45 ? "Grants motions to dismiss more often than the court average, usually with leave to amend." : "Rarely dismisses at the pleading stage; expect the case to reach discovery.",
      pick(h >>> 5, 0, 1) ? "Holds firm on discovery deadlines; continuances need a specific showing." : "Open to stipulated schedule changes when both sides agree.",
      pick(h >>> 9, 0, 1) ? "Writes detailed tentative rulings the day before hearing." : "Often rules from the bench on routine motions.",
    ],
  };
}

export type CourtProfile = { name: string; filingsPerYear: number; medianMonthsToTrial: number; settlementRate: number; mtdGrantRate: number; avgJudgesActive: number; eFiling: boolean };
export function courtProfile(name: string): CourtProfile {
  const h = hash(name);
  return {
    name,
    filingsPerYear: pick(h, 4, 60) * 1000,
    medianMonthsToTrial: pick(h >>> 4, 14, 34),
    settlementRate: pick(h >>> 8, 58, 86),
    mtdGrantRate: pick(h >>> 12, 22, 51),
    avgJudgesActive: pick(h >>> 16, 6, 70),
    eFiling: true,
  };
}

export type OpposingCounsel = { id: string; name: string; firm: string; againstYou: number; settleRate: number; medianMonthsToSettle: number; trialRate: number; style: string[] };
export const OPPOSING_COUNSEL: OpposingCounsel[] = [
  { id: "oc1", name: "Dana Whitfield", firm: "Whitfield Carver LLP", againstYou: 3, settleRate: 71, medianMonthsToSettle: 11, trialRate: 9, style: ["Files early motions to dismiss", "Settles after expert depositions", "Responsive by email"] },
  { id: "oc2", name: "Martin Osei", firm: "Osei & Frank", againstYou: 1, settleRate: 48, medianMonthsToSettle: 19, trialRate: 22, style: ["Aggressive discovery", "Rarely agrees to extensions", "Tries cases"] },
  { id: "oc3", name: "Priya Raman", firm: "Northgate in-house legal", againstYou: 2, settleRate: 82, medianMonthsToSettle: 8, trialRate: 4, style: ["Prefers early mediation", "Budget-driven decisions"] },
  { id: "oc4", name: "Glen Harrow", firm: "Harrow Insurance Defense", againstYou: 4, settleRate: 66, medianMonthsToSettle: 14, trialRate: 12, style: ["Lowball first offer", "Moves after mediation", "Uses IME doctors heavily"] },
];

/** Case "Outlook": outcome ranges with drivers. Analytics, not a guarantee. */
export type OutlookRange = { label: string; low: number; high: number; tone: string };
export type Driver = { id: string; text: string; effect: "up" | "down"; sources: SourceRef[] };
export function caseOutlook(c: CaseView) {
  const h = hash(c.id + c.title);
  const rec: SourceRef = { kind: "case", id: c.id, label: "Case record" };
  const judge = judgeProfile(c.judge || "Unassigned", c.court);
  const court = courtProfile(c.court || "Court");
  const settle = court.settlementRate;
  const ranges: OutlookRange[] = [
    { label: "Settles before trial", low: Math.max(5, settle - 12), high: Math.min(95, settle + 6), tone: "bg-ink" },
    { label: "Dismissed / resolved on motion", low: Math.max(2, Math.round(judge.motions[0].grant / 4) - 4), high: Math.round(judge.motions[0].grant / 4) + 6, tone: "bg-slate-400" },
    { label: "Goes to trial", low: pick(h, 3, 7), high: pick(h >>> 3, 10, 18), tone: "bg-slate-200" },
  ];
  const missing = c.docs.length < 3;
  const drivers: Driver[] = [
    { id: "d1", effect: "up", text: `${c.court || "This court"} settles about ${settle}% of comparable cases before trial.`, sources: [{ kind: "research", id: "court", label: "Court statistics (demo)" }] },
    { id: "d2", effect: judge.motions[0].grant > 45 ? "down" : "up", text: `${c.judge || "The assigned judge"} grants motions to dismiss ${judge.motions[0].grant}% of the time${judge.motions[0].grant > 45 ? ", above average" : ", below average"}.`, sources: [{ kind: "research", id: "judge", label: "Judge analytics (demo)" }] },
    missing
      ? { id: "d3", effect: "down", text: c.docs.length ? `Only ${c.docs.length} document${c.docs.length === 1 ? "" : "s"} in the file; key evidence gaps weaken the position.` : "No documents in the file yet; key evidence gaps weaken the position.", sources: [rec] }
      : { id: "d3", effect: "up", text: `${c.docs.length} documents already in the file support the core claims.`, sources: [rec, ...c.docs.slice(0, 1).map((d) => ({ kind: "doc" as const, id: d.id, label: d.name }))] },
    ...(c.meetings.length ? [{ id: "d4", effect: "up" as const, text: `${c.meetings.length} recorded client meeting${c.meetings.length > 1 ? "s" : ""} give a consistent account of events.`, sources: c.meetings.slice(0, 2).map((m) => ({ kind: "meeting" as const, id: m.id, label: m.title })) }] : []),
  ];
  const comparables = SAMPLE_CASES.filter((r) => r.area === c.area).slice(0, 3);
  return { ranges, drivers, comparables, judge, court };
}
