import { Suspense } from "react";
import { ListChecks, SearchX } from "lucide-react";
import { requireUser, caseScope } from "@/lib/auth";
import { db } from "@/lib/db";
import { isoDay, today, daysFromToday } from "@/lib/format";
import { Card, PageHeader, SectionTitle, EmptyState, StatTile } from "@/components/ui";
import { TasksSkeleton } from "@/components/skeletons";
import { FilterTabs, SearchBox, qs } from "@/components/ListControls";
import { can } from "@/lib/permissions";
import TaskList, { type TaskRow } from "./TaskList";

async function TasksPage({ searchParams }: { searchParams: Promise<{ q?: string; view?: string }> }) {
  const user = await requireUser();
  const { q = "", view = "mine" } = await searchParams;
  const team = await db.user.findMany({ where: { firmId: user.firm.id, active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } });
  const tasks = await db.task.findMany({ where: { case: caseScope(user) }, include: { owner: true, case: { select: { id: true, title: true } } }, orderBy: [{ done: "asc" }, { dueAt: "asc" }] });
  const t0 = today(), wk = daysFromToday(7);
  const rows: TaskRow[] = tasks.map((t) => ({ id: t.id, text: t.text, due: t.dueAt ? isoDay(t.dueAt) : undefined, done: t.done, owner: t.owner?.name ?? "Unassigned", ownerId: t.ownerId ?? undefined, mine: t.ownerId === user.id, caseId: t.case.id, caseTitle: t.case.title, source: t.source ?? undefined }));
  const open = rows.filter((r) => !r.done);
  const overdue = open.filter((r) => r.due && r.due < t0);
  const filters: Record<string, (r: TaskRow) => boolean> = {
    mine: (r) => !r.done && r.mine, overdue: (r) => !r.done && !!r.due && r.due < t0,
    week: (r) => !r.done && !!r.due && r.due <= wk, all: (r) => !r.done, done: (r) => r.done,
  };
  const needle = q.trim().toLowerCase();
  const shown = rows.filter(filters[view] ?? filters.mine).filter((r) => !needle || [r.text, r.caseTitle, r.owner].some((v) => v.toLowerCase().includes(needle)));
  const href = (v: string) => `/tasks${qs({ view: v !== "mine" && v, q })}`;
  const count = (k: string) => rows.filter(filters[k]).length;
  const empty = { mine: "Nothing assigned to you", overdue: "Nothing overdue", week: "Nothing due this week", all: "No open tasks", done: "No completed tasks yet" }[view] ?? "No tasks";

  return (
    <>
      <PageHeader title="Tasks" subtitle="Follow-ups from meetings, hearings and your own to-dos, across all cases." />
      <div className="mb-6 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile onCanvas label="Assigned to you" value={count("mine")} hint="Open" />
        <StatTile onCanvas label="Overdue" value={overdue.length} hint={overdue.length ? "Past their due date" : "All on time"} hintTone={overdue.length ? "warn" : "up"} />
        <StatTile onCanvas label="Due this week" value={count("week")} hint="Next 7 days" />
        <StatTile onCanvas label="Done" value={count("done")} hint={`${open.length} still open`} />
      </div>
      <Card className="p-0">
        <div className="px-6 py-5">
          <SectionTitle className="mb-0" icon={ListChecks} title="Tasks" subtitle={`${shown.length} shown`}
            action={<div className="flex flex-wrap items-center gap-2">
              <FilterTabs label="Filter tasks" current={view} hrefFor={href} items={[{ key: "mine", label: "Mine", count: count("mine") }, { key: "overdue", label: "Overdue", count: overdue.length }, { key: "week", label: "This week", count: count("week") }, { key: "all", label: "All open", count: open.length }, { key: "done", label: "Done", count: count("done") }]} />
              <SearchBox id="task-search" label="Search tasks" q={q} keep={view !== "mine" ? { view } : {}} clearHref={href(view)} />
            </div>} />
        </div>
        {shown.length > 0 ? <TaskList rows={shown} team={team} canEdit={can(user.role, "cases.edit")} /> : (
          <EmptyState compact icon={needle ? SearchX : ListChecks} title={needle ? "No tasks match" : empty} hint={needle ? `Nothing matches “${q}”.` : view === "overdue" ? "Nice work. Everything is on schedule." : "Approved meeting summaries and hearing updates add tasks here automatically."} />
        )}
      </Card>
    </>
  );
}

export default function Page(props: { searchParams: Promise<{ q?: string; view?: string }> }) {
  return <Suspense fallback={<TasksSkeleton />}><TasksPage {...props} /></Suspense>;
}
