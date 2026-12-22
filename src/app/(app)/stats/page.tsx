import { Suspense } from "react";
import { PageSkeleton } from "@/components/Skeleton";
import { requireUser } from "@/lib/auth";
import { listCases, listInvoices } from "@/lib/queries";
import { money } from "@/lib/format";
import { Briefcase, Trophy, Receipt, Percent } from "lucide-react";
import { Card, PageHeader, Stat } from "@/components/ui";

function Bars({ rows, fmt = (v: number) => v.toLocaleString("en-US"), fill = "bg-accent-500" }: { rows: [string, number][]; fmt?: (v: number) => string; fill?: string }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  if (!rows.length) return <p className="mt-4 text-sm text-slate-500">No data yet.</p>;
  return (
    <ul className="mt-4 space-y-3">
      {rows.map(([k, v]) => (
        <li key={k} className="text-sm">
          <div className="flex justify-between"><span>{k}</span><span className="tabular-nums text-slate-500">{fmt(v)}</span></div>
          <div className="track-hatch mt-1.5 h-2 rounded-full"><div className={`h-2 rounded-full ${fill}`} style={{ width: `${(v / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}
const count = (keys: string[]) => Object.entries(keys.reduce<Record<string, number>>((a, k) => ({ ...a, [k]: (a[k] ?? 0) + 1 }), {}));

async function StatsPage() {
  const user = await requireUser();
  const [cases, invoices] = await Promise.all([listCases(user.firm.id), listInvoices(user.firm.id)]);
  const closed = cases.filter((c) => c.status === "Closed");
  const favorable = closed.filter((c) => c.outcome === "Won" || c.outcome === "Settled").length;
  const billed = cases.reduce((s, c) => s + c.billed, 0);
  const collected = cases.reduce((s, c) => s + c.paid, 0);
  const outstanding = invoices.filter((i) => i.status === "Due" || i.status === "Overdue").reduce((s, i) => s + i.amount, 0);
  return (
    <>
      <PageHeader title="Statistics" subtitle="Firm-wide view. Open a case to see its own statistics." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Briefcase} label="Total cases" value={cases.length} hint={`${cases.length - closed.length} open`} />
        <Stat icon={Trophy} label="Favorable outcomes" value={closed.length ? `${Math.round((favorable / closed.length) * 100)}%` : "—"} hint="Won or settled, closed cases" />
        <Stat icon={Receipt} label="Billed" value={money(billed)} />
        <Stat icon={Percent} label="Collection rate" value={billed ? `${Math.round((collected / billed) * 100)}%` : "—"} hint={`${money(outstanding)} outstanding`} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card><h2 className="font-semibold">Cases by practice area</h2><Bars rows={count(cases.map((c) => c.area))} /></Card>
        <Card><h2 className="font-semibold">Active cases by stage</h2><Bars rows={count(cases.filter((c) => c.status === "Active").map((c) => c.stage))} /></Card>
        <Card><h2 className="font-semibold">Workload by lawyer (hours)</h2><Bars rows={Object.entries(cases.reduce<Record<string, number>>((a, c) => ({ ...a, [c.lead]: (a[c.lead] ?? 0) + c.hours }), {}))} /></Card>
        <Card><h2 className="font-semibold">Outcomes (closed cases)</h2><Bars rows={count(closed.map((c) => c.outcome ?? "Other"))} /></Card>
        <Card className="lg:col-span-2"><h2 className="font-semibold">Revenue by case</h2><Bars fill="bg-highlight-500" fmt={(v) => "$" + Math.round(v).toLocaleString("en-US")} rows={cases.filter((c) => c.billed > 0).sort((a, b) => b.billed - a.billed).map((c) => [c.title, c.billed])} /></Card>
      </div>
    </>
  );
}

// Data is read at request time; the page streams in behind its own boundary so client navigations show a skeleton instantly.
export default function Page() {
  return <Suspense fallback={<PageSkeleton />}><StatsPage /></Suspense>;
}
