import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Briefcase, Mail, Phone, Receipt, ArrowLeft, Mic, Link2 } from "lucide-react";
import { caseScope, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { invoiceStatus } from "@/lib/queries";
import { fmtDate, isoDay, money } from "@/lib/format";
import { invoiceDue } from "@/lib/clients";
import { Card, Badge, SectionTitle, EmptyState, StatTile, stageTone, table } from "@/components/ui";
import { Avatar } from "@/components/SidebarUser";
import { ClientSkeleton } from "@/components/skeletons";
import { can } from "@/lib/permissions";
import TrustCard from "./TrustCard";
import PageName from "@/components/PageName";

async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, user] = await Promise.all([params, requireUser()]);
  const c = await db.client.findFirst({
    where: { id, firmId: user.firm.id, ...("OR" in caseScope(user) ? { cases: { some: caseScope(user) } } : {}) },
    include: { cases: { where: caseScope(user), include: { meetings: { where: { deletedAt: null }, select: { id: true } }, shareLinks: true }, orderBy: { openedAt: "desc" } }, invoices: { include: { case: { select: { title: true } } }, orderBy: { createdAt: "desc" } } },
  });
  if (!c) notFound();
  const owed = invoiceDue(c.invoices);
  const showTrust = can(user.role, "trust.view");
  const trust = showTrust ? await db.trustEntry.findMany({ where: { firmId: user.firm.id, clientId: c.id }, orderBy: { createdAt: "desc" } }) : [];
  const links = c.cases.flatMap((x) => x.shareLinks.map((l) => ({ ...l, caseTitle: x.title, caseId: x.id, closed: x.status === "CLOSED" }))).filter((l) => !l.revokedAt && l.expiresAt > new Date());
  return (
    <>
      <PageName name={c.name} />
      <h1 className="sr-only">{c.name}</h1>
      <Link href="/clients" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-ink"><ArrowLeft size={15} aria-hidden />All clients</Link>
      <Card>
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={c.name} size={56} />
          <div className="min-w-0">
            <p className="font-title text-2xl leading-tight">{c.name}</p>
            <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
              {c.email ? <a href={`mailto:${c.email}`} className="flex items-center gap-1.5 hover:text-ink"><Mail size={14} aria-hidden />{c.email}</a> : <span>No email on file</span>}
              {c.phone && <a href={`tel:${c.phone}`} className="flex items-center gap-1.5 hover:text-ink"><Phone size={14} aria-hidden />{c.phone}</a>}
            </p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2.5 md:grid-cols-4">
          <StatTile label="Cases" value={c.cases.length} hint={`${c.cases.filter((x) => x.status === "ACTIVE").length} active`} />
          <StatTile label="Owed" value={money(owed)} hint={owed ? "Sent, not yet paid" : "Nothing outstanding"} hintTone={owed ? "warn" : undefined} />
          <StatTile label="Paid" value={money(c.invoices.filter((i) => i.status === "PAID").reduce((s, i) => s + i.amountCents / 100, 0))} hint="All time" />
          <StatTile label="Recordings" value={c.cases.reduce((s, x) => s + x.meetings.length, 0)} hint="Across their cases" />
        </div>
      </Card>
      <div className="mt-6 grid gap-6 lg:grid-cols-3 [&>*]:min-w-0">
        <Card className="p-0 lg:col-span-2">
          <div className="px-6 pt-5"><SectionTitle icon={Briefcase} title="Cases" subtitle={`${c.cases.length} matter${c.cases.length === 1 ? "" : "s"}`} /></div>
          {c.cases.length === 0 ? <EmptyState compact icon={Briefcase} title="No cases" /> : (
            <ul className="divide-y divide-line border-t border-line">
              {c.cases.map((x) => (
                <li key={x.id} className="relative flex items-center justify-between gap-3 px-6 py-3.5 text-sm transition hover:bg-slate-50">
                  <span className="min-w-0"><Link href={`/cases/${x.id}`} className="block truncate font-medium after:absolute after:inset-0">{x.title}</Link><span className="text-xs text-slate-500">{x.practiceArea} · opened {fmtDate(isoDay(x.openedAt))}</span></span>
                  <span className="flex shrink-0 gap-1.5"><Badge tone={stageTone(x.stage)} dot>{x.stage}</Badge>{x.status !== "ACTIVE" && <Badge tone="slate">{x.status === "CLOSED" ? "Archived" : "On hold"}</Badge>}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <SectionTitle icon={Link2} title="Shared links" subtitle="What this client can see right now" />
          {links.length === 0 ? <p className="text-sm text-slate-500">No active links. Share from a case&apos;s Client portal tab.</p> : (
            <ul className="divide-y divide-line border-t border-line text-sm">{links.map((l) => <li key={l.id} className="py-3"><Link href={`/cases/${l.caseId}?tab=client-portal`} className="font-medium hover:underline">{l.caseTitle}</Link>{l.closed && <span className="ml-2"><Badge tone="amber" dot>Case archived</Badge></span>}<span className="block text-xs text-slate-500">{l.closed ? "Client can still open it until " : "Expires "}{fmtDate(isoDay(l.expiresAt))}{l.pinHash ? " · PIN protected" : ""}{l.closed && <> · <Link href={`/cases/${l.caseId}?tab=client-portal`} className="font-medium text-accent-600 hover:underline">Turn it off</Link></>}</span></li>)}</ul>
          )}
          <Link href={`/recordings`} className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-accent-600 hover:underline"><Mic size={13} aria-hidden />All recordings</Link>
        </Card>
        {showTrust && <TrustCard clientId={c.id} canEdit={can(user.role, "billing.edit")}
          rows={trust.map((t) => ({ id: t.id, date: isoDay(t.createdAt), amount: t.amountCents / 100, kind: t.kind, memo: t.memo ?? "" }))}
          open={c.invoices.filter((i) => i.status === "SENT").map((i) => ({ id: i.id, number: i.number, amount: i.amountCents / 100 }))} />}
        <Card className={`p-0 ${showTrust ? "lg:col-span-2" : "lg:col-span-3"}`}>
          <div className="px-6 pt-5"><SectionTitle icon={Receipt} title="Invoices" subtitle={`${c.invoices.length} total`} /></div>
          {c.invoices.length === 0 ? <EmptyState compact icon={Receipt} title="No invoices yet" /> : (
            <div className={table.wrap}><table className={`${table.table} min-w-[620px]`}>
              <thead className={table.head}><tr>{["Invoice", "Case", "Due", "Amount", "Status"].map((h) => <th key={h} className={`${table.th} ${h === "Amount" ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
              <tbody className={table.body}>{c.invoices.map((i) => { const s = invoiceStatus(i); return (
                <tr key={i.id} className={table.row}>
                  <td className={`${table.td} font-mono text-xs`}>{i.number}</td>
                  <td className={table.td}><span className="block max-w-[260px] truncate">{i.case.title}</span></td>
                  <td className={`${table.td} text-slate-600`}>{i.dueAt ? fmtDate(isoDay(i.dueAt)) : "—"}</td>
                  <td className={`${table.td} text-right font-semibold tabular-nums`}>{money(i.amountCents / 100)}</td>
                  <td className={table.td}><Badge tone={s === "Paid" ? "green" : s === "Overdue" ? "red" : s === "Draft" || s === "Void" ? "slate" : "amber"} dot>{s}</Badge></td>
                </tr>); })}</tbody>
            </table></div>
          )}
        </Card>
      </div>
    </>
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<ClientSkeleton />}><ClientPage params={params} /></Suspense>;
}
