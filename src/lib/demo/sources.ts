// Demo data (front end only). Where a demo statement came from (a document, meeting, hearing, case record or research result).
// Deterministic, so screens look the same on every load; every screen that shows it labels it "Demo".
import type { CaseView } from "../types";
import { fmtDate } from "../format";

export type SourceKind = "doc" | "meeting" | "hearing" | "case" | "research";
export type SourceRef = { kind: SourceKind; id: string; label: string };
export type Sourced = { id: string; text: string; sources: SourceRef[] };

export const src = {
  doc: (d: CaseView["docs"][number]): SourceRef => ({ kind: "doc", id: d.id, label: d.name }),
  meeting: (m: CaseView["meetings"][number]): SourceRef => ({ kind: "meeting", id: m.id, label: `${m.title} · ${fmtDate(m.date)}` }),
  hearing: (h: CaseView["hearings"][number]): SourceRef => ({ kind: "hearing", id: h.id, label: `${h.title} · ${fmtDate(h.date)}` }),
  record: (c: CaseView): SourceRef => ({ kind: "case", id: c.id, label: "Case record" }),
};
