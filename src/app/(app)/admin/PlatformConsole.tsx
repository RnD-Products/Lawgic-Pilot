"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, CreditCard, Pause, Play, Search, Activity } from "lucide-react";
import { Card, SectionTitle, StatTile, Badge, Menu, Modal, ConfirmDialog, toast, btn, fieldBlock, labelText, table } from "@/components/ui";
import { roleLabel } from "@/lib/permissions";
import { setFirmPlan, setFirmSuspended } from "@/app/actions/platform";

export type FirmRow = {
  id: string; name: string; plan: string; region: string; size: string; areas: string[]; owner: string;
  members: number; invited: number; cases: number; createdAt: string; lastActive: string | null; suspended: boolean; onboarded: boolean; mine: boolean;
};
export type RecentUser = { id: string; name: string; email: string; firm: string; role: string; lastActive: string };

const PLANS = ["Trial", "Solo", "Firm", "Enterprise"];
const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
function ago(iso: string | null) {
  if (!iso) return "Never";
  const d = Math.round((Date.now() - new Date(iso).getTime()) / 864e5);
  return d <= 0 ? "Today" : d === 1 ? "Yesterday" : d < 45 ? `${d} days ago` : fmt(iso);
}
const status = (f: FirmRow) => (f.suspended ? { label: "Paused", tone: "rose" } : !f.onboarded ? { label: "Setting up", tone: "amber" } : f.plan === "Trial" ? { label: "Trial", tone: "blue" } : { label: "Active", tone: "green" });

type Dialog = { kind: "plan"; f: FirmRow } | { kind: "pause" | "restore"; f: FirmRow };

export default function PlatformConsole({ firms, recent }: { firms: FirmRow[]; recent: RecentUser[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [view, setView] = useState<"all" | "active" | "trial" | "paused">("all");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [plan, setPlan] = useState("Firm");
  const [saving, setSaving] = useState(false);
  const counts = {
    all: firms.length, active: firms.filter((f) => !f.suspended && f.plan !== "Trial").length,
    trial: firms.filter((f) => !f.suspended && f.plan === "Trial").length, paused: firms.filter((f) => f.suspended).length,
  };
  const shown = useMemo(() => firms.filter((f) => {
    const v = view === "all" || (view === "paused" ? f.suspended : view === "trial" ? !f.suspended && f.plan === "Trial" : !f.suspended && f.plan !== "Trial");
    return v && (!q.trim() || `${f.name} ${f.owner} ${f.region} ${f.areas.join(" ")}`.toLowerCase().includes(q.trim().toLowerCase()));
  }), [firms, view, q]);
  const seats = firms.filter((f) => !f.suspended).reduce((s, f) => s + f.members, 0);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile onCanvas label="Firms" value={firms.length} hint={`${counts.trial} on trial`} />
        <StatTile onCanvas label="Active seats" value={seats} hint="People who can sign in" />
        <StatTile onCanvas label="Cases" value={firms.reduce((s, f) => s + f.cases, 0)} hint="Across every firm" />
        <StatTile onCanvas label="Paused firms" value={counts.paused} hint={counts.paused ? "Can't sign in" : "None paused"} hintTone={counts.paused ? "warn" : undefined} />
      </div>

      <Card className="px-0 pb-2">
        <div className="px-6">
          <SectionTitle icon={Building2} title="Firms" subtitle={`${shown.length} shown`} />
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div role="tablist" aria-label="Filter firms" className="flex h-10 max-w-full items-center overflow-x-auto rounded-full bg-muted p-1 text-[13px]">
              {(["all", "active", "trial", "paused"] as const).map((k) => (
                <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => setView(k)} className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 capitalize transition ${view === k ? "bg-[#0c2426] font-medium text-white" : "text-slate-600 hover:text-ink"}`}>
                  {k === "all" ? "All" : k}<span className={view === k ? "text-white/70" : "text-slate-400"}>{counts[k]}</span>
                </button>
              ))}
            </div>
            <label className="relative w-full sm:w-72">
              <span className="sr-only">Search firms</span>
              <Search size={15} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search firm, owner, state…" className="h-10 w-full rounded-full border border-transparent bg-muted pl-9 pr-3 text-sm transition hover:border-line focus:border-accent-500 focus:bg-surface" />
            </label>
          </div>
        </div>
        {shown.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-slate-500">No firms match. <button type="button" className="font-medium text-ink underline-offset-4 hover:underline" onClick={() => { setQ(""); setView("all"); }}>Clear filters</button></p>
        ) : (
          <div className={table.wrap}>
            <table className={`${table.table} min-w-[900px]`}>
              <thead className={table.head}><tr>{["Firm", "Plan", "Status", "Seats", "Cases", "Joined", "Last active", ""].map((h, i) => <th key={i} className={table.th}>{h || <span className="sr-only">Actions</span>}</th>)}</tr></thead>
              <tbody className={table.body}>
                {shown.map((f) => {
                  const st = status(f);
                  return (
                    <tr key={f.id} className={table.row}>
                      <td className={table.td}>
                        <span className="block font-medium">{f.name}{f.mine && <span className="font-normal text-slate-500"> (your firm)</span>}</span>
                        <span className="block max-w-[280px] truncate text-xs text-slate-500">{f.owner}{f.region ? ` · ${f.region}` : ""}</span>
                      </td>
                      <td className={table.td}>{f.plan}</td>
                      <td className={table.td}><Badge tone={st.tone} dot>{st.label}</Badge></td>
                      <td className={`${table.td} tabular-nums`}>{f.members}{f.invited > 0 && <span className="text-xs text-slate-500"> +{f.invited} invited</span>}</td>
                      <td className={`${table.td} tabular-nums`}>{f.cases}</td>
                      <td className={`${table.td} text-slate-500`}>{fmt(f.createdAt)}</td>
                      <td className={`${table.td} text-slate-500`}>{ago(f.lastActive)}</td>
                      <td className={`${table.td} text-right`}>
                        <Menu label={`Actions for ${f.name}`} items={[
                          { label: "Change plan", icon: CreditCard, onSelect: () => { setPlan(f.plan); setDialog({ kind: "plan", f }); } },
                          ...(f.mine ? [] : ["divider" as const, f.suspended
                            ? { label: "Restore access", icon: Play, onSelect: () => setDialog({ kind: "restore", f }) }
                            : { label: "Pause firm", icon: Pause, danger: true, onSelect: () => setDialog({ kind: "pause", f }) }]),
                        ]} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle icon={Activity} title="Recent sign-ins" subtitle="Latest activity across every firm" />
        <ul className="divide-y divide-line text-sm">
          {recent.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <span className="min-w-0"><span className="font-medium">{u.name}</span><span className="block truncate text-xs text-slate-500">{u.email}</span></span>
              <span className="flex items-center gap-3 text-xs text-slate-500"><span>{u.firm} · {roleLabel(u.role)}</span><Badge>{ago(u.lastActive)}</Badge></span>
            </li>
          ))}
        </ul>
      </Card>

      {dialog?.kind === "plan" && (
        <Modal onClose={() => !saving && setDialog(null)} labelledBy="plan-title" className="w-full max-w-md rounded-2xl bg-surface p-6">
          <h2 id="plan-title" className="text-lg font-semibold">Change plan for {dialog.f.name}</h2>
          <p className="mt-1 text-sm text-slate-500">Plans set what the firm pays and how many seats it has. Billing for plans isn&apos;t connected yet.</p>
          <label className={`mt-4 block ${labelText}`}>Plan
            <select value={plan} onChange={(e) => setPlan(e.target.value)} className={fieldBlock}>{PLANS.map((p) => <option key={p}>{p}</option>)}</select>
          </label>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" className={btn.secondary} onClick={() => setDialog(null)}>Cancel</button>
            <button type="button" disabled={saving || plan === dialog.f.plan} className={btn.primary} onClick={async () => {
              setSaving(true); const r = await setFirmPlan(dialog.f.id, plan); setSaving(false);
              if (!r.ok) return void toast(r.error, { tone: "error" });
              toast(`${dialog.f.name} is now on ${plan}`); setDialog(null); router.refresh();
            }}>{saving ? "Saving…" : "Save plan"}</button>
          </div>
        </Modal>
      )}
      {(dialog?.kind === "pause" || dialog?.kind === "restore") && (
        <ConfirmDialog danger={dialog.kind === "pause"} title={dialog.kind === "pause" ? `Pause ${dialog.f.name}?` : `Restore ${dialog.f.name}?`}
          confirmLabel={dialog.kind === "pause" ? "Pause firm" : "Restore access"}
          body={dialog.kind === "pause" ? "Everyone at the firm is signed out and can't sign in until you restore access. Their client links stop working too. No data is deleted." : "Everyone at the firm can sign in again."}
          onConfirm={async () => { const r = await setFirmSuspended(dialog.f.id, dialog.kind === "pause"); if (r.ok) { toast(dialog.kind === "pause" ? "Firm paused" : "Access restored"); router.refresh(); } return r; }}
          onClose={() => setDialog(null)} />
      )}
    </div>
  );
}
