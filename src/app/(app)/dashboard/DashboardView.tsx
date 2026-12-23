import Link from "next/link";
import { requireUser, caseScope } from "@/lib/auth";
import { listCases, listInvoices } from "@/lib/queries";
import { money, fmtDate, today, daysFromToday } from "@/lib/format";
import { CalendarDays, ListChecks, Receipt, Mic, Gavel, Circle, ArrowUpRight, Briefcase, FileText, MessageSquareText, TrendingUp, TrendingDown, Activity } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card, PageHeader, Badge, ButtonLink, SectionTitle, EmptyState, btn, stageTone, Sparkline, AreaChart, Donut } from "@/components/ui";
import SampleNote from "@/components/SampleNote";
import { db } from "@/lib/db";
import { hasSampleData } from "@/lib/sample-seed";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};

/** The last `n` calendar months as "YYYY-MM" keys and short labels, oldest first. */
function lastMonths(n: number) {
  const now = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1);
    return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: d.toLocaleString("en-US", { month: "short" }) };
  });
}
const perMonth = (keys: string[], dates: (string | undefined)[], weights?: number[]) =>
  keys.map((k) => dates.reduce((n, d, i) => n + (d?.startsWith(k) ? (weights ? weights[i] : 1) : 0), 0));

/** Last three months against the three before, as a whole percent (undefined when there is nothing to compare). */
const trend = (v: number[]) => {
  const sum = (a: number[]) => a.reduce((s, n) => s + n, 0);
  const [a, b] = [sum(v.slice(-6, -3)), sum(v.slice(-3))];
  return a ? Math.round(((b - a) / a) * 100) : undefined;
};
const fmtTrend = (t: number) => (Math.abs(t) >= 100 ? `${(1 + t / 100).toFixed(1)}×` : `${Math.abs(t)}%`);

/** Soft tint + stronger icon colour, so each card and activity type reads apart at a glance. */
const TINT = {
  green: "bg-[var(--tint-green-bg)] text-[var(--tint-green-fg)]", blue: "bg-[var(--tint-blue-bg)] text-[var(--tint-blue-fg)]",
  warm: "bg-[var(--tint-warm-bg)] text-[var(--tint-warm-fg)]", mint: "bg-[var(--tint-mint-bg)] text-[var(--tint-mint-fg)]", ink: "bg-muted text-ink",
};
type Tint = keyof typeof TINT;

function StatCard({ icon: Icon, label, value, hint, hintWarn, spark, tint }: { icon: LucideIcon; label: string; value: React.ReactNode; hint: string; hintWarn?: boolean; spark: number[]; tint: Tint }) {
  const t = trend(spark);
  return (
    <div className="flex min-w-0 flex-col justify-between gap-5 rounded-2xl bg-surface p-5">
      <div className="flex items-center gap-2.5">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${TINT[tint]}`}><Icon size={17} strokeWidth={1.75} aria-hidden /></span>
        <p className="text-sm text-slate-600">{label}</p>
      </div>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[34px] font-semibold leading-none tracking-tight tabular-nums">{value}</p>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 text-xs">
            {t !== undefined && (
              <span className="inline-flex items-center gap-0.5 font-medium text-accent-500">
                {t >= 0 ? <TrendingUp size={13} aria-hidden /> : <TrendingDown size={13} aria-hidden />}{fmtTrend(t)}
                <span className="sr-only"> {t >= 0 ? "up" : "down"} over the last three months</span>
              </span>
            )}
            <span className={hintWarn ? "font-medium text-rose-600" : "text-slate-500"}>{hint}</span>
          </p>
        </div>
        <Sparkline values={spark} className="h-10 w-24 shrink-0" />
      </div>
    </div>
  );
}

export default async function DashboardView() {
  const user = await requireUser();
  const [cases, invoices, sample] = await Promise.all([listCases(caseScope(user)), listInvoices(caseScope(user)), hasSampleData(db, user.firm.id)]);
  const active = cases.filter((c) => c.status === "Active");
  const in30 = daysFromToday(30);
  const upcoming = active.filter((c) => c.nextDate).sort((a, b) => a.nextDate!.localeCompare(b.nextDate!));
  const tasks = active.flatMap((c) => c.tasks.filter((t) => !t.done).map((t) => ({ ...t, caseTitle: c.title, caseId: c.id })))
    .sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"));
  const unpaid = invoices.filter((i) => i.status === "Due" || i.status === "Overdue");
  const recentMeetings = active.flatMap((c) => c.meetings.filter((m) => m.state === "APPROVED").map((m) => ({ ...m, caseTitle: c.title, caseId: c.id })))
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const overdue = tasks.filter((t) => t.due && t.due < today()).length;
  const outstanding = unpaid.reduce((s, i) => s + i.amount, 0);

  // Six-month series for the stat sparklines and the activity chart.
  const months = lastMonths(6);
  const keys = months.map((m) => m.key);
  const hearings = cases.flatMap((c) => c.hearings);
  const meetings = cases.flatMap((c) => c.meetings);
  const docs = cases.flatMap((c) => c.docs);
  const allTasks = cases.flatMap((c) => c.tasks);
  const opened = perMonth(keys, cases.map((c) => c.opened));
  const hearingsByMonth = perMonth(keys, hearings.map((h) => h.date));
  const tasksByMonth = perMonth(keys, allTasks.map((t) => t.due));
  const billedByMonth = perMonth(keys, invoices.map((i) => i.due), invoices.map((i) => i.amount));
  const docsByMonth = perMonth(keys, docs.map((d) => d.uploaded));
  const courtAndClient = perMonth(keys, [...hearings.map((h) => h.date), ...meetings.map((m) => m.date)]);

  // Practice-area mix: the three largest areas, everything else grouped.
  const areaCounts = Object.entries(cases.reduce<Record<string, number>>((a, c) => ({ ...a, [c.area]: (a[c.area] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
  const palette = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"];
  const slices = [...areaCounts.slice(0, 3), ...(areaCounts.length > 3 ? [["Other areas", areaCounts.slice(3).reduce((s, [, n]) => s + n, 0)] as [string, number]] : [])]
    .map(([label, value], i) => ({ label, value, color: palette[i] }));

  // Recent activity across the firm: documents, hearings, meetings and client updates.
  type Item = { date: string; icon: LucideIcon; tint: Tint; title: string; meta: string; href: string };
  const activity: Item[] = cases.flatMap((c) => [
    ...c.docs.map((d) => ({ date: d.uploaded, icon: FileText, tint: "warm" as Tint, title: `Document added: ${d.name}`, meta: c.title, href: `/cases/${c.id}` })),
    ...c.hearings.filter((h) => h.date <= today()).map((h) => ({ date: h.date, icon: Gavel, tint: "ink" as Tint, title: h.title, meta: `Hearing · ${c.title}`, href: `/cases/${c.id}` })),
    ...c.meetings.map((m) => ({ date: m.date, icon: Mic, tint: "blue" as Tint, title: m.title, meta: `Meeting · ${c.title}`, href: `/cases/${c.id}` })),
    ...c.updates.filter((u) => u.shared).map((u) => ({ date: u.date, icon: MessageSquareText, tint: "green" as Tint, title: "Update shared with client", meta: c.title, href: `/cases/${c.id}` })),
  ]).filter((a) => a.date <= today()).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

  const first = user.name.split(" ")[0];
  return (
    <>
      <PageHeader title={`${greeting()}, ${first}`} />
      {sample && <SampleNote />}

      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="font-title text-[40px] leading-[1.1]">{greeting()}, {first}</p>
          <p className="mt-2 text-[15px] text-slate-600">
            {upcoming.filter((c) => c.nextDate! <= in30).length} court dates in the next 30 days, {tasks.length} open tasks and {money(outstanding)} outstanding at {user.firm.name}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/hearings/new" variant="secondary"><Gavel size={16} aria-hidden />Hearing update</ButtonLink>
          <ButtonLink href="/recorder"><Mic size={16} aria-hidden />Record meeting</ButtonLink>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Briefcase} label="Active cases" value={active.length} hint={`${cases.length - active.length} closed or on hold`} spark={opened} tint="green" />
        <StatCard icon={CalendarDays} label="Hearings · 30 days" value={upcoming.filter((c) => c.nextDate! <= in30).length} hint={upcoming[0] ? `Next ${fmtDate(upcoming[0].nextDate)}` : "None scheduled"} spark={hearingsByMonth} tint="blue" />
        <StatCard icon={ListChecks} label="Open tasks" value={tasks.length} hint={overdue ? `${overdue} overdue` : "None overdue"} hintWarn={overdue > 0} spark={tasksByMonth} tint="warm" />
        <StatCard icon={Receipt} label="Outstanding fees" value={money(outstanding)} hint={`${unpaid.length} unpaid invoice${unpaid.length === 1 ? "" : "s"}`} spark={billedByMonth} tint="mint" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <SectionTitle icon={Activity} title="Case activity" subtitle="Last six months across every matter" className="mb-4"
            action={<span className="rounded-full bg-field px-3 py-1.5 text-xs text-slate-700">{months[0].label} – {months[5].label}</span>} />
          <AreaChart id="activity" labels={months.map((m) => m.label)} series={[
            { name: "Documents filed and received", color: "var(--chart-2)", values: docsByMonth },
            { name: "Hearings and client meetings", color: "var(--chart-4)", values: courtAndClient },
          ]} />
        </Card>

        <Card>
          <SectionTitle icon={Briefcase} title="Cases by practice area" subtitle={`${areaCounts.length} areas`} className="mb-4" />
          {cases.length ? <Donut slices={slices} total={cases.length} caption="Total cases" /> : <EmptyState compact icon={Briefcase} title="No cases yet" />}
        </Card>

        <Card className="lg:col-span-2">
          <SectionTitle icon={CalendarDays} title="Upcoming court dates" subtitle={`${upcoming.length} scheduled across active matters`}
            action={<Link href="/cases" className={btn.small}>All cases<ArrowUpRight size={14} aria-hidden /></Link>} />
          {upcoming.length === 0 && <EmptyState compact icon={CalendarDays} title="No upcoming court dates" hint="Dates appear here when you log a hearing." />}
          <ul className="divide-y divide-line">
            {upcoming.slice(0, 6).map((c) => {
              const d = new Date(c.nextDate! + "T00:00:00");
              return (
                <li key={c.id} className="flex items-center gap-4 py-3.5">
                  <div className="grid w-12 shrink-0 place-items-center rounded-xl bg-canvas py-1.5 text-center leading-tight">
                    <span className="text-[10px] font-medium uppercase text-slate-500">{d.toLocaleString("en-US", { month: "short" })}</span>
                    <span className="text-lg font-semibold tabular-nums">{d.getDate()}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link href={`/cases/${c.id}`} className="font-medium hover:underline">{c.title}</Link>
                    <p className="truncate text-sm text-slate-500">{c.nextEvent} · {c.court}</p>
                  </div>
                  <Badge tone={stageTone(c.stage)} dot>{c.stage}</Badge>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card>
          <SectionTitle icon={Activity} title="Recent activity" subtitle="Latest work across the firm" />
          {activity.length === 0 && <EmptyState compact icon={Activity} title="Nothing yet" hint="Documents, hearings and meetings show up here." />}
          <ul className="space-y-4">
            {activity.map((a, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${TINT[a.tint]}`}><a.icon size={16} strokeWidth={1.75} aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <Link href={a.href} className="block truncate text-sm font-semibold hover:underline">{a.title}</Link>
                  <p className="truncate text-xs text-slate-500">{a.meta}</p>
                </div>
                <span className="shrink-0 text-xs text-slate-500">{fmtDate(a.date).replace(/, \d{4}$/, "")}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <SectionTitle icon={ListChecks} title="Tasks due" subtitle={overdue ? `${overdue} overdue` : "Nothing overdue"} />
          {tasks.length === 0 && <EmptyState compact icon={ListChecks} title="Nothing due" hint="You're all caught up." />}
          <ul className="space-y-1">
            {tasks.slice(0, 7).map((t) => {
              const late = t.due && t.due < today();
              return (
                <li key={t.id} className="flex gap-3 rounded-lg px-2 py-2 text-sm hover:bg-canvas">
                  <Circle size={16} aria-hidden className={`mt-0.5 shrink-0 ${late ? "text-rose-500" : "text-slate-400"}`} />
                  <div className="min-w-0">
                    <p className="font-medium leading-snug">{t.text}</p>
                    <p className="mt-0.5 text-xs text-slate-500"><span className={late ? "font-medium text-rose-600" : ""}>{fmtDate(t.due)}</span> · <Link href={`/cases/${t.caseId}`} className="hover:underline">{t.caseTitle}</Link></p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card>
          <SectionTitle icon={Mic} title="Meeting summaries" subtitle="Approved summaries from client meetings"
            action={<Link href="/recorder" className={btn.small}>Record<ArrowUpRight size={14} aria-hidden /></Link>} />
          {recentMeetings.length === 0 && <EmptyState compact icon={Mic} title="No approved summaries yet" hint="Record a client meeting and approve its summary." action={<ButtonLink href="/recorder">Record a meeting</ButtonLink>} />}
          <div className="space-y-3">
            {recentMeetings.map((m) => (
              <div key={m.id} className="rounded-xl bg-canvas p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium leading-snug">{m.title}</p>
                  {m.consent && <Badge tone="green">Consent</Badge>}
                </div>
                <Link href={`/cases/${m.caseId}`} className="mt-0.5 block text-xs text-slate-500 hover:underline">{m.caseTitle} · {fmtDate(m.date)}</Link>
                <p className="mt-2 line-clamp-2 text-sm text-slate-600">{m.summary}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <SectionTitle icon={Receipt} title="Unpaid invoices" subtitle={`${money(outstanding)} outstanding`}
            action={<Link href="/billing" className={btn.small}>Billing<ArrowUpRight size={14} aria-hidden /></Link>} />
          {unpaid.length === 0 && <EmptyState compact icon={Receipt} title="All paid up" />}
          <ul className="divide-y divide-line">
            {unpaid.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0"><span className="block truncate font-medium">{i.client}</span><span className="text-xs text-slate-500">{i.number} · due {fmtDate(i.due)}</span></span>
                <span className="shrink-0 text-right"><span className="block font-medium tabular-nums">{money(i.amount)}</span><Badge tone={i.status === "Overdue" ? "red" : "amber"} dot>{i.status}</Badge></span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}

