import { Suspense } from "react";
import Link from "next/link";
import { FolderOpen, FileText, SearchX, Upload, Trash2 } from "lucide-react";
import { requireUser, caseScope } from "@/lib/auth";
import { db, strings } from "@/lib/db";
import { fmtDate, fmtSize, isoDay } from "@/lib/format";
import { Card, PageHeader, Badge, SectionTitle, EmptyState, StatTile, Tag, ButtonLink, Pager, LinkMenu, table } from "@/components/ui";
import { DocumentsSkeleton } from "@/components/skeletons";
import { FilterTabs, SearchBox, qs } from "@/components/ListControls";
import DocumentActions from "./DocumentActions";

async function DocumentsPage({ searchParams }: { searchParams: Promise<{ q?: string; view?: string; type?: string; page?: string }> }) {
  const user = await requireUser();
  const { q = "", view = "all", type = "", page: pageParam = "1" } = await searchParams;
  const SIZE = 20;
  const docs = await db.document.findMany({ where: { deletedAt: null, case: caseScope(user) }, include: { case: { select: { id: true, title: true, client: { select: { name: true } } } } }, orderBy: { createdAt: "desc" } });
  const types = [...new Set(docs.map((d) => d.docType ?? "Document"))].sort();
  const needle = q.trim().toLowerCase();
  // Search covers the file name, tags, case, client and the document's text.
  const shown = docs
    .filter((d) => (view === "shared" ? d.sharedWithClient : view === "private" ? !d.sharedWithClient : true))
    .filter((d) => !type || (d.docType ?? "Document") === type)
    .filter((d) => !needle || [d.name, d.case.title, d.case.client.name, d.ocrText ?? "", ...strings(d.tags)].some((v) => v.toLowerCase().includes(needle)));
  const href = (v: string) => `/documents${qs({ view: v !== "all" && v, q, type })}`;
  const page = Math.min(Math.max(1, Number(pageParam) || 1), Math.max(1, Math.ceil(shown.length / SIZE)));
  const pageRows = shown.slice((page - 1) * SIZE, page * SIZE);
  const totalMb = docs.reduce((s, d) => s + d.sizeBytes, 0);

  return (
    <>
      <PageHeader title="Documents" subtitle="Every file across your cases, searchable by name, tag and content." action={<ButtonLink href="/deleted" variant="secondary"><Trash2 size={16} aria-hidden />Recently deleted</ButtonLink>} />
      <div className="mb-6 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile onCanvas label="Documents" value={docs.length} hint={`${new Set(docs.map((d) => d.caseId)).size} cases`} />
        <StatTile onCanvas label="Shared with clients" value={docs.filter((d) => d.sharedWithClient).length} hint="Visible on share links" />
        <StatTile onCanvas label="Types" value={types.length} hint={types.slice(0, 3).join(", ") || "—"} />
        <StatTile onCanvas label="Storage used" value={fmtSize(totalMb)} hint="All files" />
      </div>
      <Card className="p-0">
        <div className="px-6 py-5">
          <SectionTitle className="mb-0" icon={FolderOpen} title="All documents" subtitle={`${shown.length} of ${docs.length} shown`}
            action={<div className="flex flex-wrap items-center gap-2">
              <FilterTabs label="Filter documents" current={view} hrefFor={href} items={[{ key: "all", label: "All", count: docs.length }, { key: "shared", label: "Shared", count: docs.filter((d) => d.sharedWithClient).length }, { key: "private", label: "Private", count: docs.filter((d) => !d.sharedWithClient).length }]} />
              {types.length > 1 && <LinkMenu label={type ? `Type: ${type}` : "All types"} items={[{ label: "All types", href: `/documents${qs({ view: view !== "all" && view, q })}`, current: !type }, ...types.map((t) => ({ label: t, href: `/documents${qs({ view: view !== "all" && view, q, type: t })}`, current: type === t }))]} />}
              <SearchBox id="doc-search" label="Search documents" q={q} keep={{ ...(view !== "all" ? { view } : {}), ...(type ? { type } : {}) }} clearHref={`/documents${qs({ view: view !== "all" && view, type })}`} />
            </div>} />
        </div>
        {shown.length > 0 ? (
          <div className={table.wrap}>
            <table className={`${table.table} min-w-[820px]`}>
              <thead className={table.head}><tr>{["Document", "Case", "Type", "Added", "Size", "Client can see", ""].map((h, i) => <th key={i} className={table.th}>{h || <span className="sr-only">Actions</span>}</th>)}</tr></thead>
              <tbody className={table.body}>
                {pageRows.map((d) => (
                  <tr key={d.id} className={table.row}>
                    <td className={table.td}>
                      <a href={`/api/documents/${d.id}`} target="_blank" rel="noopener" className="flex items-center gap-3 hover:underline">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted text-slate-600"><FileText size={16} aria-hidden /></span>
                        <span className="min-w-0"><span className="block max-w-[300px] whitespace-normal font-medium leading-snug line-clamp-2">{d.name}</span><span className="flex gap-1">{strings(d.tags).filter((t) => t.toLowerCase() !== (d.docType ?? "Document").toLowerCase()).slice(0, 2).map((t) => <Tag key={t}>{t}</Tag>)}</span></span>
                      </a>
                    </td>
                    <td className={table.td}><Link href={`/cases/${d.case.id}?tab=documents`} className="block max-w-[240px] whitespace-normal leading-snug line-clamp-2 hover:underline">{d.case.title}</Link><span className="text-[11px] text-slate-500">{d.case.client.name}</span></td>
                    <td className={`${table.td} text-slate-600`}>{d.docType ?? "Document"}</td>
                    <td className={`${table.td} text-slate-600`}>{fmtDate(isoDay(d.createdAt))}</td>
                    <td className={`${table.td} tabular-nums text-slate-600`}>{fmtSize(d.sizeBytes)}</td>
                    <td className={table.td}>{d.sharedWithClient ? <Badge tone="green" dot>Shared</Badge> : <Badge tone="slate" dot>Private</Badge>}</td>
                    <td className={`${table.td} text-right`}><DocumentActions id={d.id} name={d.name} shared={d.sharedWithClient} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pager page={page} size={SIZE} total={shown.length} hrefFor={(n) => `/documents${qs({ view: view !== "all" && view, q, type, page: n > 1 && String(n) })}`} />
          </div>
        ) : docs.length === 0 ? (
          <EmptyState icon={Upload} title="No documents yet" hint="Upload files from a case's Documents tab. They all show up here too." action={<Link href="/cases" className="text-sm font-medium text-accent-600 hover:underline">Go to cases</Link>} />
        ) : (
          <EmptyState compact icon={SearchX} title="No documents match" hint={needle ? `No file name, tag or text mentions “${q}”.` : "Nothing in this filter."} />
        )}
      </Card>
    </>
  );
}

export default function Page(props: { searchParams: Promise<{ q?: string; view?: string; type?: string; page?: string }> }) {
  return <Suspense fallback={<DocumentsSkeleton />}><DocumentsPage {...props} /></Suspense>;
}
