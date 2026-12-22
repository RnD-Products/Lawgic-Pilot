// Demo data (front end only). AI Prep and Strategy tabs: demo output built deterministically from the case's own records.
// Deterministic, so screens look the same on every load; every screen that shows it labels it "Demo".
import type { CaseView } from "../types";
import { daysFromToday, fmtDate } from "../format";
import { type SourceRef, type Sourced, src } from "./sources";
import { SAMPLE_CASES } from "./research";
import { overlap, splitParties } from "./text";

/* ---------- AI Prep ---------- */

export type TimelineEvent = { id: string; date: string; title: string; detail: string; source: SourceRef };
export type EvidenceItem = { id: string; item: string; status: "have" | "partial" | "missing"; note: string; sources: SourceRef[] };
export type PrepData = {
  facts: Sourced[]; parties: { name: string; role: string; sources: SourceRef[] }[]; claims: Sourced[];
  timeline: TimelineEvent[]; issues: (Sourced & { severity: "high" | "medium" | "low" })[]; evidence: EvidenceItem[];
};

const CLAIMS_BY_AREA: Record<string, string[]> = {
  "Personal injury": ["Negligence: duty, breach, causation and damages", "Damages: medical expenses, lost wages, pain and suffering"],
  "Family law": ["Custody and parenting time", "Division of community property", "Child and spousal support"],
  "Criminal defense": ["Suppression of evidence obtained in the stop", "Reasonable doubt on identification"],
  "Employment": ["Wrongful termination", "Retaliation after protected complaint", "Unpaid overtime"],
  "Immigration": ["Eligibility for the requested status", "Waiver of inadmissibility"],
  "Estate planning & probate": ["Validity of the will", "Accounting by the personal representative"],
  "Business & corporate": ["Breach of contract", "Breach of fiduciary duty"],
  default: ["Primary claim as pleaded", "Damages and remedies"],
};

const EVIDENCE_BY_AREA: Record<string, string[]> = {
  "Personal injury": ["Police / incident report", "Medical records and bills", "Photos of the scene and injuries", "Witness statements", "Proof of lost wages", "Insurance policy and claim correspondence"],
  "Family law": ["Financial disclosures", "Tax returns (3 years)", "Property valuations", "Parenting schedule records", "Communications log"],
  "Criminal defense": ["Police report", "Body-cam / dash-cam footage", "Lab results", "Witness statements", "Chain-of-custody records"],
  "Employment": ["Employment contract / handbook", "Pay records and timesheets", "Termination letter", "Complaint emails", "Performance reviews"],
  default: ["Engagement letter", "Key contracts / agreements", "Correspondence with the other side", "Witness statements", "Damages calculation"],
};

export function buildPrep(c: CaseView): PrepData {
  const record = src.record(c);
  const { first, second } = splitParties(c.title);
  const facts: Sourced[] = [
    { id: "f-open", text: `Matter opened on ${fmtDate(c.opened)} for ${c.client}${c.court ? ` in ${c.court}` : ""}.`, sources: [record] },
    ...c.meetings.flatMap((m) => m.keyFacts.slice(0, 3).map((f, i) => ({ id: `f-${m.id}-${i}`, text: f, sources: [src.meeting(m)] }))),
    ...c.hearings.filter((h) => h.summary).map((h) => ({ id: `f-${h.id}`, text: h.summary!, sources: [src.hearing(h)] })),
  ];
  if (facts.length === 1) facts.push({ id: "f-none", text: "No meeting notes or hearing records yet. Record a client meeting to add facts here.", sources: [record] });

  const parties = [
    { name: c.client, role: "Client", sources: [record] },
    ...(second && second !== c.client ? [{ name: second, role: "Opposing party", sources: [record] }] : []),
    ...(first && !c.client.toLowerCase().includes(first.toLowerCase()) && !first.toLowerCase().includes(c.client.toLowerCase()) && second ? [{ name: first, role: "Party", sources: [record] }] : []),
    ...(c.judge ? [{ name: c.judge, role: "Judge", sources: [record] }] : []),
  ];

  const claims = (CLAIMS_BY_AREA[c.area] ?? CLAIMS_BY_AREA.default).map((t, i) => ({ id: `cl-${i}`, text: t, sources: [record, ...c.docs.slice(0, 1).map(src.doc)] }));

  const timeline: TimelineEvent[] = [
    { id: "t-open", date: c.opened, title: "Matter opened", detail: `${c.area} matter for ${c.client}`, source: record },
    ...c.docs.map((d) => ({ id: `t-${d.id}`, date: d.uploaded, title: `Document added: ${d.name}`, detail: d.type, source: src.doc(d) })),
    ...c.meetings.map((m) => ({ id: `t-${m.id}`, date: m.date, title: m.title, detail: m.summary.slice(0, 140), source: src.meeting(m) })),
    ...c.hearings.map((h) => ({ id: `t-${h.id}`, date: h.date, title: h.title, detail: [h.outcome, h.nextDate && `next date ${fmtDate(h.nextDate)}`].filter(Boolean).join(" · "), source: src.hearing(h) })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const evidence: EvidenceItem[] = (EVIDENCE_BY_AREA[c.area] ?? EVIDENCE_BY_AREA.default).map((item, i) => {
    const docs = c.docs.filter((d) => overlap(item, `${d.name} ${d.type} ${d.tags.join(" ")}`) > 0);
    const mentioned = c.meetings.filter((m) => overlap(item, [...m.keyFacts, ...m.actionItems].join(" ")) > 0);
    const status: EvidenceItem["status"] = docs.length ? "have" : mentioned.length ? "partial" : "missing";
    return {
      id: `e-${i}`, item, status,
      note: status === "have" ? `Found in ${docs.length} document${docs.length > 1 ? "s" : ""}` : status === "partial" ? "Mentioned in a meeting but not in the file yet" : "Gap: nothing in the file yet",
      sources: [...docs.map(src.doc), ...mentioned.map(src.meeting)].slice(0, 3),
    };
  });

  const missing = evidence.filter((e) => e.status === "missing");
  const issues = [
    ...(missing.length ? [{ id: "i-gaps", severity: "high" as const, text: `${missing.length} evidence item${missing.length > 1 ? "s" : ""} not in the file: ${missing.slice(0, 3).map((e) => e.item.toLowerCase()).join(", ")}.`, sources: [record] }] : []),
    ...c.hearings.flatMap((h) => h.courtAsks.slice(0, 2).map((a, i) => ({ id: `i-${h.id}-${i}`, severity: "medium" as const, text: `Court order to comply with: ${a}`, sources: [src.hearing(h)] }))),
    ...c.tasks.filter((t) => !t.done && t.due && t.due < daysFromToday(0)).map((t) => ({ id: `i-${t.id}`, severity: "high" as const, text: `Overdue task: ${t.text}`, sources: [record] })),
    ...(c.nextDate ? [{ id: "i-next", severity: "low" as const, text: `Prepare for ${c.nextEvent ?? "the next court date"} on ${fmtDate(c.nextDate)}.`, sources: [record] }] : []),
  ];
  return { facts, parties, claims, timeline, issues, evidence };
}

/* ---------- Strategy ---------- */

export type StrategySection = { key: string; title: string; items: Sourced[] };

export function buildStrategy(c: CaseView, prep: PrepData): StrategySection[] {
  const record = src.record(c);
  const firstFact = prep.facts[1] ?? prep.facts[0];
  const research = SAMPLE_CASES.filter((r) => r.area === c.area).slice(0, 2).map((r): SourceRef => ({ kind: "research", id: r.id, label: `${r.name} (demo)` }));
  const missing = prep.evidence.filter((e) => e.status !== "have");
  return [
    { key: "for", title: "Arguments for our client", items: [
      { id: "s1", text: `Lead with the strongest documented facts: ${firstFact.text}`, sources: firstFact.sources },
      ...prep.claims.slice(0, 1).map((cl) => ({ id: "s2", text: `Frame the case around "${cl.text}" and tie each element to a document.`, sources: [...cl.sources, ...research.slice(0, 1)] })),
    ] },
    { key: "against", title: "Likely counter-arguments", items: [
      { id: "s3", text: "Expect the other side to challenge causation and the extent of damages.", sources: [record, ...research.slice(1, 2)] },
      ...(missing[0] ? [{ id: "s4", text: `Without ${missing[0].item.toLowerCase()}, they will argue our account is unsupported.`, sources: [record] }] : []),
    ] },
    { key: "weak", title: "Weaknesses to address", items: prep.issues.filter((i) => i.severity !== "low").slice(0, 3).map((i) => ({ id: `w-${i.id}`, text: i.text, sources: i.sources })) },
    { key: "missing", title: "Missing evidence", items: missing.map((e) => ({ id: `m-${e.id}`, text: `${e.item} — ${e.note.toLowerCase()}`, sources: e.sources.length ? e.sources : [record] })) },
    { key: "next", title: "Next procedural steps", items: [
      ...(c.nextDate ? [{ id: "n1", text: `Prepare for ${c.nextEvent ?? "the next hearing"} on ${fmtDate(c.nextDate)}.`, sources: [record] }] : []),
      ...c.tasks.filter((t) => !t.done).slice(0, 3).map((t) => ({ id: `n-${t.id}`, text: t.text, sources: [record] })),
      ...(c.status === "Closed" ? [{ id: "n-closed", text: `Matter closed${c.outcome ? ` (${c.outcome.toLowerCase()})` : ""}: confirm the closing letter was sent, release any trust funds and set the file retention date.`, sources: [record] }] : []),
    ] },
  ].map((s) => ({ ...s, items: s.items.filter((i) => i.sources.length) }));
}

export function strategyAnswer(question: string, sections: StrategySection[]): Sourced & { followups: string[] } {
  const all = sections.flatMap((s) => s.items.map((i) => ({ ...i, section: s.title })));
  const ranked = all.map((i) => ({ i, score: overlap(question, `${i.section} ${i.text}`) })).sort((a, b) => b.score - a.score);
  const picks = (ranked[0]?.score ? ranked.filter((r) => r.score > 0) : ranked).slice(0, 2).map((r) => r.i);
  if (!picks.length) return { id: crypto.randomUUID(), text: "I don't have a sourced answer for that yet. Add documents or meeting notes and ask again.", sources: [], followups: [] };
  return {
    id: crypto.randomUUID(),
    text: picks.map((p) => `${p.section}: ${p.text}`).join("\n\n"),
    sources: picks.flatMap((p) => p.sources).filter((s, i, a) => a.findIndex((x) => x.id === s.id) === i),
    followups: ["What evidence is still missing?", "What will the other side argue?", "What are the next procedural steps?"],
  };
}
