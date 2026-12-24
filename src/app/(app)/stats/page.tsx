import { Suspense } from "react";
import { StatsSkeleton } from "@/components/skeletons";
import { requirePermission, caseScope } from "@/lib/auth";
import { listCases, listInvoices } from "@/lib/queries";
import { money } from "@/lib/format";
import Link from "next/link";
import { Briefcase, Trophy, Receipt, Percent, Download, Layers, Users, Gavel, DollarSign } from "lucide-react";
import { Card, PageHeader, Stat, SectionTitle, btn } from "@/components/ui";
import { STAT_RANGES, inRange, type StatRange } from "@/lib/stat-range";

function Bars({ rows, fmt = (v: number) => v.toLocaleString("en-US"), fill = "bg-accent-500" }: { rows: [string, number][]; fmt?: (v: number) => string; fill?: string }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  if (!rows.length) return <p className="mt-4 text-sm text-slate-500">No data yet.</p>;
  return (
    <ul className="space-y-3">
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

async function StatsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const user = await requirePermission("reports.view");
  const { range: r } = await searchParams;
  const range: StatRange = r && r in STAT_RANGES ? (r as StatRange) : "all";
  const [allCases, allInvoices] = await Promise.all([listCases(caseScope(user)), listInvoices(caseScope(user))]);
  const cases = allCases.filter((c) => inRange(c.opened, range));
  const invoices = allInvoices.filter((i) => cases.some((c) => c.id === i.caseId));
  const closed = cases.filter((c) => c.status === "Closed");
  const favorable = closed.filter((c) => c.outcome === "Won" || c.outcome === "Settled").length;
  const billed = cases.reduce((s, c) => s + c.billed, 0);
  const collected = cases.reduce((s, c) => s + c.paid, 0);
  const outstanding = invoices.filter((i) => i.status === "Due" || i.status === "Overdue").reduce((s, i) => s + i.amount, 0);
  return (
    <>
      <PageHeader title="Statistics" subtitle={`Firm-wide view of cases opened ${STAT_RANGES[range].phrase}. Open a case to see its own statistics.`} action={
        <a href={`/api/stats/export?range=${range}`} className={btn.secondary} download><Download size={16} aria-hidden />Export CSV</a>} />
      <nav aria-label="Date range" className="no-scrollbar scroll-fade mb-5 flex h-10 w-fit max-w-full items-center overflow-x-auto rounded-full bg-surface p-1 text-[13px]">
        {(Object.keys(STAT_RANGES) as StatRange[]).map((k) => (
          <Link key={k} href={k === "all" ? "/stats" : `/stats?range=${k}`} aria-current={k === range ? "page" : undefined}
            className={`flex h-8 shrink-0 items-center rounded-full px-3.5 ${k === range ? "bg-[#0c2426] font-medium text-white" : "text-slate-500 hover:text-ink"}`}>{STAT_RANGES[k].label}</Link>
        ))}
      </nav>
      {cases.length === 0 && <p className="mb-5 rounded-2xl bg-surface px-5 py-4 text-sm text-slate-600">No cases were opened {STAT_RANGES[range].phrase}. <Link href="/stats" className="font-medium text-ink underline">See all time</Link></p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Briefcase} label="Total cases" value={cases.length} hint={`${cases.length - closed.length} open`} />
        <Stat icon={Trophy} label="Favorable outcomes" value={closed.length ? `${Math.round((favorable / closed.length) * 100)}%` : "—"} hint="Won or settled, closed cases" />
        <Stat icon={Receipt} label="Billed" value={money(billed)} />
        <Stat icon={Percent} label="Collection rate" value={billed ? `${Math.round((collected / billed) * 100)}%` : "—"} hint={`${money(outstanding)} outstanding`} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card><SectionTitle icon={Briefcase} title="Cases by practice area" subtitle="All cases in this period" /><Bars rows={count(cases.map((c) => c.area))} /></Card>
        <Card><SectionTitle icon={Layers} title="Active cases by stage" subtitle="Where open matters stand" /><Bars rows={count(cases.filter((c) => c.status === "Active").map((c) => c.stage))} /></Card>
        <Card><SectionTitle icon={Users} title="Workload by lawyer" subtitle="Hours logged" /><Bars rows={Object.entries(cases.reduce<Record<string, number>>((a, c) => ({ ...a, [c.lead]: (a[c.lead] ?? 0) + c.hours }), {})).sort((a, b) => b[1] - a[1])} /></Card>
        <Card><SectionTitle icon={Gavel} title="Outcomes" subtitle="Closed cases" /><Bars rows={count(closed.map((c) => c.outcome ?? "Other"))} />
          {closed.length > 0 && <><h3 className="mt-6 text-xs font-medium text-slate-500">Recently closed</h3>
            <ul className="mt-2 divide-y divide-line text-sm">{closed.slice(0, 6).map((c) => <li key={c.id} className="flex items-center justify-between gap-3 py-2.5"><Link href={`/cases/${c.id}`} className="min-w-0 truncate hover:underline">{c.title}</Link><span className="shrink-0 text-xs text-slate-500">{c.outcome ?? "Other"}</span></li>)}</ul></>}
        </Card>
        <Card className="lg:col-span-2"><SectionTitle icon={DollarSign} title="Revenue by case" subtitle="Top 10 by amount billed" /><Bars fill="bg-[#40ce82]" fmt={(v) => "$" + Math.round(v).toLocaleString("en-US")} rows={cases.filter((c) => c.billed > 0).sort((a, b) => b.billed - a.billed).slice(0, 10).map((c) => [c.title, c.billed])} /></Card>
      </div>
    </>
  );
}

// Data is read at request time; the page streams in behind its own boundary so client navigations show a skeleton instantly.
export default function Page(props: { searchParams: Promise<{ range?: string }> }) {
  return <Suspense fallback={<StatsSkeleton />}><StatsPage {...props} /></Suspense>;
}
