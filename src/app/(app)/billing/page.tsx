import { Suspense } from "react";
import { PageSkeleton } from "@/components/Skeleton";
import Link from "next/link";
import { Receipt, Wallet, Landmark, AlertCircle, Info } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { listInvoices } from "@/lib/queries";
import { paymentsEnabled } from "@/lib/payments";
import { money, fmtDate } from "@/lib/format";
import { Card, PageHeader, Stat, Badge, Tag, SectionTitle, EmptyState, table } from "@/components/ui";
import InvoiceActions from "@/components/InvoiceActions";

const VIEWS = ["All", "Drafts", "Unpaid", "Overdue", "Paid"] as const;

async function BillingPage({ searchParams }: { searchParams: Promise<{ view?: string; all?: string }> }) {
  const user = await requireUser();
  const { view = "All", all } = await searchParams;
  const PAGE = 12;
  const invoices = await listInvoices(user.firm.id);
  const due = invoices.filter((i) => i.status === "Due" || i.status === "Overdue");
  const overdue = invoices.filter((i) => i.status === "Overdue");
  const paid = invoices.filter((i) => i.status === "Paid");
  const drafts = invoices.filter((i) => i.status === "Draft");
  const shown = view === "Drafts" ? drafts : view === "Unpaid" ? due : view === "Overdue" ? overdue : view === "Paid" ? paid : invoices;
  const count = { All: invoices.length, Drafts: drafts.length, Unpaid: due.length, Overdue: overdue.length, Paid: paid.length };
  return (
    <>
      <PageHeader title="Billing & payments" subtitle="Invoices, online payments, and trust vs operating funds kept separate." />
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Stat icon={Wallet} label="Outstanding" value={money(due.reduce((s, i) => s + i.amount, 0))} hint={`${due.length} unpaid invoice${due.length === 1 ? "" : "s"}`} />
        <Stat icon={AlertCircle} label="Overdue" value={money(overdue.reduce((s, i) => s + i.amount, 0))} hint={`${overdue.length} past due`} tone={overdue.length ? "warn" : undefined} />
        <Stat icon={Receipt} label="Collected (all time)" value={money(paid.reduce((s, i) => s + i.amount, 0))} hint={`${paid.length} paid invoices`} />
        <Stat icon={Landmark} label="Paid into trust" value={money(paid.filter((i) => i.account === "Trust").reduce((s, i) => s + i.amount, 0))} hint="Fees never taken from trust" />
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
                  <td className={table.td}><span className="block max-w-[240px] truncate font-medium">{i.client}</span><span className="text-[11px] text-slate-500">{i.number}</span></td>
                  <td className={table.td}><Link href={`/cases/${i.caseId}`} className="block max-w-[260px] truncate text-slate-600 hover:underline">{i.caseTitle}</Link></td>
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
      <p className="mt-4 flex items-start gap-2 text-xs text-slate-500">
        <Info size={14} aria-hidden className="mt-px shrink-0" />
        {paymentsEnabled()
          ? "Online payments: Stripe Checkout (card). Clients pay from their share link; paid invoices update automatically via the Stripe webhook."
          : "Online payments are in demo mode: clients can “pay” from their share link, but no money moves. Add STRIPE_SECRET_KEY to .env.local to use Stripe."}
      </p>
    </>
  );
}

// Data is read at request time; the page streams in behind its own boundary so client navigations show a skeleton instantly.
export default function Page(props: { searchParams: Promise<{ view?: string; all?: string }> }) {
  return <Suspense fallback={<PageSkeleton />}><BillingPage {...props} /></Suspense>;
}
