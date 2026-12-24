import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { requirePermission, caseScope } from "@/lib/auth";
import { money, fmtDate } from "@/lib/format";
import { StatementSkeleton } from "@/components/skeletons";
import { Card, Badge, btn, table } from "@/components/ui";
import PrintButton from "./PrintButton";

const LABEL: Record<string, string> = { SENT: "Due", OVERDUE: "Overdue", PAID: "Paid" };

/** A client's account statement: every invoice sent to them, what was paid, and what is still owed. Printable. */
async function Statement({ params }: { params: Promise<{ clientId: string }> }) {
  const user = await requirePermission("billing.view");
  const { clientId } = await params;
  const client = await db.client.findFirst({
    where: { id: clientId, firmId: user.firm.id, cases: { some: caseScope(user) } },
    include: { invoices: { where: { status: { in: ["SENT", "OVERDUE", "PAID"] }, case: caseScope(user) }, include: { case: { select: { id: true, title: true } } }, orderBy: { createdAt: "asc" } } },
  });
  if (!client) notFound();
  const now = new Date();
  const rows = client.invoices.map((i) => ({ ...i, label: i.status !== "PAID" && i.dueAt && i.dueAt < now ? "Overdue" : LABEL[i.status] }));
  const billed = rows.reduce((s, i) => s + i.amountCents, 0) / 100;
  const paid = rows.filter((i) => i.status === "PAID").reduce((s, i) => s + i.amountCents, 0) / 100;
  const owed = billed - paid;
  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/billing" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-ink"><ArrowLeft size={15} aria-hidden />Billing</Link>
        <div className="flex gap-2"><Link href={`/clients/${client.id}`} className={btn.secondary}>Open client</Link><PrintButton /></div>
      </div>
      <Card className="p-8 print:p-0">
        <div className="flex flex-wrap items-start justify-between gap-6 border-b border-line pb-6">
          <div><p className="text-sm text-slate-500">{user.firm.name}</p><h1 className="mt-1 font-title text-3xl">Statement of account</h1></div>
          <div className="text-sm sm:text-right"><p className="font-medium">{client.name}</p>{client.email && <p className="text-slate-500">{client.email}</p>}<p className="mt-1 text-slate-500">As of {fmtDate(now.toISOString().slice(0, 10))}</p></div>
        </div>
        <dl className="grid grid-cols-3 gap-4 border-b border-line py-6">
          <div><dt className="text-xs text-slate-500">Billed</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{money(billed)}</dd></div>
          <div><dt className="text-xs text-slate-500">Paid</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{money(paid)}</dd></div>
          <div><dt className="text-xs text-slate-500">Balance due</dt><dd className={`mt-1 text-xl font-semibold tabular-nums ${owed > 0 ? "text-ink" : "text-emerald-700"}`}>{money(owed)}</dd></div>
        </dl>
        {rows.length === 0 ? <p className="py-10 text-center text-sm text-slate-500">No invoices have been sent to this client yet.</p> : (
          <div className={`${table.wrap} mt-2`} tabIndex={0} role="region" aria-label="Invoices on this statement">
            <table className={`${table.table} min-w-[600px]`}>
              <thead className={table.head}><tr>{["Invoice", "Case", "Issued", "Due", "Status", "Amount"].map((h) => <th key={h} className={`${table.th} ${h === "Amount" ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
              <tbody className={table.body}>
                {rows.map((i) => (
                  <tr key={i.id} className={table.row}>
                    <td className={`${table.td} font-medium`}>{i.number}</td>
                    <td className={table.td}><span className="block max-w-[260px] whitespace-normal leading-snug line-clamp-2 text-slate-600">{i.case.title}</span></td>
                    <td className={`${table.td} whitespace-nowrap text-slate-600`}>{fmtDate(i.createdAt.toISOString().slice(0, 10))}</td>
                    <td className={`${table.td} whitespace-nowrap text-slate-600`}>{i.status === "PAID" && i.paidAt ? `Paid ${fmtDate(i.paidAt.toISOString().slice(0, 10))}` : fmtDate(i.dueAt?.toISOString().slice(0, 10))}</td>
                    <td className={table.td}><Badge tone={i.label === "Paid" ? "green" : i.label === "Overdue" ? "red" : "amber"} dot>{i.label}</Badge></td>
                    <td className={`${table.td} text-right font-semibold tabular-nums`}>{money(i.amountCents / 100)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-6 text-xs text-slate-500">Questions about this statement? Reply on your secure case page or contact {user.firm.name}. Drafts and voided invoices are not included.</p>
      </Card>
    </div>
  );
}

export default function Page(props: { params: Promise<{ clientId: string }> }) {
  return <Suspense fallback={<StatementSkeleton />}><Statement {...props} /></Suspense>;
}
