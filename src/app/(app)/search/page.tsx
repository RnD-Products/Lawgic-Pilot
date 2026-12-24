import { Suspense } from "react";
import Link from "next/link";
import { Search, Briefcase, Users, FileText, Mic, Receipt, ListChecks, SearchX } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { caseScope, requireUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db, strings } from "@/lib/db";
import { fmtDate, isoDay, money } from "@/lib/format";
import { Card, PageHeader, EmptyState, field } from "@/components/ui";
import { SearchSkeleton } from "@/components/skeletons";
import { invoiceStatus } from "@/lib/queries";

type Hit = { href: string; title: string; detail: string; snippet?: string };

/** Short excerpt around the first match, so people see why a result came up. */
function snip(text: string, q: string) {
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return undefined;
  const a = Math.max(0, i - 50);
  return `${a > 0 ? "…" : ""}${text.slice(a, i + q.length + 70).trim()}${i + q.length + 70 < text.length ? "…" : ""}`;
}
function Mark({ text, q }: { text: string; q: string }) {
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return <>{text}</>;
  return <>{text.slice(0, i)}<mark className="rounded bg-[#40ce82]/35 px-0.5 text-ink">{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

async function Results({ q }: { q: string }) {
  const user = await requireUser();
  const n = q.trim().toLowerCase();
  const firmId = user.firm.id;
  const scope = caseScope(user);
  const restricted = "OR" in scope;
  const has = (...v: (string | null | undefined)[]) => v.some((x) => x?.toLowerCase().includes(n));
  const [cases, clients, docs, meetings, invoices, tasks] = await Promise.all([
    db.case.findMany({ where: scope, include: { client: true } }),
    db.client.findMany({ where: { firmId, ...(restricted ? { cases: { some: scope } } : {}) }, include: { cases: { select: { id: true } } } }),
    db.document.findMany({ where: { deletedAt: null, case: scope }, include: { case: { select: { id: true, title: true } } } }),
    can(user.role, "recordings.view") ? db.meeting.findMany({ where: { deletedAt: null, case: scope }, include: { case: { select: { title: true } } } }) : Promise.resolve([]),
    can(user.role, "billing.view") ? db.invoice.findMany({ where: { firmId, ...(restricted ? { case: scope } : {}) }, include: { client: true, case: { select: { title: true } } } }) : Promise.resolve([]),
    db.task.findMany({ where: { case: scope }, include: { case: { select: { id: true, title: true } } } }),
  ]);
  const groups: { label: string; icon: LucideIcon; hits: Hit[]; more?: string }[] = [
    { label: "Cases", icon: Briefcase, more: `/cases?q=${encodeURIComponent(q)}`, hits: cases.filter((c) => has(c.title, c.number, c.client.name, c.court, c.judge, c.practiceArea)).map((c) => ({ href: `/cases/${c.id}`, title: c.title, detail: `${c.client.name} · ${c.practiceArea}${c.number ? ` · ${c.number}` : ""}` })) },
    { label: "Clients", icon: Users, more: `/clients?q=${encodeURIComponent(q)}`, hits: clients.filter((c) => has(c.name, c.email, c.phone)).map((c) => ({ href: `/clients/${c.id}`, title: c.name, detail: `${c.cases.length} case${c.cases.length === 1 ? "" : "s"}${c.email ? ` · ${c.email}` : ""}` })) },
    { label: "Documents", icon: FileText, more: `/documents?q=${encodeURIComponent(q)}`, hits: docs.filter((d) => has(d.name, d.ocrText, ...strings(d.tags))).map((d) => ({ href: `/api/documents/${d.id}`, title: d.name, detail: `${d.case.title} · ${d.docType ?? "Document"}`, snippet: d.ocrText && !d.name.toLowerCase().includes(n) ? snip(d.ocrText, n) : undefined })) },
    { label: "Recordings", icon: Mic, more: `/recordings?q=${encodeURIComponent(q)}`, hits: meetings.map((m): Hit | null => {
      const lines = Array.isArray(m.transcript) ? (m.transcript as { text?: string }[]).map((s) => s.text ?? "").join(" ") : "";
      return has(m.title, m.summary, lines, m.case.title) ? { href: `/recordings/${m.id}`, title: m.title, detail: `${m.case.title} · ${fmtDate(isoDay(m.createdAt))}`, snippet: m.title.toLowerCase().includes(n) ? undefined : snip(`${m.summary ?? ""} ${lines}`, n) } : null;
    }).filter((x): x is Hit => x !== null) },
    { label: "Invoices", icon: Receipt, hits: invoices.filter((i) => has(i.number, i.client.name, i.description)).map((i) => ({ href: `/cases/${i.caseId}?tab=billing`, title: `${i.number} · ${money(i.amountCents / 100)}`, detail: `${invoiceStatus(i)} · ${i.client.name} · ${i.case.title}` })) },
    { label: "Tasks", icon: ListChecks, more: `/tasks?view=all&q=${encodeURIComponent(q)}`, hits: tasks.filter((t) => has(t.text)).map((t) => ({ href: `/cases/${t.case.id}?tab=tasks`, title: t.text, detail: `${t.case.title}${t.done ? " · done" : ""}` })) },
  ].filter((g) => g.hits.length);
  const total = groups.reduce((s, g) => s + g.hits.length, 0);
  if (!total) return <Card><EmptyState icon={SearchX} title={`Nothing found for “${q}”`} hint="Check the spelling, or try a client's name, a case number or a word from a document or conversation." /></Card>;
  return (
    <>
      <p className="mb-4 text-sm text-slate-500">{total} result{total === 1 ? "" : "s"} for <b className="text-ink">&ldquo;{q}&rdquo;</b></p>
      <nav aria-label="Jump to results" className="mb-5 flex flex-wrap gap-1.5">
        {groups.map((g) => <a key={g.label} href={`#${g.label}`} className="rounded-full bg-muted px-3 py-1 text-xs text-slate-600 hover:bg-slate-200">{g.label} <span className="text-slate-400">{g.hits.length}</span></a>)}
      </nav>
      <div className="space-y-5">
        {groups.map((g) => (
          <Card key={g.label} className="p-0">
            <h2 id={g.label} className="flex items-center justify-between px-6 pb-2 pt-5 text-sm font-semibold"><span className="flex items-center gap-2"><g.icon size={16} aria-hidden />{g.label}<span className="font-normal text-slate-500">{g.hits.length}</span></span>{g.more && g.hits.length > 5 && <Link href={g.more} className="text-xs font-medium text-accent-600 hover:underline">See all</Link>}</h2>
            <ul className="divide-y divide-line">
              {g.hits.slice(0, 5).map((h) => (
                <li key={h.href + h.title}><Link href={h.href} prefetch={h.href.startsWith("/api/") ? false : undefined} className="block px-6 py-3 text-sm transition hover:bg-slate-50">
                  <span className="block font-medium"><Mark text={h.title} q={n} /></span>
                  <span className="block text-xs text-slate-500">{h.detail}</span>
                  {h.snippet && <span className="mt-1 block text-[13px] text-slate-600"><Mark text={h.snippet} q={n} /></span>}
                </Link></li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}

async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  return (
    <>
      <PageHeader title="Search" />
      <form role="search" className="relative mb-6 max-w-2xl">
        <Search size={18} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
        <label htmlFor="search-page" className="sr-only">Search everything</label>
        <input id="search-page" name="q" type="search" defaultValue={q} autoFocus={!q} placeholder="Search cases, clients, documents, transcripts, invoices…" className={`${field} h-12 w-full rounded-full pl-12 text-base focus-visible:outline-none`} />
      </form>
      {q.trim().length >= 2 ? <Results q={q} /> : (
        <Card><EmptyState icon={Search} title="Search your whole workspace" hint="Type at least 2 letters. Search looks inside document text and meeting transcripts too." /></Card>
      )}
    </>
  );
}

export default function Page(props: { searchParams: Promise<{ q?: string }> }) {
  return <Suspense fallback={<SearchSkeleton />}><SearchPage {...props} /></Suspense>;
}
