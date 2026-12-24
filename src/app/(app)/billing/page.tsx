import { Suspense } from "react";
import { BillingSkeleton } from "@/components/skeletons";
import Link from "next/link";
import { Receipt, Wallet, Landmark, AlertCircle, Info, Users } from "lucide-react";
import { db } from "@/lib/db";
import { requirePermission, caseScope } from "@/lib/auth";
import { listInvoices } from "@/lib/queries";
import { paymentsEnabled } from "@/lib/payments";
import { money, fmtDate } from "@/lib/format";
import { Card, PageHeader, Stat, Badge, Tag, SectionTitle, EmptyState, table } from "@/components/ui";
import InvoiceActions from "@/components/InvoiceActions";

const VIEWS = ["All", "Drafts", "Unpaid", "Overdue", "Paid"] as const;

async function BillingPage({ searchParams }: { searchParams: Promise<{ view?: string; all?: string }> }) {
  const user = await requirePermission("billing.view");
  const { view = "All", all } = await searchParams;
  const PAGE = 12;
  const [invoices, trustSum] = await Promise.all([listInvoices(caseScope(user)), db.trustEntry.aggregate({ where: { firmId: user.firm.id }, _sum: { amountCents: true } })]);
  const trustHeld = trustSum._sum.amountCents ?? 0;
  const due = invoices.filter((i) => i.status === "Due" || i.status === "Overdue");
  const overdue = invoices.filter((i) => i.status === "Overdue");
  const paid = invoices.filter((i) => i.status === "Paid");
  const drafts = invoices.filter((i) => i.status === "Draft");
  const shown = view === "Drafts" ? drafts : view === "Unpaid" ? due : view === "Overdue" ? overdue : view === "Paid" ? paid : invoices;
  const balances = (await db.client.findMany({
    where: { firmId: user.firm.id, cases: { some: caseScope(user) } },
    select: { id: true, name: true, invoices: { where: { status: { in: ["SENT", "OVERDUE", "PAID"] }, case: caseScope(user) }, select: { amountCents: true, status: true, dueAt: true, paidAt: true } } },
  })).map((c) => {
    const billed = c.invoices.reduce((s, i) => s + i.amountCents, 0) / 100;
    const paidSum = c.invoices.filter((i) => i.status === "PAID").reduce((s, i) => s + i.amountCents, 0) / 100;
    const late = c.invoices.some((i) => i.status !== "PAID" && i.dueAt && i.dueAt < new Date());
    return { id: c.id, name: c.name, billed, owed: billed - paidSum, late, count: c.invoices.length };
  }).filter((c) => c.count > 0).sort((a, b) => b.owed - a.owed);
  const count = { All: invoices.length, Drafts: drafts.length, Unpaid: due.length, Overdue: overdue.length, Paid: paid.length };
  return (
    <>
      <PageHeader title="Billing & payments" subtitle="Invoices, online payments, and trust vs operating funds kept separate." />
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Stat icon={Wallet} label="Outstanding" value={money(due.reduce((s, i) => s + i.amount, 0))} hint={`${due.length} unpaid invoice${due.length === 1 ? "" : "s"}`} />
        <Stat icon={AlertCircle} label="Overdue" value={money(overdue.reduce((s, i) => s + i.amount, 0))} hint={`${overdue.length} past due`} tone={overdue.length ? "warn" : undefined} />
        <Stat icon={Receipt} label="Collected (all time)" value={money(paid.reduce((s, i) => s + i.amount, 0))} hint={`${paid.length} paid invoices`} />
        <Stat icon={Landmark} label="Held in trust" value={money(trustHeld / 100)} hint="Client money, kept apart from fees" />
      </div>
      <Card className="mt-6 p-0">
        <div className="px-6 py-5">
          <SectionTitle className="mb-0" icon={Receipt} title="Invoices" subtitle={`${shown.length} total`} action={
            <nav aria-label="Filter invoices" className="flex h-10 max-w-full items-center overflow-x-auto rounded-full bg-muted p-1 text-[13px] [&>a]:shrink-0">
              {VIEWS.map((v) => (
                <Link key={v} href={v === "All" ? "/billing" : `/billing?view=${v}`} aria-current={view === v ? "page" : undefined}
                  className={`flex h-8 items-center gap-1.5 rounded-full px-3.5 ${view === v ? "group is-on bg-brand-600 font-medium text-white" : "text-slate-500 hover:text-ink"}`}>
                  {v} <span className={`text-xs ${view === v ? "text-white/75" : "text-slate-500"}`}>{count[v]}</span>
                </Link>
              ))}
            </nav>} />
        </div>
        <div className={table.wrap}>
          <table className={`${table.table} min-w-[760px]`}>
            <thead className={table.head}><tr>{["Client", "Case", "Account", "Due", "Amount", "Status", ""].map((h, k) => <th key={k} className={`${table.th} ${h === "Amount" ? "text-right" : ""}`}>{h || <span className="sr-only">Actions</span>}</th>)}</tr></thead>
            <tbody className={table.body}>
              {(all ? shown : shown.slice(0, PAGE)).map((i) => (
                <tr key={i.id} className={table.row}>
                  <td className={table.td}><span className="block max-w-[240px] whitespace-normal font-medium leading-snug line-clamp-2">{i.client}</span><span className="text-[11px] text-slate-500">{i.number}</span></td>
                  <td className={table.td}><Link href={`/cases/${i.caseId}`} className="block max-w-[240px] whitespace-normal leading-snug line-clamp-2 text-slate-600 hover:underline">{i.caseTitle}</Link></td>
                  <td className={table.td}><Tag>{i.account}</Tag></td>
                  <td className={`${table.td} whitespace-nowrap text-slate-600`}>{fmtDate(i.due)}</td>
                  <td className={`${table.td} text-right font-semibold`}>{money(i.amount)}</td>
                  <td className={table.td}><span className="flex gap-1"><Badge tone={i.status === "Paid" ? "green" : i.status === "Overdue" ? "red" : i.status === "Draft" ? "slate" : "amber"} dot>{i.status}</Badge>{i.provider === "demo" && <Badge tone="amber">demo</Badge>}</span></td>
                  <td className={`${table.td} text-right`}><span className="inline-flex items-center gap-1"><InvoiceActions i={i} /></span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!all && shown.length > PAGE && (
          <div className="flex items-center justify-between border-t border-line px-6 py-4 text-[13px] text-slate-500">
            <span>Showing {PAGE} of {shown.length}</span>
            <Link href={`/billing?${new URLSearchParams({ ...(view !== "All" ? { view } : {}), all: "1" })}`} className="font-medium text-ink hover:underline">Show all</Link>
          </div>
        )}
        {shown.length === 0 && <EmptyState icon={Receipt} title={invoices.length ? `No ${view.toLowerCase()} invoices` : "No invoices yet"} hint={invoices.length ? undefined : "Create one from a case's Billing tab."} />}
      </Card>
      <Card className="mt-6 p-0">
        <div className="px-6 pt-5"><SectionTitle icon={Users} title="Client balances" subtitle="What each client has been billed and still owes. Open a statement to print or save it as a PDF." /></div>
        {balances.length === 0 ? <div className="px-6 pb-6"><EmptyState compact icon={Users} title="No balances yet" hint="Balances appear once invoices are sent." /></div> : (
          <div className={table.wrap}>
            <table className={`${table.table} min-w-[560px]`}>
              <thead className={table.head}><tr>{["Client", "Invoices", "Billed", "Balance due", ""].map((h, k) => <th key={k} className={`${table.th} ${h === "Billed" || h === "Balance due" ? "text-right" : ""}`}>{h || <span className="sr-only">Statement</span>}</th>)}</tr></thead>
              <tbody className={table.body}>
                {balances.slice(0, all ? undefined : 8).map((c) => (
                  <tr key={c.id} className={table.row}>
                    <td className={table.td}><span className="font-medium">{c.name}</span>{c.late && <span className="ml-2"><Badge tone="red" dot>Overdue</Badge></span>}</td>
                    <td className={`${table.td} text-slate-600`}>{c.count}</td>
                    <td className={`${table.td} text-right tabular-nums text-slate-600`}>{money(c.billed)}</td>
                    <td className={`${table.td} text-right font-semibold tabular-nums`}>{c.owed > 0 ? money(c.owed) : <span className="font-normal text-slate-500">Paid up</span>}</td>
                    <td className={`${table.td} text-right`}><Link href={`/billing/statement/${c.id}`} className="text-[13px] font-medium text-ink hover:underline">Statement</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <p className="mt-4 flex items-start gap-2 text-xs text-slate-500">
        <Info size={14} aria-hidden className="mt-px shrink-0" />
        {paymentsEnabled()
          ? "Online payments: Stripe Checkout (card). Clients pay from their share link; paid invoices update automatically via the Stripe webhook."
          : "Online card payments aren't turned on yet, so clients are asked to pay you directly. When money arrives, use Record payment on the invoice."}
      </p>
    </>
  );
}

// Data is read at request time; the page streams in behind its own boundary so client navigations show a skeleton instantly.
export default function Page(props: { searchParams: Promise<{ view?: string; all?: string }> }) {
  return <Suspense fallback={<BillingSkeleton />}><BillingPage {...props} /></Suspense>;
}
