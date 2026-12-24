import { Suspense } from "react";
import { Trash2, FileText, Mic } from "lucide-react";
import { requireUser, caseScope } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";
import { purgeExpired, KEEP_DAYS } from "@/lib/trash";
import { fmtDate, isoDay, today } from "@/lib/format";
import { Card, PageHeader, EmptyState, table } from "@/components/ui";
import { DeletedSkeleton } from "@/components/skeletons";
import DeletedActions from "./DeletedActions";

async function DeletedPage() {
  const user = await requireUser();
  await purgeExpired(user.firm.id);
  const scope = caseScope(user);
  const showRec = can(user.role, "recordings.view");
  const [docs, meetings] = await Promise.all([
    db.document.findMany({ where: { deletedAt: { not: null }, case: scope }, include: { case: { select: { title: true } } }, orderBy: { deletedAt: "desc" } }),
    showRec ? db.meeting.findMany({ where: { deletedAt: { not: null }, case: scope }, include: { case: { select: { title: true } } }, orderBy: { deletedAt: "desc" } }) : Promise.resolve([]),
  ]);
  const rows = [
    ...docs.map((d) => ({ kind: "document" as const, id: d.id, name: d.name, caseTitle: d.case.title, deletedAt: d.deletedAt! })),
    ...meetings.map((m) => ({ kind: "meeting" as const, id: m.id, name: m.title, caseTitle: m.case.title, deletedAt: m.deletedAt! })),
  ].sort((a, b) => b.deletedAt.getTime() - a.deletedAt.getTime());
  const t0 = new Date(today() + "T12:00:00").getTime();
  const left = (d: Date) => Math.max(0, KEEP_DAYS - Math.round((t0 - new Date(isoDay(d) + "T12:00:00").getTime()) / 864e5));
  const canRestore = { document: can(user.role, "cases.edit"), meeting: can(user.role, "recordings.manage") };
  const canPurge = can(user.role, "settings.manage");
  return (
    <>
      <PageHeader title="Recently deleted" subtitle={`Deleted documents and recordings stay here for ${KEEP_DAYS} days, then they're removed for good.`} />
      <Card className="p-0">
        {rows.length === 0 ? <div className="p-6"><EmptyState icon={Trash2} title="Nothing deleted recently" hint="If you delete a document or recording by mistake, you can bring it back from here." /></div> : (
          <div className={table.wrap}>
            <table className={`${table.table} min-w-[640px]`}>
              <thead className={table.head}><tr>{["Item", "Case", "Deleted", "Removed in", ""].map((h, i) => <th key={i} className={table.th}>{h || <span className="sr-only">Actions</span>}</th>)}</tr></thead>
              <tbody className={table.body}>
                {rows.map((r) => (
                  <tr key={r.kind + r.id} className={table.row}>
                    <td className={table.td}><span className="flex items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted text-slate-600">{r.kind === "document" ? <FileText size={16} aria-hidden /> : <Mic size={16} aria-hidden />}</span><span className="max-w-[260px] truncate font-medium">{r.name}</span></span></td>
                    <td className={`${table.td} max-w-[220px] truncate text-slate-600`}>{r.caseTitle}</td>
                    <td className={`${table.td} whitespace-nowrap text-slate-600`}>{fmtDate(isoDay(r.deletedAt))}</td>
                    <td className={`${table.td} whitespace-nowrap text-slate-600`}>{left(r.deletedAt)} days</td>
                    <td className={`${table.td} text-right`}><DeletedActions kind={r.kind} id={r.id} name={r.name} canRestore={canRestore[r.kind]} canPurge={canPurge} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<DeletedSkeleton />}><DeletedPage /></Suspense>;
}
