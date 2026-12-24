"use client";
import { useState } from "react";
import { CircleCheck, CircleDashed, Circle, ShieldCheck, Sparkles, KeyRound, Globe, Archive, ScrollText } from "lucide-react";
import { SOC2_CONTROLS, RESIDENCY_REGIONS, RETENTION } from "@/lib/demo/settings";
import { Card, Badge, DemoBadge, SectionTitle, field, table } from "@/components/ui";

type Row = { id: string; at: string; action: string; entity: string; actor: string };

const VERB: Record<string, string> = { view: "Opened", approve: "Approved", create: "Created", update: "Changed", share: "Shared", delete: "Deleted", archive: "Archived", restore: "Restored", download: "Downloaded", upload: "Uploaded", login: "Signed in to", revoke: "Turned off", send: "Sent", pay: "Paid", invite: "Invited someone to" };
const THING: Record<string, string> = { ShareLink: "a client link", Case: "a case", Meeting: "a meeting", Hearing: "a hearing", Firm: "firm settings", Document: "a document", Invoice: "an invoice", Task: "a task", User: "a team member", Client: "a client", TrustEntry: "the trust ledger", IntakeLead: "an intake lead" };
const said = (r: { action: string; entity: string; actor: string }) =>
  r.action === "view" && r.actor.startsWith("Client") ? "Opened their case page" : `${VERB[r.action] ?? r.action.charAt(0).toUpperCase() + r.action.slice(1)} ${THING[r.entity] ?? r.entity.toLowerCase()}`;
/** Folds back-to-back identical events into one row with a count. */
function group(rows: Row[]) {
  const out: (Row & { n: number })[] = [];
  for (const r of rows) { const last = out[out.length - 1]; if (last && last.actor === r.actor && last.action === r.action && last.entity === r.entity) last.n++; else out.push({ ...r, n: 1 }); }
  return out;
}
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
        <SectionTitle icon={ShieldCheck} title="SOC 2 readiness" subtitle="Security controls checklist" action={<DemoBadge label="Demo checklist" />} />
        <div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand-600" style={{ width: `${(done / SOC2_CONTROLS.length) * 100}%` }} /></div>
        <p className="mt-1 text-xs text-slate-500">{done} of {SOC2_CONTROLS.length} controls in place. Not yet audited.</p>
        <ul className="mt-3 space-y-2 text-sm">
          {SOC2_CONTROLS.map((c) => (
            <li key={c.item} className="flex items-start gap-2">{(() => { const S = ST[c.status]; return <S.i size={16} aria-hidden className={`mt-0.5 shrink-0 ${S.c}`} />; })()}<span className="min-w-0 flex-1">{c.item}<span className="block text-xs text-slate-500">{c.area}</span></span><Badge tone={ST[c.status].t}>{ST[c.status].l}</Badge></li>
          ))}
        </ul>
      </Card>}
      <div className={`space-y-6 ${preview ? "" : "lg:col-span-2"}`}>
        <Card>
          <SectionTitle icon={Sparkles} title="AI data use" subtitle="What happens to your files when AI features run" />
          <p className="text-sm text-slate-700"><b>Your data never trains AI models.</b> Case files, recordings and transcripts are sent to the AI provider only to produce your summaries, under a no-training agreement, and are not kept by the provider.</p>
          <ul className="mt-4 space-y-1.5 border-t border-line pt-4 text-sm text-slate-600"><li>✓ AI output always needs a lawyer&apos;s approval before a client sees it</li><li>✓ Every AI statement links to its source</li><li>✓ You can turn AI features off for any case</li></ul>
        </Card>
        {preview && <><Card>
          <SectionTitle icon={KeyRound} title="Two-factor sign-in" subtitle="Who must use a second step to sign in" />
          <div className="space-y-2 text-sm" role="radiogroup" aria-label="Two-factor enforcement">
            {([["off", "Optional for everyone"], ["admins", "Required for owners"], ["all", "Required for all members"]] as const).map(([k, l]) => (
              <label key={k} className="flex items-center gap-2"><input type="radio" name="2fa" checked={twoFa === k} onChange={() => setTwoFa(k)} />{l}</label>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500">Demo setting: enforcement turns on with the production sign-in upgrade.</p>
        </Card>
        <Card>
          <SectionTitle icon={Globe} title="Data residency" subtitle="Where your data is stored" />
          <select value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Data region" className="w-full rounded-lg border border-transparent bg-muted px-3.5 text-sm text-ink placeholder:text-slate-400 transition hover:border-line focus:border-accent-500 focus:bg-surface h-10">{RESIDENCY_REGIONS.map((r) => <option key={r}>{r}</option>)}</select>
          <p className="mt-2 text-xs text-slate-500">Where your database, files and backups are stored. Changing region is a migration — demo only.</p>
        </Card></>}
      </div>
      {preview && <Card className="lg:col-span-2">
        <SectionTitle icon={Archive} title="Retention policies" subtitle="How long each kind of record is kept" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {RETENTION.map((r) => (
            <label key={r.data} className="text-sm">{r.data}<select value={retention[r.data]} onChange={(e) => setRetention({ ...retention, [r.data]: e.target.value })} className="mt-1 w-full rounded-lg border border-transparent bg-muted px-3.5 text-sm text-ink placeholder:text-slate-400 transition hover:border-line focus:border-accent-500 focus:bg-surface h-10">{r.options.map((o) => <option key={o}>{o}</option>)}</select></label>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">Demo: policies are shown here but nothing is deleted automatically yet.</p>
      </Card>}
      <Card className="min-w-0 px-0 lg:col-span-2">
        <div className="px-6">
          <SectionTitle icon={ScrollText} title={<span className="inline-flex items-center gap-2">Audit log<Badge tone="green">Live data</Badge></span>} subtitle="Every view, change and share in your firm" action={<div className="flex flex-wrap gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by person or record" aria-label="Filter audit log" className={field} />
            <select value={action} onChange={(e) => setAction(e.target.value)} aria-label="Action" className={field}><option value="all">All actions</option>{actions.map((a) => <option key={a} value={a}>{VERB[a] ?? a}</option>)}</select>
          </div>} />
        </div>
        <div className={table.wrap}>
          <table className={`${table.table} min-w-[480px]`}>
            <thead className={table.head}><tr><th className={table.th}>When</th><th className={table.th}>Who</th><th className={table.th}>What happened</th></tr></thead>
            <tbody className={table.body}>
              {rows.length === 0 && <tr><td colSpan={3} className={`${table.td} text-slate-500`}>No entries.</td></tr>}
              {group(rows.slice(0, 80)).slice(0, 50).map((r) => (
                <tr key={r.id} className={table.row}><td className={`${table.td} text-slate-500`}>{new Date(r.at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</td><td className={table.td}>{r.actor}</td><td className={table.td}>{said(r)}{r.n > 1 && <span className="ml-2 text-xs text-slate-500">× {r.n}</span>}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-line px-6 pt-4 text-xs text-slate-500">Showing the latest {Math.min(50, rows.length)} of {log.length} recorded events for your firm.</p>
      </Card>
    </div>
  );
}
