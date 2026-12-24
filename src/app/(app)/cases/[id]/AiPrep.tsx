"use client";
import { RefreshCw, Pencil, Check, Sparkles } from "lucide-react";
import { btn as uiBtn } from "@/components/ui";
import { useMemo, useState } from "react";
import type { CaseView } from "@/lib/types";
import { buildPrep, type PrepData } from "@/lib/demo/case-prep";
import type { Sourced } from "@/lib/demo/sources";
import { fmtDate } from "@/lib/format";
import { Card, Badge, DemoBadge, SourceChips, AiNote, ChipToggle } from "@/components/ui";
import SimilarCases from "@/components/SimilarCases";

const btn = uiBtn.small;
const KIND_LABEL: Record<string, string> = { case: "Case", doc: "Documents", meeting: "Meetings", hearing: "Hearings" };

/** Editable list of sourced statements. Editing keeps the sources; a statement without a source is never shown. */
function SourcedList({ items, editing, onChange }: { items: Sourced[]; editing: boolean; onChange: (items: Sourced[]) => void }) {
  return (
    <ul className="space-y-3">
      {items.filter((i) => i.sources.length).map((i) => (
        <li key={i.id} className="text-sm">
          {editing
            ? <textarea aria-label="Edit statement" value={i.text} rows={2} onChange={(e) => onChange(items.map((x) => (x.id === i.id ? { ...x, text: e.target.value } : x)))} className="w-full rounded-lg border border-transparent bg-muted px-3.5 py-3 transition hover:border-line focus:border-accent-500 focus:bg-surface" />
            : <p>{i.text}</p>}
          <SourceChips sources={i.sources} />
        </li>
      ))}
    </ul>
  );
}

export default function AiPrep({ c }: { c: CaseView }) {
  const initial = useMemo(() => buildPrep(c), [c]);
  const [prep, setPrep] = useState<PrepData>(initial);
  const [editing, setEditing] = useState(false);
  const [approved, setApproved] = useState<string>();
  const [generatedAt, setGeneratedAt] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [kinds, setKinds] = useState<string[]>(["case", "doc", "meeting", "hearing"]);
  const [open, setOpen] = useState<string>();

  const regenerate = () => {
    setBusy(true); setEditing(false); setApproved(undefined);
    setTimeout(() => { setPrep(buildPrep(c)); setGeneratedAt(new Date().toLocaleTimeString()); setBusy(false); }, 900);
  };
  const timeline = prep.timeline.filter((t) => kinds.includes(t.source.kind));
  const gaps = prep.evidence.filter((e) => e.status !== "have").length;

  return (
    <div className="space-y-6">
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-50 text-brand-600"><Sparkles size={17} aria-hidden /></span>
          <h2 className="font-semibold">AI case prep</h2>
          <DemoBadge />
          {approved ? <Badge tone="green">Approved {approved}</Badge> : <Badge tone="amber">Draft – needs your review</Badge>}
          {generatedAt && <span className="text-xs text-slate-500">Regenerated {generatedAt}</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={btn} disabled={busy} onClick={regenerate}><RefreshCw size={13} aria-hidden className={busy ? "animate-spin" : ""} />{busy ? "Regenerating…" : "Regenerate"}</button>
          <button className={btn} disabled={busy} onClick={() => { setEditing(!editing); setApproved(undefined); }}><Pencil size={13} aria-hidden />{editing ? "Done editing" : "Edit"}</button>
          <button className={uiBtn.smallPrimary} disabled={busy || editing || !!approved}
            onClick={() => setApproved(new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }))}><Check size={13} aria-hidden />Approve</button>
        </div>
      </Card>

      <div className={`grid gap-6 lg:grid-cols-3 ${busy ? "animate-pulse opacity-60" : ""}`} aria-busy={busy}>
        <Card className="lg:col-span-2">
          <h3 className="font-semibold">Case brief: key facts</h3>
          <div className="mt-3"><SourcedList items={prep.facts} editing={editing} onChange={(facts) => setPrep({ ...prep, facts })} /></div>
          <h3 className="mt-6 font-semibold">Claims</h3>
          <div className="mt-3"><SourcedList items={prep.claims} editing={editing} onChange={(claims) => setPrep({ ...prep, claims })} /></div>
        </Card>
        <Card>
          <h3 className="font-semibold">Parties</h3>
          <ul className="mt-3 space-y-3 text-sm">
            {prep.parties.map((p) => (
              <li key={`${p.role}-${p.name}`}><span className="font-medium">{p.name}</span> <Badge>{p.role}</Badge><SourceChips sources={p.sources} /></li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">Timeline</h3>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Filter timeline">
            {Object.entries(KIND_LABEL).map(([k, l]) => (
              <ChipToggle key={k} on={kinds.includes(k)} onToggle={() => setKinds(kinds.includes(k) ? kinds.filter((x) => x !== k) : [...kinds, k])}>{l}</ChipToggle>
            ))}
          </div>
        </div>
        <ol className="relative mt-5 space-y-4 border-l border-line pl-5">
          {timeline.length === 0 && <p className="text-sm text-slate-500">Nothing to show for these filters.</p>}
          {timeline.map((t) => (
            <li key={t.id} className="relative">
              <span className="absolute -left-[26px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-brand-500 ring-1 ring-brand-200" aria-hidden />
              <button onClick={() => setOpen(open === t.id ? undefined : t.id)} aria-expanded={open === t.id} className="text-left">
                <span className="text-xs text-slate-500">{fmtDate(t.date)}</span>
                <span className="block text-sm font-medium hover:text-brand-600">{t.title}</span>
              </button>
              {open === t.id && t.detail && <p className="mt-1 text-sm text-slate-600">{t.detail}</p>}
              <SourceChips sources={[t.source]} />
            </li>
          ))}
        </ol>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="font-semibold">Issues to watch</h3>
          <ul className="mt-3 space-y-3">
            {prep.issues.length === 0 && <p className="text-sm text-slate-500">No open issues found.</p>}
            {prep.issues.map((i) => (
              <li key={i.id} className="text-sm">
                <Badge tone={i.severity === "high" ? "red" : i.severity === "medium" ? "amber" : "slate"}>{i.severity}</Badge> {i.text}
                <SourceChips sources={i.sources} />
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <div className="flex items-center justify-between"><h3 className="font-semibold">Evidence checklist</h3>{gaps > 0 && <Badge tone="red">{gaps} gap{gaps > 1 ? "s" : ""}</Badge>}</div>
          <ul className="mt-3 space-y-3">
            {prep.evidence.map((e) => (
              <li key={e.id} className="flex gap-3 text-sm">
                <span aria-label={e.status} className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs ${e.status === "have" ? "bg-muted text-slate-700" : e.status === "partial" ? "bg-muted text-slate-700" : "bg-brand-600 text-white"}`}>
                  {e.status === "have" ? "✓" : e.status === "partial" ? "~" : "!"}
                </span>
                <span className="min-w-0"><span className="font-medium">{e.item}</span><span className="block text-slate-500">{e.note}</span>{e.sources.length > 0 && <SourceChips sources={e.sources} />}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <SimilarCases area={c.area} caseId={c.id} />
      <AiNote>Demo output built from this case&apos;s own records. When AI is connected, every statement will still link to the document, meeting or hearing it came from, and nothing is shared with the client until you approve it.</AiNote>
    </div>
  );
}
