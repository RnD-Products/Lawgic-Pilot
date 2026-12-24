import { Suspense } from "react";
import Link from "next/link";
import { Users, ChevronRight, SearchX, Mail } from "lucide-react";
import { caseScope, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { money, invoiceDue } from "@/lib/clients";
import { Card, PageHeader, Badge, SectionTitle, EmptyState, StatTile, table } from "@/components/ui";
import { Avatar } from "@/components/SidebarUser";
import { ClientsSkeleton } from "@/components/skeletons";
import { FilterTabs, SearchBox, qs } from "@/components/ListControls";

async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string; view?: string }> }) {
  const user = await requireUser();
  const { q = "", view = "all" } = await searchParams;
  const clients = await db.client.findMany({ where: { firmId: user.firm.id, ...("OR" in caseScope(user) ? { cases: { some: caseScope(user) } } : {}) }, include: { cases: { where: caseScope(user), select: { id: true, title: true, status: true } }, invoices: true }, orderBy: { name: "asc" } });
  const rows = clients.map((c) => ({
    id: c.id, name: c.name, email: c.email ?? "", phone: c.phone ?? "",
    active: c.cases.filter((x) => x.status === "ACTIVE").length, total: c.cases.length,
    owed: invoiceDue(c.invoices), paid: c.invoices.filter((i) => i.status === "PAID").reduce((s, i) => s + i.amountCents / 100, 0),
  }));
  const needle = q.trim().toLowerCase();
  const shown = rows.filter((r) => (view === "active" ? r.active > 0 : view === "owing" ? r.owed > 0 : true)).filter((r) => !needle || [r.name, r.email, r.phone].some((v) => v.toLowerCase().includes(needle)));
  const href = (v: string) => `/clients${qs({ view: v !== "all" && v, q })}`;
  const owing = rows.filter((r) => r.owed > 0);

  return (
    <>
      <PageHeader title="Clients" subtitle="Everyone you represent, with their cases and what they owe." />
      <div className="mb-6 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile onCanvas label="Clients" value={rows.length} hint={`${rows.filter((r) => r.active).length} with active cases`} />
        <StatTile onCanvas label="Owing" value={owing.length} hint={money(owing.reduce((s, r) => s + r.owed, 0)) + " outstanding"} hintTone={owing.length ? "warn" : undefined} />
        <StatTile onCanvas label="Average per client" value={money(rows.length ? Math.round(rows.reduce((t, r) => t + r.paid, 0) / rows.length) : 0)} hint="Collected, all time" />
        <StatTile onCanvas label="Collected" value={money(rows.reduce((s, r) => s + r.paid, 0))} hint="All time" />
      </div>
      <Card className="p-0">
        <div className="px-6 py-5">
          <SectionTitle className="mb-0" icon={Users} title="All clients" subtitle={`${shown.length} of ${rows.length} shown`}
            action={<div className="flex flex-wrap items-center gap-2">
              <FilterTabs label="Filter clients" current={view} hrefFor={href} items={[{ key: "all", label: "All", count: rows.length }, { key: "active", label: "Active", count: rows.filter((r) => r.active).length }, { key: "owing", label: "Owing", count: owing.length }]} />
              <SearchBox id="client-search" label="Search clients" q={q} keep={view !== "all" ? { view } : {}} clearHref={href(view)} />
            </div>} />
        </div>
        {shown.length > 0 ? (
          <div className={table.wrap}>
            <table className={`${table.table} min-w-[720px]`}>
              <thead className={table.head}><tr>{["Client", "Contact", "Cases", "Owed", ""].map((h, i) => <th key={i} className={`${table.th} ${h === "Owed" ? "text-right" : ""}`}>{h || <span className="sr-only">Open</span>}</th>)}</tr></thead>
              <tbody className={table.body}>
                {shown.map((r) => (
                  <tr key={r.id} className={`${table.row} group`}>
                    <td className={table.td}><Link href={`/clients/${r.id}`} className="flex items-center gap-3 font-medium after:absolute after:inset-0"><Avatar name={r.name} size={34} />{r.name}</Link></td>
                    <td className={`${table.td} text-slate-600`}>{r.email ? <span className="flex items-center gap-1.5"><Mail size={13} aria-hidden />{r.email}</span> : <span className="text-slate-400">No email</span>}</td>
                    <td className={table.td}>{r.active > 0 ? <Badge tone="green" dot>{r.active} active</Badge> : <Badge tone="slate" dot>None active</Badge>}<span className="ml-2 text-[11px] text-slate-500">{r.total} total</span></td>
                    <td className={`${table.td} text-right font-semibold tabular-nums ${r.owed ? "" : "text-slate-400"}`}>{money(r.owed)}</td>
                    <td className={`${table.td} text-right`}><ChevronRight size={16} aria-hidden className="ml-auto text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-ink" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : rows.length === 0 ? (
          <EmptyState icon={Users} title="No clients yet" hint="Clients are added when you open a case or convert an intake." />
        ) : (
          <EmptyState compact icon={SearchX} title="No clients match" hint={needle ? `Nothing matches “${q}”.` : "Nobody in this filter."} />
        )}
      </Card>
    </>
  );
}

export default function Page(props: { searchParams: Promise<{ q?: string; view?: string }> }) {
  return <Suspense fallback={<ClientsSkeleton />}><ClientsPage {...props} /></Suspense>;
}
