import Link from "next/link";
import { requireUser, caseScope } from "@/lib/auth";
import { listCases, listInvoices, listTeam } from "@/lib/queries";
import { money, fmtDate, today, daysFromToday, daysSince, stagesFor } from "@/lib/format";
import { db } from "@/lib/db";
import { hasSampleData } from "@/lib/sample-seed";
import SampleNote from "@/components/SampleNote";
import PhoneMore from "@/components/PhoneMore";
import { usesTempDemoDb } from "@/lib/demo-session";
import { PageHeader } from "@/components/ui";
import { LocalTime, NowMarker } from "@/components/LocalTime";
import {
  Sparkles, ArrowRight, ArrowUpRight, Receipt, CalendarDays, ListChecks, Briefcase, Users, Mic, Check, Gavel, FileBarChart, Clock,
} from "lucide-react";

// The main dashboard: assistant brief, attention card, case-health gauge, fees chart, schedule, priorities, calendar, active cases.

const RANGES = { today: { label: "Today", days: 1 }, week: { label: "Weekly", days: 7 }, month: { label: "Monthly", days: 30 } } as const;
type Range = keyof typeof RANGES;

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};
const card = "rounded-3xl bg-white p-6";
const pillBlack = "inline-flex h-9 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-medium text-primary-ink transition hover:bg-primary-hover";
const pillGrey = "inline-flex h-9 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border border-[#0c2426]/20 bg-white px-4 text-sm font-medium text-primary-ink transition hover:border-[#0c2426]/40 hover:bg-[#f3f5f5]";
const pillOutline = "inline-flex h-9 whitespace-nowrap items-center gap-1.5 rounded-full border border-[#0c2426]/20 bg-white px-4 text-sm font-medium text-primary-ink transition hover:border-[#0c2426]/40 hover:bg-[#f3f5f5]";
const meta = "text-[#5f6268]";
/** One 7-column template for the weekday row and the day cells, so they always line up. */
const calGrid = "grid grid-cols-7 gap-1.5";

function StatusPill({ tone, children }: { tone: "green" | "blue" | "orange" | "pink" | "red"; children: React.ReactNode }) {
  const dot = { green: "bg-[#40ce82]", blue: "bg-[#4f7cf0]", orange: "bg-[#f2911d]", pink: "bg-[#e0559a]", red: "bg-[#e0483e]" }[tone];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#e7e7ea] bg-white px-2.5 py-0.5 text-xs font-medium text-[#3a3d42]">
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${dot}`} />{children}
    </span>
  );
}

/** Semicircle made of fine radial ticks, coloured by share (left to right). */
function TickGauge({ parts }: { parts: { value: number; color: string }[] }) {
  const total = parts.reduce((x, p) => x + p.value, 0) || 1;
  const colorAt = (f: number) => { let acc = 0; for (const p of parts) { acc += p.value / total; if (f <= acc + 1e-9) return p.color; } return "#dcdde1"; };
  const n = 48, cx = 110, cy = 104, r1 = 86, r2 = 102;
  return (
    <svg viewBox="0 0 220 112" className="mx-auto h-auto w-full max-w-[260px]" aria-hidden>
      {Array.from({ length: n + 1 }, (_, i) => {
        const a = Math.PI - (i / n) * Math.PI;
        const long = i % 6 === 0;
        return <line key={i} x1={cx + Math.cos(a) * (long ? r1 - 6 : r1)} y1={cy - Math.sin(a) * (long ? r1 - 6 : r1)} x2={cx + Math.cos(a) * r2} y2={cy - Math.sin(a) * r2}
          stroke={colorAt(i / n)} strokeWidth={long ? 3 : 2.2} strokeLinecap="round" />;
      })}
    </svg>
  );
}

function CardHead({ title, sub, href }: { title: string; sub: string; href: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div><h2>{title}</h2><p className={`text-sm ${meta}`}>{sub}</p></div>
      <Link href={href} aria-label={`Open ${title}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#e7e7ea] transition hover:bg-[#f6f6f7]"><ArrowUpRight size={15} aria-hidden /></Link>
    </div>
  );
}

export async function Atlas({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const { range: r } = await searchParams;
  const range: Range = r === "today" || r === "month" ? r : "week";
  const user = await requireUser();
  const [cases, invoices, team, sample] = await Promise.all([listCases(caseScope(user)), listInvoices(caseScope(user)), listTeam(user.firm.id), hasSampleData(db, user.firm.id)]);
  const now = new Date();
  const t0 = today();
  const until = daysFromToday(RANGES[range].days);
  const first = user.name.split(" ")[0];
  const active = cases.filter((c) => c.status === "Active");

  const openTasks = active.flatMap((c) => c.tasks.filter((t) => !t.done).map((t) => ({ ...t, caseTitle: c.title, caseId: c.id })))
    .sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"));
  const doneTasks = active.flatMap((c) => c.tasks.filter((t) => t.done).map((t) => ({ ...t, caseTitle: c.title, caseId: c.id })));
  const overdueTasks = openTasks.filter((t) => t.due && t.due < t0);
  const overdueInv = invoices.filter((i) => i.status === "Overdue").sort((a, b) => (a.due ?? "").localeCompare(b.due ?? ""));
  const unpaid = invoices.filter((i) => i.status === "Due" || i.status === "Overdue");
  // Upcoming court dates come from each case's next scheduled event.
  const upcoming = active.filter((c) => c.nextDate && c.nextDate >= t0)
    .map((c) => ({ date: c.nextDate!, title: c.nextEvent ?? "Court date", caseTitle: c.title, caseId: c.id, court: c.court }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const dates = upcoming.filter((d) => d.date <= until);

  // Brief sentence, from real numbers.
  const when = { today: "today", week: "this week", month: "this month" }[range];
  const n = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
  const dayName = (d: string) => (d === t0 ? "today" : d === daysFromToday(1) ? "tomorrow" : `on ${d <= daysFromToday(6) ? new Date(d + "T00:00:00").toLocaleDateString("en-US", { weekday: "long" }) : fmtDate(d)}`);
  const courtLine = !dates.length ? `You have no court dates ${when}${upcoming[0] ? `; the next is ${upcoming[0].caseTitle} ${dayName(upcoming[0].date)}` : ""}.`
    : dates.length === 1 ? `You have 1 court date ${when}: ${dates[0].caseTitle} ${dayName(dates[0].date)}.`
    : `You have ${dates.length} court dates ${when}, starting with ${dates[0].caseTitle} ${dayName(dates[0].date)}.`;
  const late = [
    overdueTasks.length ? `${n(overdueTasks.length, "task")} ${overdueTasks.length === 1 ? "is" : "are"} overdue` : "",
    overdueInv.length ? `${n(overdueInv.length, "invoice")} (${money(overdueInv.reduce((s, i) => s + i.amount, 0))}) ${overdueInv.length === 1 ? "is" : "are"} past due` : "",
  ].filter(Boolean).join(" and ");
  const brief = `${courtLine} ${late ? `${late}.` : "No tasks are overdue and every invoice is on time."}`;

  // Case health and fees cards.
  const isOverdue = (c: (typeof active)[number]) => c.tasks.some((t) => !t.done && t.due && t.due < t0);
  const isAttention = (c: (typeof active)[number]) => !isOverdue(c) && (!c.nextDate || c.tasks.some((t) => !t.done && t.due && t.due <= daysFromToday(3)));
  const overdueCases = active.filter(isOverdue);
  const attentionCases = active.filter(isAttention);
  const onTrack = active.filter((c) => !isOverdue(c) && !isAttention(c));
  const health = active.length ? Math.round((onTrack.length / active.length) * 100) : 100;
  const billed = cases.reduce((s, c) => s + c.billed, 0), paid = cases.reduce((s, c) => s + c.paid, 0);
  const collected = billed ? Math.round((paid / billed) * 100) : 100;
  const dueAmt = invoices.filter((i) => i.status === "Due").reduce((s2, i) => s2 + i.amount, 0);
  const overdueAmt = overdueInv.reduce((s2, i) => s2 + i.amount, 0);
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1); return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: d.toLocaleString("en-US", { month: "short" }) }; });
  const byMonth = months.map((mo) => {
    const inv = invoices.filter((i) => i.status !== "Void" && i.due?.startsWith(mo.key));
    return { ...mo, billed: inv.reduce((s2, i) => s2 + i.amount, 0), paid: inv.filter((i) => i.status === "Paid").reduce((s2, i) => s2 + i.amount, 0) };
  });
  const maxBilled = Math.max(1, ...byMonth.map((x) => x.billed));

  // Schedule: the next seven days as a timeline.
  const days = Array.from({ length: 7 }, (_, i) => daysFromToday(i));
  const week = [
    ...upcoming.filter((u) => u.date <= days[6]).map((u) => ({ date: u.date, title: u.title, caseId: u.caseId, kind: "hearing" as const })),
    ...active.flatMap((c) => c.meetings.filter((m) => m.date >= days[0] && m.date <= days[6]).map((m) => ({ date: m.date, title: m.title, caseId: c.id, kind: "meeting" as const }))),
  ].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
  const nowPct = ((now.getHours() + now.getMinutes() / 60) / 24 / 7) * 100;
  const next = upcoming[0];
  const tint = ["bg-[#eeeafb] before:bg-[#8a72e0]", "bg-[#e6f7ec] before:bg-[#40ce82]", "bg-[#fdefe3] before:bg-[#f2911d]"];

  // Priorities: one recently finished task, then the most urgent open ones.
  const priorities = [
    ...doneTasks.slice(0, 1).map((t) => ({ ...t, state: "done" as const })),
    ...openTasks.slice(0, 4).map((t) => ({ ...t, state: t.due && t.due < t0 ? ("overdue" as const) : t.due && t.due <= daysFromToday(3) ? ("soon" as const) : ("upcoming" as const) })),
  ];

  // Active cases with stage progress.
  const caseRows = active.filter((c) => c.nextDate).sort((a, b) => a.nextDate!.localeCompare(b.nextDate!)).slice(0, 4).map((c) => {
    const stages = stagesFor(c.area);
    const pct = Math.round((Math.max(stages.indexOf(c.stage as (typeof stages)[number]), 0) / (stages.length - 1)) * 100);
    return { ...c, pct };
  });

  // Mini calendar: this month, court dates marked.
  const y = now.getFullYear(), m = now.getMonth();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const monthKey = `${y}-${String(m + 1).padStart(2, "0")}`;
  const courtDays = new Set([...active.flatMap((c) => c.hearings.map((h) => h.date)), ...upcoming.map((u) => u.date)].filter((d) => d.startsWith(monthKey)).map((d) => Number(d.slice(8))));

  const attention = overdueInv[0];
  const daysLate = attention?.due ? daysSince(attention.due) : 0;

  return (
    <div className="text-[#111214]">
      <PageHeader title="Dashboard" />
      {sample && !usesTempDemoDb() && <SampleNote />}

      {/* Header row */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className={`text-sm ${meta}`}><LocalTime kind="dateline" initial={now.toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" })} /></p>
          <p className="font-title mt-1 text-balance text-[36px] leading-[1.05] sm:text-[44px]"><LocalTime kind="greeting" initial={greeting()} />, {first}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <form action="/search" role="search" aria-label="Find anything" className="relative w-72 max-w-full">
            <Sparkles size={16} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#111214]" />
            <label htmlFor="dash-ask" className="sr-only">Find a case, client, document or transcript</label>
            <input id="dash-ask" name="q" type="search" placeholder="Find a case, client, transcript…" className="h-11 w-full rounded-full border border-[#e7e7ea] bg-white pl-11 pr-4 text-sm placeholder:text-[#5f6268] transition hover:border-[#d6d6da] focus:border-[#0c2426]" />
          </form>
          <nav aria-label="Range" className="flex h-11 items-center rounded-full border border-[#e7e7ea] bg-white p-1">
            {(Object.keys(RANGES) as Range[]).map((k) => (
              <Link key={k} href={`?range=${k}`} aria-current={k === range ? "page" : undefined}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${k === range ? "bg-brand-600 text-white" : "text-[#5f6268] hover:text-[#111214]"}`}>{RANGES[k].label}</Link>
            ))}
          </nav>
        </div>
      </div>

      <PhoneMore className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-12">
        {/* Brief */}
        <section className={`${card} flex flex-col justify-between gap-8 xl:col-span-8`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span aria-hidden className="grid h-11 w-11 place-items-center rounded-full bg-[radial-gradient(circle_at_30%_30%,#ffd2a8,#f26b1d)] text-white"><Sparkles size={18} /></span>
              <div><p className="font-semibold">Lawgic assistant</p><p className={`text-xs ${meta}`}>{RANGES[range].label} brief · <LocalTime kind="time" initial={now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} /></p></div>
            </div>
            {user.firm.previewFeatures && <Link href="/research" className={pillOutline}><Sparkles size={14} aria-hidden />Talk to assistant</Link>}
          </div>
          <p className="max-w-4xl text-balance text-[20px] sm:text-[26px] leading-snug tracking-tight">{brief}</p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <Link href="?range=week" className={pillOutline}><CalendarDays size={14} aria-hidden />What&apos;s due this week?</Link>
              <Link href="/recorder" className={pillOutline}><Mic size={14} aria-hidden />Summarise a meeting</Link>
              <Link href="/stats" className={pillOutline}><FileBarChart size={14} aria-hidden />Weekly report</Link>
            </div>
            <Link href="/cases" className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline">All cases<ArrowRight size={15} aria-hidden /></Link>
          </div>
        </section>

        {/* Needs attention */}
        <section className={`${card} flex flex-col xl:col-span-4`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2">Needs your attention <span className="rounded-full bg-[#eeeafb] px-2 py-0.5 font-sans text-xs font-semibold text-[#5b44c2]">{overdueInv.length + overdueTasks.length}</span></h2>
            <Link href="/billing" className={`text-sm ${meta} hover:text-[#111214] hover:underline`}>View all</Link>
          </div>
          {attention ? (
            <div className="rounded-2xl bg-[#f6f6f7] p-4">
              <div className="flex items-center gap-3">
                <span aria-hidden className="grid h-10 w-10 place-items-center rounded-xl bg-[#fdefc4] text-[#7a5a00]"><Receipt size={18} /></span>
                <div className="min-w-0"><p className="truncate font-semibold">Overdue invoice · {attention.client}</p><p className={`truncate text-xs ${meta}`}>{money(attention.amount)} · {attention.number} · due {fmtDate(attention.due)}</p></div>
              </div>
              <p className="mt-3 flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs text-[#3a3d42]"><Clock size={13} aria-hidden />{daysLate} day{daysLate === 1 ? "" : "s"} past due · {attention.caseTitle}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Link href="/billing" className={`${pillBlack} justify-center`}>Open billing</Link>
                <Link href={`/cases/${attention.caseId}`} className={`${pillOutline} justify-center`}>View case</Link>
              </div>
            </div>
          ) : <p className={`text-sm ${meta}`}>Nothing needs you right now.</p>}
          <Link href="/cases" className={`mt-auto flex items-center justify-between pt-4 text-xs ${meta} hover:text-[#111214]`}>
            <span>{overdueInv.length > 1 ? `+${overdueInv.length - 1} more invoice${overdueInv.length > 2 ? "s" : ""} · ` : ""}{overdueTasks.length} overdue task{overdueTasks.length === 1 ? "" : "s"}</span><ArrowRight size={14} aria-hidden />
          </Link>
        </section>

        {/* Case health */}
        <section className={`phone-extra ${card} flex flex-col xl:col-span-3`}>
          <CardHead title="Case health" sub={`${active.length} active cases`} href="/cases" />
          <div className="relative mt-4" role="img" aria-label={`${onTrack.length} on track, ${attentionCases.length} need attention, ${overdueCases.length} with overdue tasks`}>
            <TickGauge parts={[{ value: onTrack.length, color: "#40ce82" }, { value: attentionCases.length, color: "#111214" }, { value: overdueCases.length, color: "#f26b1d" }]} />
            <div className="absolute inset-x-0 bottom-0 text-center">
              <p className="text-[32px] font-semibold leading-none tracking-tight tabular-nums">{health}%</p>
              <p className={`mt-1 text-xs ${meta}`}>on track</p>
            </div>
          </div>
          <ul className="mt-4 space-y-1.5 text-xs">
            {[["On track", onTrack.length, "bg-[#40ce82]"], ["Needs attention", attentionCases.length, "bg-brand-600"], ["Overdue tasks", overdueCases.length, "bg-[#f26b1d]"]].map(([label, n, dot]) => (
              <li key={label as string} className="flex items-center justify-between"><span className="flex items-center gap-2"><span aria-hidden className={`h-2 w-2 rounded-full ${dot}`} />{label}</span>
                <span className={`tabular-nums ${meta}`}>{n} · {active.length ? Math.round(((n as number) / active.length) * 100) : 0}%</span></li>
            ))}
          </ul>
          <Link href="/cases" className="mt-auto flex items-center justify-between border-t border-[#efeff1] pt-3 text-xs font-medium hover:underline">
            {overdueCases.length + attentionCases.length} cases need you<ArrowRight size={13} aria-hidden />
          </Link>
        </section>

        {/* Fees collected */}
        <section className={`phone-extra ${card} flex flex-col xl:col-span-3`}>
          <CardHead title="Fees collected" sub="Last 6 months" href="/billing" />
          <p className="mt-4 text-[28px] font-semibold leading-none tracking-tight tabular-nums">{money(paid)}</p>
          <p className={`mt-1.5 text-xs ${meta}`}>collected · <span className="font-medium text-[#111214]">{money(unpaid.reduce((x, i) => x + i.amount, 0))}</span> open · <span className="font-medium text-[#111214]">{collected}%</span> rate</p>
          <div className="mt-4 flex items-end gap-2" role="img" aria-label={byMonth.map((x) => `${x.label}: ${money(x.paid)} collected of ${money(x.billed)}`).join(", ")}>
            {byMonth.map((x, i) => (
              <div key={x.key} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="relative flex h-[72px] w-full items-end">
                  <div className="relative w-full overflow-hidden rounded-md bg-[repeating-linear-gradient(-45deg,#ececef_0_4px,#f6f6f8_4px_8px)]" style={{ height: `${Math.max(6, (x.billed / maxBilled) * 100)}%` }}>
                    <div className={`absolute inset-x-0 bottom-0 rounded-md ${i === byMonth.length - 1 ? "bg-[#40ce82]" : "bg-brand-600"}`} style={{ height: `${x.billed ? (x.paid / x.billed) * 100 : 0}%` }} />
                  </div>
                </div>
                <span className={`text-[10px] ${meta}`}>{x.label}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-[#ececef]" aria-hidden>
            <span className="bg-brand-600" style={{ width: `${billed ? (paid / billed) * 100 : 0}%` }} />
            <span className="bg-[#f5de7a]" style={{ width: `${billed ? (dueAmt / billed) * 100 : 0}%` }} />
            <span className="bg-[#e0483e]" style={{ width: `${billed ? (overdueAmt / billed) * 100 : 0}%` }} />
          </div>
          <div className={`mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] ${meta}`}>
            <span><span aria-hidden className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-brand-600 align-middle" />Paid {money(paid)}</span>
            <span><span aria-hidden className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-[#e2c43f] align-middle" />Due {money(dueAmt)}</span>
            <span><span aria-hidden className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-[#e0483e] align-middle" />Overdue {money(overdueAmt)}</span>
          </div>
        </section>

        {/* Schedule */}
        <section className={`phone-extra ${card} flex flex-col xl:col-span-6`}>
          <div className="flex items-start justify-between gap-3">
            <div><h2>Schedule</h2><p className={`text-sm ${meta}`}>Next 7 days · {week.filter((w) => w.kind === "hearing").length} court dates · {week.filter((w) => w.kind === "meeting").length} meetings</p></div>
            <Link href="/hearings" className={pillOutline}>Open calendar</Link>
          </div>
          <div className="relative mt-5 h-[150px] overflow-hidden">
            <div aria-hidden className="absolute bottom-6 left-0 right-0 border-t border-dashed border-[#d6d6da]" />
            <NowMarker initialPct={nowPct} initialLabel={now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} />
            {week.map((w, i) => {
              const idx = days.indexOf(w.date);
              return (
                <Link key={i} href={`/cases/${w.caseId}`} title={w.title}
                  className={`absolute flex h-8 max-w-[30%] items-center overflow-hidden rounded-lg pl-3 pr-2 text-xs font-medium text-[#111214] before:absolute before:inset-y-1.5 before:left-1 before:w-[3px] before:rounded-full hover:brightness-95 ${tint[i % 3]}`}
                  style={{ left: `min(${(idx / 7) * 100 + 1}%, 70%)`, top: `${28 + (i % 3) * 36}px` }}>
                  <span className="truncate">{w.title}</span>
                </Link>
              );
            })}
            <div className="absolute bottom-0 left-0 right-0 flex text-[11px] text-[#5f6268]">
              {days.map((d, i) => <span key={d} className="flex-1">{i === 0 ? "Today" : new Date(d + "T00:00:00").toLocaleDateString("en-US", { weekday: "short", day: "numeric" })}</span>)}
            </div>
          </div>
          {next && (
            <Link href={`/cases/${next.caseId}`} className="mt-4 flex items-center gap-3 rounded-2xl bg-[#f6f6f7] p-3 transition hover:bg-[#efeff1]">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-600 text-center text-white leading-tight">
                <span><span className="block text-[9px] uppercase">{new Date(next.date + "T00:00:00").toLocaleDateString("en-US", { month: "short" })}</span><span className="text-sm font-semibold">{Number(next.date.slice(8))}</span></span>
              </span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">Next: {next.title}</span><span className={`block truncate text-xs ${meta}`}>{next.caseTitle} · {next.court}</span></span>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white"><ArrowRight size={15} aria-hidden /></span>
            </Link>
          )}
        </section>

        {/* Priorities */}
        <section className={`${card} xl:col-span-7`}>
          <div className="mb-2 flex items-start justify-between gap-3">
            <div><h2>Today&apos;s priorities</h2><p className={`text-sm ${meta}`}>{doneTasks.length} done · {openTasks.length} open across active cases</p></div>
            <Link href="/tasks" className={pillGrey}>See all</Link>
          </div>
          <ul className="divide-y divide-[#efeff1]">
            {priorities.map((t) => {
              const done = t.state === "done";
              return (
                <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 sm:flex-nowrap">
                  <span aria-hidden className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border ${done ? "border-[#111214] bg-brand-600 text-white" : "border-[#c9cad0]"}`}>{done && <Check size={12} strokeWidth={3} />}</span>
                  <div className="min-w-0 flex-1 basis-[calc(100%-2rem)] sm:basis-auto">
                    <p className={`truncate text-sm font-medium ${done ? "text-[#6b6e74] line-through" : ""}`}>{t.text}</p>
                    <p className={`truncate text-xs ${meta}`}>{t.caseTitle} · {done ? "done" : `due ${fmtDate(t.due)}`}</p>
                  </div>
                  <div className="ml-8 flex items-center gap-2 sm:ml-0">{done ? <StatusPill tone="green">Done</StatusPill> : t.state === "overdue" ? <StatusPill tone="red">Overdue</StatusPill> : t.state === "soon" ? <StatusPill tone="orange">Due soon</StatusPill> : <StatusPill tone="blue">Upcoming</StatusPill>}
                  <Link href={`/cases/${t.caseId}`} className={`${pillGrey} h-8 px-3.5 text-xs`} aria-label={`Open ${t.text}`}>Open</Link></div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Calendar */}
        <section className={`phone-extra ${card} flex flex-col xl:col-span-5`}>
          <div className="mb-4 flex items-start justify-between gap-3">
            <div><h2>Calendar</h2><p className={`text-sm ${meta}`}>{now.toLocaleDateString("en-US", { month: "long", year: "numeric" })} · court dates marked</p></div>
            <Link href="/hearings/new" className={pillGrey}>Add date</Link>
          </div>
          <div className={`${calGrid} mb-1.5 text-xs ${meta}`} aria-hidden>
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="pl-2 sm:pl-2.5">{d}</span>)}
          </div>
          <ol className={`${calGrid} flex-1 auto-rows-[minmax(48px,1fr)]`}>
            {Array.from({ length: daysInMonth }, (_, i) => {
              const d = i + 1, isToday = d === now.getDate(), court = courtDays.has(d);
              return (
                <li key={d} aria-current={isToday ? "date" : undefined} style={i === 0 ? { gridColumnStart: lead + 1 } : undefined}
                  className={`relative rounded-lg pl-2 pt-2 text-[13px] leading-none tabular-nums sm:pl-2.5 sm:pt-2.5 ${isToday ? "bg-brand-600 font-semibold text-white" : "bg-[#f4f4f6] text-[#3a3d42]"}`}>
                  {d}
                  {court && <><span className="sr-only">, court date</span><span aria-hidden className={`absolute bottom-2 right-2 h-1.5 w-1.5 rounded-full ${isToday ? "bg-[#d9f56b]" : "bg-[#f26b1d]"}`} /></>}
                </li>
              );
            })}
          </ol>
        </section>

        {/* Active cases */}
        <section className={`phone-extra ${card} xl:col-span-12`}>
          <div className="mb-3 flex items-start justify-between gap-3">
            <div><h2>Active cases</h2><p className={`text-sm ${meta}`}>Stage progress and the next deadline</p></div>
            <Link href="/cases" className={pillGrey}><Briefcase size={14} aria-hidden />All cases</Link>
          </div>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead><tr className={`text-left text-xs ${meta}`}><th className="py-2 font-normal">Case</th><th className="font-normal">Stage</th><th className="font-normal">Progress</th><th className="font-normal">Next date</th><th className="sr-only">Open</th></tr></thead>
              <tbody className="divide-y divide-[#efeff1]">
                {caseRows.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3"><p className="font-medium">{c.title}</p><p className={`text-xs ${meta}`}>{c.client}</p></td>
                    <td><StatusPill tone={c.pct >= 60 ? "orange" : c.pct >= 30 ? "blue" : "green"}>{c.stage}</StatusPill></td>
                    <td><span className="flex items-center gap-3"><span className="h-1.5 w-32 overflow-hidden rounded-full bg-[#ececef]"><span className="block h-full rounded-full bg-brand-600" style={{ width: `${c.pct}%` }} /></span><span className="tabular-nums text-xs">{c.pct}%</span></span></td>
                    <td><span className="inline-flex items-center gap-1.5 text-xs"><CalendarDays size={14} aria-hidden className="text-[#5f6268]" />{fmtDate(c.nextDate)}</span></td>
                    <td className="text-right"><Link href={`/cases/${c.id}`} className="inline-flex items-center gap-1 text-xs font-medium hover:underline">View<ArrowRight size={13} aria-hidden /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Stat strip */}
        <section className="phone-extra grid grid-cols-2 gap-5 md:grid-cols-4 xl:col-span-12">
          {[
            { icon: Briefcase, label: "Total cases", value: cases.length, href: "/cases" },
            { icon: ListChecks, label: "Open tasks", value: openTasks.length, href: "/tasks" },
            { icon: Gavel, label: `Court dates · ${when}`, value: dates.length, href: "/hearings" },
            { icon: Users, label: "Team members", value: team.length, href: "/settings/team" },
          ].map((s) => (
            <Link key={s.label} href={s.href} className={`${card} flex items-center gap-4 !p-5 transition hover:bg-[#f9f9fa]`}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f1f1f3]"><s.icon size={17} aria-hidden /></span>
              <span><span className="block text-[28px] font-semibold leading-none tabular-nums">{s.value}</span><span className={`mt-1 block text-xs ${meta}`}>{s.label}</span></span>
            </Link>
          ))}
        </section>
      </PhoneMore>
    </div>
  );
}

