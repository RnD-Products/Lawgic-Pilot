"use client";
import { useState } from "react";
import { CircleCheck, CircleDashed, Circle } from "lucide-react";
import { SOC2_CONTROLS, RESIDENCY_REGIONS, RETENTION } from "@/lib/demo/settings";
import { Card, Badge, DemoBadge } from "@/components/ui";

type Row = { id: string; at: string; action: string; entity: string; actor: string };
const ST = { done: { l: "Done", t: "green", i: CircleCheck, c: "text-slate-700" }, in_progress: { l: "In progress", t: "amber", i: CircleDashed, c: "text-slate-500" }, todo: { l: "To do", t: "slate", i: Circle, c: "text-slate-300" } } as const;

export default function SecurityCenter({ log, preview }: { log: Row[]; preview: boolean }) {
  const done = SOC2_CONTROLS.filter((c) => c.status === "done").length;
  const [region, setRegion] = useState(RESIDENCY_REGIONS[0]);
  const [retention, setRetention] = useState(Object.fromEntries(RETENTION.map((r) => [r.data, r.value])));
  const [twoFa, setTwoFa] = useState<"off" | "admins" | "all">("admins");
  const [action, setAction] = useState("all");
  const [q, setQ] = useState("");
  const actions = [...new Set(log.map((r) => r.action))];
  const rows = log.filter((r) => (action === "all" || r.action === action) && (!q || `${r.actor} ${r.entity}`.toLowerCase().includes(q.toLowerCase())));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {preview && <Card>
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">SOC 2 readiness</h2><DemoBadge label="Demo checklist" /></div>
        <div className="mt-3 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand-600" style={{ width: `${(done / SOC2_CONTROLS.length) * 100}%` }} /></div>
        <p className="mt-1 text-xs text-slate-500">{done} of {SOC2_CONTROLS.length} controls in place. Not yet audited.</p>
        <ul className="mt-3 space-y-2 text-sm">
          {SOC2_CONTROLS.map((c) => (
            <li key={c.item} className="flex items-start gap-2">{(() => { const S = ST[c.status]; return <S.i size={16} aria-hidden className={`mt-0.5 shrink-0 ${S.c}`} />; })()}<span className="min-w-0 flex-1">{c.item}<span className="block text-xs text-slate-500">{c.area}</span></span><Badge tone={ST[c.status].t}>{ST[c.status].l}</Badge></li>
          ))}
        </ul>
      </Card>}
      <div className={`space-y-6 ${preview ? "" : "lg:col-span-2"}`}>
        <Card>
          <h2 className="font-semibold">AI data use</h2>
          <p className="mt-2 rounded-lg bg-muted p-3 text-sm text-slate-700"><b>Your data never trains AI models.</b> Case files, recordings and transcripts are sent to the AI provider only to produce your summaries, under a no-training agreement, and are not kept by the provider.</p>
          <ul className="mt-3 space-y-1 text-sm text-slate-600"><li>✓ AI output always needs a lawyer&apos;s approval before a client sees it</li><li>✓ Every AI statement links to its source</li><li>✓ You can turn AI features off for any case</li></ul>
        </Card>
        {preview && <><Card>
          <h2 className="font-semibold">Two-factor sign-in</h2>
          <div className="mt-3 space-y-2 text-sm" role="radiogroup" aria-label="Two-factor enforcement">
            {([["off", "Optional for everyone"], ["admins", "Required for owners"], ["all", "Required for all members"]] as const).map(([k, l]) => (
              <label key={k} className="flex items-center gap-2"><input type="radio" name="2fa" checked={twoFa === k} onChange={() => setTwoFa(k)} />{l}</label>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500">Demo setting: enforcement turns on with the production sign-in upgrade.</p>
        </Card>
        <Card>
          <h2 className="font-semibold">Data residency</h2>
          <select value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Data region" className="mt-3 w-full rounded-lg border border-line bg-muted focus:border-brand-500 focus:bg-surface px-3 py-2 text-sm">{RESIDENCY_REGIONS.map((r) => <option key={r}>{r}</option>)}</select>
          <p className="mt-2 text-xs text-slate-500">Where your database, files and backups are stored. Changing region is a migration — demo only.</p>
        </Card></>}
      </div>
      {preview && <Card className="lg:col-span-2">
        <h2 className="font-semibold">Retention policies</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {RETENTION.map((r) => (
            <label key={r.data} className="text-sm">{r.data}<select value={retention[r.data]} onChange={(e) => setRetention({ ...retention, [r.data]: e.target.value })} className="mt-1 w-full rounded-lg border border-line bg-muted focus:border-brand-500 focus:bg-surface px-2 py-1.5">{r.options.map((o) => <option key={o}>{o}</option>)}</select></label>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">Demo: policies are shown here but nothing is deleted automatically yet.</p>
      </Card>}
      <Card className="min-w-0 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2"><h2 className="font-semibold">Audit log</h2><Badge tone="green">Live data</Badge></div>
          <div className="flex flex-wrap gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by person or record" aria-label="Filter audit log" className="rounded-lg border border-line bg-muted focus:border-brand-500 focus:bg-surface px-3 py-1.5 text-sm" />
            <select value={action} onChange={(e) => setAction(e.target.value)} aria-label="Action" className="rounded-lg border border-line bg-muted focus:border-brand-500 focus:bg-surface px-2 py-1.5 text-sm"><option value="all">All actions</option>{actions.map((a) => <option key={a}>{a}</option>)}</select>
          </div>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead className="text-left text-slate-500"><tr><th className="py-2 font-medium">When</th><th className="font-medium">Who</th><th className="font-medium">Action</th><th className="font-medium">Record</th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.length === 0 && <tr><td colSpan={4} className="py-3 text-slate-500">No entries.</td></tr>}
              {rows.slice(0, 50).map((r) => (
                <tr key={r.id}><td className="py-2 whitespace-nowrap text-slate-500">{new Date(r.at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</td><td>{r.actor}</td><td><Badge>{r.action}</Badge></td><td>{r.entity}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-slate-500">Showing the latest {Math.min(50, rows.length)} of {log.length} recorded events for your firm.</p>
      </Card>
    </div>
  );
}
