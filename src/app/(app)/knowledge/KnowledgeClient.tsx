"use client";
import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import type { CaseOption } from "@/lib/types";
import { uploadDocuments } from "@/app/actions/cases";
import { KB_ITEMS, type KbItem } from "@/lib/demo/knowledge";
import { Card, PageHeader, Badge, DemoBadge, StatusMessage, type Msg, btn } from "@/components/ui";

const OUTCOME_TONE: Record<KbItem["outcome"], string> = { Won: "green", Granted: "green", Settled: "blue", Denied: "red", Pending: "slate" };
const KINDS = ["All", "Brief", "Motion", "Winning argument", "Memo", "Checklist"] as const;

export default function KnowledgeClient({ cases }: { cases: CaseOption[] }) {
  const [q, setQ] = useState("");
  const [area, setArea] = useState("All");
  const [kind, setKind] = useState<(typeof KINDS)[number]>("All");
  const [winsOnly, setWinsOnly] = useState(false);
  const [open, setOpen] = useState<string>();
  const collections = useMemo(() => Object.entries(KB_ITEMS.reduce<Record<string, number>>((m, i) => ({ ...m, [i.area]: (m[i.area] ?? 0) + 1 }), {})), []);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const items = KB_ITEMS.filter((i) =>
    (area === "All" || i.area === area) && (kind === "All" || i.kind === kind) && (!winsOnly || ["Won", "Granted", "Settled"].includes(i.outcome)) &&
    words.every((w) => [i.title, i.excerpt, i.author, i.matter, ...i.tags].join(" ").toLowerCase().includes(w)));

  return (
    <>
      <PageHeader title="Firm knowledge base" subtitle="Past briefs, motions and arguments that worked — searchable and reusable." action={<DemoBadge label="Demo: sample library" />} />
      <div className="grid gap-6 lg:grid-cols-4">
        <Card>
          <h2 className="text-sm font-semibold">Collections</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {[["All", KB_ITEMS.length] as const, ...collections].map(([a, n]) => (
              <li key={a}><button onClick={() => setArea(a)} aria-current={area === a} className={`flex h-9 w-full items-center justify-between rounded-xl px-3 text-left transition ${area === a ? "bg-muted font-medium text-ink" : "text-slate-600 hover:bg-slate-50 hover:text-ink"}`}><span>{a === "All" ? "Everything" : a}</span><span className="text-slate-500">{n}</span></button></li>
            ))}
          </ul>
        </Card>
        <div className="min-w-0 space-y-4 lg:col-span-3">
          <Card className="flex flex-wrap items-center gap-3">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search e.g. spoliation, arbitration, custody…" aria-label="Search the knowledge base" className="min-w-0 flex-1 basis-60 rounded-lg border border-transparent bg-muted px-3.5 text-sm text-ink placeholder:text-slate-400 transition hover:border-line focus:border-accent-500 focus:bg-surface h-10" />
            <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} aria-label="Type" className="rounded-lg border border-transparent bg-muted px-3.5 text-sm text-ink placeholder:text-slate-400 transition hover:border-line focus:border-accent-500 focus:bg-surface h-10">{KINDS.map((k) => <option key={k}>{k}</option>)}</select>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={winsOnly} onChange={(e) => setWinsOnly(e.target.checked)} />Wins only</label>
          </Card>
          <p className="text-sm text-slate-500">{items.length} result{items.length === 1 ? "" : "s"}</p>
          {items.length === 0 && <Card><p className="text-sm text-slate-500">Nothing matches. Try fewer words or another collection.</p></Card>}
          {items.map((i) => <KbCard key={i.id} i={i} cases={cases} open={open === i.id} onToggle={() => setOpen(open === i.id ? undefined : i.id)} />)}
        </div>
      </div>
    </>
  );
}

function KbCard({ i, cases, open, onToggle }: { i: KbItem; cases: CaseOption[]; open: boolean; onToggle: () => void }) {
  const [caseId, setCaseId] = useState(cases[0]?.id ?? "");
  const [msg, setMsg] = useState<Msg>();
  const [pending, start] = useTransition();
  const use = () => start(async () => {
    const fd = new FormData();
    fd.set("files", new File([`${i.title}\n${i.kind} · ${i.area} · ${i.matter} (${i.year}) · by ${i.author} · outcome: ${i.outcome}\n\n${i.excerpt}\n\n[Copied from the firm knowledge base — sample content (demo)]`], `KB - ${i.title}.txt`.replace(/[/\\:]/g, "-"), { type: "text/plain" }));
    const r = await uploadDocuments(caseId, fd);
    setMsg(r.ok ? { ok: true, text: "Copied into the case's documents" } : { ok: false, text: r.error });
  });
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0"><h3 className="font-medium">{i.title}</h3><p className="text-xs text-slate-500">{i.matter} · {i.year} · by {i.author}</p></div>
        <div className="flex shrink-0 gap-1"><Badge>{i.kind}</Badge><Badge tone={OUTCOME_TONE[i.outcome]}>{i.outcome}</Badge></div>
      </div>
      <p className={`mt-2 text-sm text-slate-700 ${open ? "" : "line-clamp-2"}`}>{i.excerpt}</p>
      <div className="mt-2 flex flex-wrap gap-1">{i.tags.map((t) => <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">#{t}</span>)}<span className="px-1 py-0.5 text-xs text-slate-500">{i.area}</span></div>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-sm">
        <button onClick={onToggle} className="text-brand-600">{open ? "Show less" : "Preview"}</button>
        <span className="ml-auto flex flex-wrap items-center gap-2">
          <select value={caseId} onChange={(e) => { setCaseId(e.target.value); setMsg(undefined); }} aria-label="Case" className="max-w-52 rounded-lg border border-transparent bg-muted px-3.5 text-sm text-ink placeholder:text-slate-400 transition hover:border-line focus:border-accent-500 focus:bg-surface h-10">{cases.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
          <button disabled={!caseId || pending} onClick={use} className={btn.smallPrimary}>{pending ? "Copying…" : "Use in case"}</button>
        </span>
      </div>
      <StatusMessage msg={msg} className="mt-2 text-xs">{msg?.ok && <> · <Link href={`/cases/${caseId}`} className="underline">Open case</Link></>}</StatusMessage>
    </Card>
  );
}
