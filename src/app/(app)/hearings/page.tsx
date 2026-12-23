import { Suspense } from "react";
import Link from "next/link";
import { Gavel, CalendarClock, ChevronRight, SearchX, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { fmtDate, isoDay, today, daysFromToday } from "@/lib/format";
import { Card, PageHeader, SectionTitle, EmptyState, StatTile, ButtonLink, table } from "@/components/ui";
import { PageSkeleton } from "@/components/Skeleton";
import { FilterTabs, SearchBox, qs } from "@/components/ListControls";

type Row = { key: string; date: string; title: string; caseId: string; caseTitle: string; client: string; court: string; judge: string; kind: "upcoming" | "past"; outcome?: string; nextDate?: string; hearingId?: string };

async function HearingsPage({ searchParams }: { searchParams: Promise<{ q?: string; view?: string }> }) {
  const user = await requireUser();
  const { q = "", view = "upcoming" } = await searchParams;
  const t0 = today();
  const [events, hearings] = await Promise.all([
    db.calendarEvent.findMany({ where: { kind: "hearing", case: { firmId: user.firm.id } }, include: { case: { include: { client: true } } }, orderBy: { startAt: "asc" } }),
    db.hearing.findMany({ where: { case: { firmId: user.firm.id } }, include: { case: { include: { client: true } } }, orderBy: { date: "desc" } }),
  ]);
  const rows: Row[] = [
    ...events.filter((e) => isoDay(e.startAt) >= t0).map((e) => ({ key: `e${e.id}`, date: isoDay(e.startAt), title: e.title, caseId: e.caseId, caseTitle: e.case.title, client: e.case.client.name, court: e.case.court ?? "", judge: e.case.judge ?? "", kind: "upcoming" as const })),
    ...hearings.map((h) => ({ key: `h${h.id}`, date: isoDay(h.date), title: h.title, caseId: h.caseId, caseTitle: h.case.title, client: h.case.client.name, court: h.case.court ?? "", judge: h.case.judge ?? "", kind: "past" as const, outcome: h.outcome ?? undefined, nextDate: h.nextDate ? isoDay(h.nextDate) : undefined, hearingId: h.id })),
  ];
  const needle = q.trim().toLowerCase();
  const upcoming = rows.filter((r) => r.kind === "upcoming").sort((a, b) => a.date.localeCompare(b.date));
  const past = rows.filter((r) => r.kind === "past");
  const shown = (view === "past" ? past : view === "all" ? [...upcoming, ...past] : upcoming)
    .filter((r) => !needle || [r.title, r.caseTitle, r.client, r.court, r.judge].some((v) => v.toLowerCase().includes(needle)));
  const week = upcoming.filter((r) => r.date <= daysFromToday(7));
  const href = (v: string) => `/hearings${qs({ view: v !== "upcoming" && v, q })}`;
  const when = (d: string) => (d === t0 ? "Today" : d === daysFromToday(1) ? "Tomorrow" : fmtDate(d));

  return (
    <>
      <PageHeader title="Hearings" subtitle="Upcoming court dates and every hearing logged, across all cases." action={<ButtonLink href="/hearings/new"><Plus size={16} aria-hidden />Log a hearing</ButtonLink>} />
      <div className="mb-6 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile onCanvas label="Next 7 days" value={week.length} hint={week[0] ? `${when(week[0].date)}: ${week[0].caseTitle}` : "Nothing this week"} hintTone={week.length ? "warn" : undefined} />
        <StatTile onCanvas label="Upcoming" value={upcoming.length} hint="Scheduled court dates" />
        <StatTile onCanvas label="Logged" value={past.length} hint="Hearing updates on file" />
        <StatTile onCanvas label="Courts" value={new Set(rows.map((r) => r.court).filter(Boolean)).size} hint="Different courts" />
      </div>
      <Card className="p-0">
        <div className="px-6 py-5">
          <SectionTitle className="mb-0" icon={CalendarClock} title={view === "past" ? "Logged hearings" : view === "all" ? "All hearings" : "Upcoming hearings"} subtitle={`${shown.length} shown`}
            action={<div className="flex flex-wrap items-center gap-2">
              <FilterTabs label="Filter hearings" current={view} hrefFor={href} items={[{ key: "upcoming", label: "Upcoming", count: upcoming.length }, { key: "past", label: "Logged", count: past.length }, { key: "all", label: "All", count: rows.length }]} />
              <SearchBox id="hearing-search" label="Search hearings" q={q} keep={view !== "upcoming" ? { view } : {}} clearHref={href(view)} />
            </div>} />
        </div>
        {shown.length > 0 ? (
          <div className={table.wrap}>
            <table className={`${table.table} min-w-[820px]`}>
              <thead className={table.head}><tr>{["Date", "Hearing", "Case", "Court & judge", view === "upcoming" ? "Status" : "Outcome", ""].map((h, i) => <th key={i} className={table.th}>{h || <span className="sr-only">Open</span>}</th>)}</tr></thead>
              <tbody className={table.body}>
                {shown.map((r) => (
                  <tr key={r.key} className={`${table.row} group`}>
                    <td className={table.td}>
                      <span className={`inline-flex min-w-[88px] flex-col rounded-xl px-3 py-1.5 ${r.kind === "upcoming" && r.date <= daysFromToday(1) ? "bg-[#40ce82]/20" : "bg-muted"}`}>
                        <span className="text-[13px] font-semibold">{when(r.date)}</span><span className="text-[11px] text-slate-500">{r.kind === "upcoming" ? "Scheduled" : "Held"}</span>
                      </span>
                    </td>
                    <td className={table.td}><Link href={`/cases/${r.caseId}?tab=hearings`} className="block max-w-[260px] truncate font-medium after:absolute after:inset-0">{r.title}</Link></td>
                    <td className={table.td}><span className="block max-w-[240px] truncate">{r.caseTitle}</span><span className="text-[11px] text-slate-500">{r.client}</span></td>
                    <td className={`${table.td} text-slate-600`}><span className="block max-w-[220px] truncate">{r.court || "—"}</span><span className="text-[11px] text-slate-500">{r.judge ? `Judge ${r.judge}` : ""}</span></td>
                    <td className={table.td}>{r.kind === "past" ? <span className="block max-w-[220px] truncate text-slate-600">{r.outcome ?? "—"}{r.nextDate && <span className="block text-[11px] text-slate-500">Next: {fmtDate(r.nextDate)}</span>}</span> : <span className="text-slate-600">Scheduled</span>}</td>
                    <td className={`${table.td} text-right`}><ChevronRight size={16} aria-hidden className="ml-auto text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-ink" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : rows.length === 0 ? (
          <EmptyState icon={Gavel} title="No hearings yet" hint="Log a hearing after court and the next date is added to your calendar automatically." action={<ButtonLink href="/hearings/new">Log a hearing</ButtonLink>} />
        ) : (
          <EmptyState compact icon={SearchX} title={needle ? "No hearings match" : view === "upcoming" ? "No upcoming hearings" : "Nothing here"} hint={needle ? `Nothing matches “${q}”.` : "Logged hearings with a next date show up here."} />
        )}
      </Card>
    </>
  );
}

export default function Page(props: { searchParams: Promise<{ q?: string; view?: string }> }) {
  return <Suspense fallback={<PageSkeleton />}><HearingsPage {...props} /></Suspense>;
}
