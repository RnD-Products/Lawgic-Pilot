import { Suspense } from "react";
import Link from "next/link";
import { Mic, ChevronRight, FileAudio, SearchX, Trash2 } from "lucide-react";
import { requirePermission, caseScope } from "@/lib/auth";
import { db, strings } from "@/lib/db";
import { fmtDate, fmtDuration, isoDay, daysFromToday } from "@/lib/format";
import { Card, PageHeader, Badge, SectionTitle, EmptyState, StatTile, ButtonLink, table } from "@/components/ui";
import { RecordingsSkeleton } from "@/components/skeletons";
import { FilterTabs, SearchBox, qs } from "@/components/ListControls";

type Seg = { text?: string };

async function RecordingsPage({ searchParams }: { searchParams: Promise<{ q?: string; view?: string; case?: string }> }) {
  const user = await requirePermission("recordings.view");
  const { q = "", view = "all", case: caseId } = await searchParams;
  const rows = await db.meeting.findMany({
    where: { deletedAt: null, case: caseScope(user), ...(caseId ? { caseId } : {}) },
    include: { case: { select: { id: true, title: true, client: { select: { name: true } } } } },
    orderBy: { createdAt: "desc" },
  });
  const needle = q.trim().toLowerCase();
  // Search covers the title, case, client, summary and every line of the transcript.
  const match = (m: (typeof rows)[number]) => !needle || [m.title, m.case.title, m.case.client.name, m.summary ?? "", ...(Array.isArray(m.transcript) ? (m.transcript as Seg[]).map((s) => s.text ?? "") : [])]
    .some((v) => v.toLowerCase().includes(needle));
  const counts = { all: rows.length, review: rows.filter((m) => m.state === "DRAFT").length, approved: rows.filter((m) => m.state === "APPROVED").length };
  const shown = rows.filter((m) => (view === "review" ? m.state === "DRAFT" : view === "approved" ? m.state === "APPROVED" : true)).filter(match);
  const minutes = Math.round(rows.reduce((s, m) => s + (m.durationSec ?? 0), 0) / 60);
  const thisWeek = rows.filter((m) => isoDay(m.createdAt) >= daysFromToday(-7)).length;
  const href = (v: string) => `/recordings${qs({ view: v !== "all" && v, q, case: caseId })}`;
  const caseTitle = caseId ? rows[0]?.case.title : undefined;

  return (
    <>
      <PageHeader title="Recordings" subtitle="Every client meeting you've recorded or uploaded, across all cases." action={<><ButtonLink href="/deleted" variant="secondary"><Trash2 size={16} aria-hidden />Recently deleted</ButtonLink><ButtonLink href="/recorder"><Mic size={16} aria-hidden />Record a meeting</ButtonLink></>} />
      <div className="mb-6 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile onCanvas label="Recordings" value={rows.length} hint="All cases" />
        <StatTile onCanvas label="Needs your review" value={counts.review} hint="Draft summaries" hintTone={counts.review ? "warn" : undefined} />
        <StatTile onCanvas label="This week" value={thisWeek} hint="Last 7 days" />
        <StatTile onCanvas label="Recorded time" value={`${minutes} min`} hint="Total length" />
      </div>
      <Card className="p-0">
        <div className="px-6 py-5">
          <SectionTitle className="mb-0" icon={FileAudio} title={caseTitle ? `Recordings for ${caseTitle}` : "All recordings"} subtitle={`${shown.length} of ${rows.length} shown${caseId ? " · " : ""}`}
            action={<div className="flex flex-wrap items-center gap-2">
              <FilterTabs label="Filter recordings" current={view} hrefFor={href} items={[{ key: "all", label: "All", count: counts.all }, { key: "review", label: "Needs review", count: counts.review }, { key: "approved", label: "Approved", count: counts.approved }]} />
              <SearchBox id="rec-search" label="Search titles and transcripts" q={q} keep={{ ...(view !== "all" ? { view } : {}), ...(caseId ? { case: caseId } : {}) }} clearHref={href(view)} className="w-64" />
            </div>} />
          {caseId && <Link href="/recordings" className="mt-2 inline-block text-xs font-medium text-accent-600 hover:underline">Show all cases</Link>}
        </div>
        {shown.length > 0 ? (
          <div className={table.wrap}>
            <table className={`${table.table} min-w-[760px]`}>
              <thead className={table.head}><tr>{["Recording", "Case", "Date", "Length", "Status", ""].map((h, i) => <th key={i} className={table.th}>{h || <span className="sr-only">Open</span>}</th>)}</tr></thead>
              <tbody className={table.body}>
                {shown.map((m) => (
                  <tr key={m.id} className={`${table.row} group`}>
                    <td className={table.td}>
                      <Link href={`/recordings/${m.id}`} className="flex items-center gap-3 after:absolute after:inset-0">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted text-slate-600"><Mic size={16} aria-hidden /></span>
                        <span className="min-w-0"><span className="block max-w-[280px] truncate font-medium">{m.title}</span><span className="text-[11px] text-slate-500">{m.audioKey ? "Audio + transcript" : "Transcript, no audio file"} · {m.mode === "online" ? "Online" : m.mode === "upload" ? "Uploaded" : "In person"}</span></span>
                      </Link>
                    </td>
                    <td className={table.td}><span className="block max-w-[260px] truncate">{m.case.title}</span><span className="text-[11px] text-slate-500">{m.case.client.name}</span></td>
                    <td className={`${table.td} text-slate-600`}>{fmtDate(isoDay(m.createdAt))}</td>
                    <td className={`${table.td} tabular-nums text-slate-600`}>{fmtDuration(m.durationSec)}</td>
                    <td className={table.td}><Badge tone={m.state === "APPROVED" ? "green" : "amber"} dot>{m.state === "APPROVED" ? "Approved" : "Needs review"}</Badge>{strings(m.consentNames).length > 0 && <span className="sr-only">, consent logged</span>}</td>
                    <td className={`${table.td} text-right`}><ChevronRight size={16} aria-hidden className="ml-auto text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-ink" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : rows.length === 0 ? (
          <EmptyState icon={Mic} title="No recordings yet" hint="Record a client meeting or upload a file. The audio, transcript and summary will be kept here and on the case." action={<ButtonLink href="/recorder">Record a meeting</ButtonLink>} />
        ) : (
          <EmptyState compact icon={SearchX} title="No recordings match" hint={needle ? <>Nothing mentions &ldquo;{q}&rdquo;. Try a client name or a word from the conversation.</> : "Nothing in this filter."} action={<ButtonLink href="/recordings" variant="secondary">Clear filters</ButtonLink>} />
        )}
      </Card>
      <p className="mt-4 text-xs text-slate-500">Recordings are kept with the case they belong to. Only your firm can play them. Deleting a recording removes the audio and transcript for everyone.</p>
    </>
  );
}

export default function Page(props: { searchParams: Promise<{ q?: string; view?: string; case?: string }> }) {
  return <Suspense fallback={<RecordingsSkeleton />}><RecordingsPage {...props} /></Suspense>;
}
