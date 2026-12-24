import { Suspense } from "react";
import { CasesSkeleton } from "@/components/skeletons";
import Link from "next/link";
import { Briefcase, Search, SearchX, ChevronRight } from "lucide-react";
import { requireUser, caseScope } from "@/lib/auth";
import { listCases } from "@/lib/queries";
import { fmtDate, daysFromToday, PRACTICE_AREAS } from "@/lib/format";
import { Card, PageHeader, Badge, SectionTitle, EmptyState, StatTile, stageTone, table, field } from "@/components/ui";
import { Avatar } from "@/components/SidebarUser";
import { db } from "@/lib/db";
import NewCaseButton from "./NewCaseButton";
import { can } from "@/lib/permissions";

const VIEWS = [{ key: "all", label: "All" }, { key: "active", label: "Active" }, { key: "closed", label: "Closed" }] as const;

async function CasesPage({ searchParams }: { searchParams: Promise<{ q?: string; view?: string }> }) {
  const user = await requireUser();
  const { q = "", view = "all" } = await searchParams;
  const all = await listCases(caseScope(user));
  const areas = user.firm.practiceAreas.length ? user.firm.practiceAreas : [...PRACTICE_AREAS];
  const needle = q.trim().toLowerCase();
  const canCreate = can(user.role, "cases.create");
  const clients = canCreate ? await db.client.findMany({ where: { firmId: user.firm.id }, select: { id: true, name: true, email: true }, orderBy: { name: "asc" } }) : [];
  const counts = { all: all.length, active: all.filter((c) => c.status === "Active").length, closed: all.filter((c) => c.status === "Closed").length };
  const cases = all
    .filter((c) => view === "active" ? c.status === "Active" : view === "closed" ? c.status === "Closed" : true)
    .filter((c) => !needle || [c.title, c.number, c.client, c.area, c.lead].some((v) => v?.toLowerCase().includes(needle)));
  const href = (v: string) => `/cases?${new URLSearchParams({ ...(q ? { q } : {}), ...(v !== "all" ? { view: v } : {}) })}`;

  return (
    <>
      <PageHeader title="Cases" subtitle={`${all.length} matter${all.length === 1 ? "" : "s"} across your practice areas`} action={canCreate ? <NewCaseButton areas={areas} clients={clients} /> : undefined} />
      <div className="mb-6 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile onCanvas label="Active matters" value={counts.active} hint={`of ${counts.all} total`} />
        <StatTile onCanvas label="Hearings · 30 days" value={all.filter((c) => c.status === "Active" && c.nextDate && c.nextDate <= daysFromToday(30)).length} hint="Across active matters" />
        <StatTile onCanvas label="Open tasks" value={all.reduce((n, c) => n + c.tasks.filter((t) => !t.done).length, 0)} hint="Assigned to the team" />
        <StatTile onCanvas label="Closed" value={counts.closed} hint={`${all.filter((c) => c.outcome).length} with an outcome`} />
      </div>
      <Card className="p-0">
        <div className="px-6 py-5">
          <SectionTitle className="mb-0" icon={Briefcase} title="All matters" subtitle={`${cases.length} of ${all.length} shown`} action={
            <div className="flex flex-wrap items-center gap-2">
              <nav aria-label="Filter cases" className="flex h-10 max-w-full items-center overflow-x-auto rounded-full bg-muted p-1 text-[13px] [&>a]:shrink-0">
                {VIEWS.map((v) => (
                  <Link key={v.key} href={href(v.key)} aria-current={view === v.key ? "page" : undefined}
                    className={`flex h-8 items-center gap-1.5 rounded-full px-3.5 ${view === v.key ? "group is-on bg-brand-600 font-medium text-white" : "text-slate-500 hover:text-ink"}`}>
                    {v.label} <span className={`text-xs ${view === v.key ? "text-white/75" : "text-slate-500"}`}>{counts[v.key]}</span>
                  </Link>
                ))}
              </nav>
              <form role="search" aria-label="Search cases" className="relative">
                {view !== "all" && <input type="hidden" name="view" value={view} />}
                <Search size={16} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <label htmlFor="case-search" className="sr-only">Search cases</label>
                <input id="case-search" name="q" type="search" defaultValue={q} placeholder="Search cases…" className={`${field} w-60 rounded-full pl-10`} />
              </form>
            </div>
          } />
        </div>
        <div className={table.wrap}>
          <table className={`${table.table} min-w-[760px]`}>
            <thead className={table.head}>
              <tr>{["Case", "Client", "Practice area", "Stage", "Status", "Next date", "Lead", ""].map((h, i) => <th key={i} className={`${table.th} ${h === "Practice area" ? "hidden 2xl:table-cell" : ""}`}>{h || <span className="sr-only">Open</span>}</th>)}</tr>
            </thead>
            <tbody className={table.body}>
              {cases.map((c) => (
                <tr key={c.id} className={`${table.row} group`}>
                  <td className={table.td}>
                    <Link href={`/cases/${c.id}`} className="font-medium text-ink after:absolute after:inset-0 hover:underline">{c.title}</Link>
                    <p className="mt-0.5 text-[11px] text-slate-500">{c.number && c.number !== "—" ? c.number : "No case number yet"}</p>
                  </td>
                  <td className={`${table.td} whitespace-normal`}>{c.client}</td>
                  <td className={`${table.td} hidden whitespace-normal text-slate-600 2xl:table-cell`}>{c.area}</td>
                  <td className={table.td}><Badge tone={stageTone(c.stage)}>{c.stage}</Badge></td>
                  <td className={table.td}>{c.status === "Active" ? <Badge tone="green" dot>Active</Badge> : c.outcome ? <Badge tone={stageTone(c.stage)} dot>{c.outcome}</Badge> : <Badge dot>{c.status}</Badge>}</td>
                  <td className={`${table.td} whitespace-nowrap text-slate-600`}>{c.nextDate ? fmtDate(c.nextDate) : <span className="text-slate-400">—</span>}</td>
                  <td className={table.td}>{c.lead ? <span className="flex items-center gap-2 whitespace-nowrap"><Avatar name={c.lead} size={28} /><span className="hidden text-slate-700 2xl:inline">{c.lead}</span><span className="sr-only 2xl:hidden">{c.lead}</span></span> : "—"}</td>
                  <td className={`${table.td} w-10 text-slate-400`}><ChevronRight size={16} aria-hidden className="transition group-hover:translate-x-0.5 group-hover:text-ink" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {cases.length === 0 && (all.length === 0
          ? <EmptyState icon={Briefcase} title="No cases yet" hint={canCreate ? "Add your first matter to start tracking documents, hearings and billing." : "Cases you are assigned to will show here."} action={canCreate ? <NewCaseButton areas={areas} clients={clients} /> : undefined} />
          : <EmptyState icon={SearchX} title="No cases match" hint={needle ? `Nothing matches “${q}”. Try a client name or case number.` : "No cases in this view."} />)}
      </Card>
    </>
  );
}

// Data is read at request time; the page streams in behind its own boundary so client navigations show a skeleton instantly.
export default function Page(props: { searchParams: Promise<{ q?: string; view?: string }> }) {
  return <Suspense fallback={<CasesSkeleton />}><CasesPage {...props} /></Suspense>;
}
