"use client";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mic, Download, Pencil, Trash2, Briefcase, ShieldCheck, Search, Check, Loader2, FileText, ArrowLeft } from "lucide-react";
import { approveMeeting, deleteMeeting, renameMeeting } from "@/app/actions/meetings";
import { fmtDate } from "@/lib/format";
import { Card, Badge, SourceBadge, SectionTitle, EmptyState, AiNote, Menu, ConfirmDialog, toast, btn, field } from "@/components/ui";

type Line = { speaker: string; start: number; text: string };
export type RecordingData = {
  id: string; title: string; date: string; duration: string; mode: string; hasAudio: boolean;
  caseId: string; caseTitle: string; client: string; state: "DRAFT" | "APPROVED";
  consentAt?: string; consentNames: string[];
  summary: string; keyFacts: string[]; actionItems: string[]; clientUpdateDraft: string;
  summarySource: string; transcriptSource: string; transcript: Line[];
};
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** One recording: player, summary, and a transcript you can search and click to jump to that moment. */
export default function RecordingView({ r }: { r: RecordingData }) {
  const router = useRouter();
  const audio = useRef<HTMLAudioElement>(null);
  const [now, setNow] = useState(0);
  const [find, setFind] = useState("");
  const [title, setTitle] = useState(r.title);
  const [renaming, setRenaming] = useState(false);
  const [ask, setAsk] = useState<"delete" | "approve" | null>(null);
  const [saving, setSaving] = useState(false);
  const lines = useMemo(() => r.transcript.filter((l) => !find || l.text.toLowerCase().includes(find.toLowerCase()) || l.speaker.toLowerCase().includes(find.toLowerCase())), [r.transcript, find]);
  const active = r.transcript.reduce((a, l, i) => (l.start <= now ? i : a), -1);
  const seek = (t: number) => { if (!audio.current) return; audio.current.currentTime = t; void audio.current.play(); };
  const mark = (text: string) => {
    if (!find) return text;
    const i = text.toLowerCase().indexOf(find.toLowerCase());
    return i < 0 ? text : <>{text.slice(0, i)}<mark className="rounded bg-[#40ce82]/35 px-0.5 text-ink">{text.slice(i, i + find.length)}</mark>{text.slice(i + find.length)}</>;
  };
  const rename = async () => {
    if (title.trim() === r.title) return setRenaming(false);
    setSaving(true);
    const res = await renameMeeting(r.id, title);
    setSaving(false);
    if (!res.ok) return toast(res.error ?? "Could not rename", { tone: "error" });
    setRenaming(false); toast("Recording renamed"); router.refresh();
  };

  return (
    <>
      <h1 className="sr-only">{title}</h1>
      <Link href="/recordings" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-ink"><ArrowLeft size={15} aria-hidden />All recordings</Link>
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#0c2426] text-[#40ce82]"><Mic size={21} aria-hidden /></span>
            <div className="min-w-0">
              {renaming ? (
                <form onSubmit={(e) => { e.preventDefault(); void rename(); }} className="flex items-center gap-2">
                  <label htmlFor="rec-title" className="sr-only">Recording name</label>
                  <input id="rec-title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} onKeyDown={(e) => e.key === "Escape" && (setTitle(r.title), setRenaming(false))} className={`${field} w-72 max-w-full`} />
                  <button disabled={saving} className={btn.smallPrimary}>{saving ? <Loader2 size={13} aria-hidden className="animate-spin" /> : <Check size={13} aria-hidden />}Save</button>
                  <button type="button" onClick={() => { setTitle(r.title); setRenaming(false); }} className={btn.ghost}>Cancel</button>
                </form>
              ) : <p className="font-title text-2xl leading-tight">{title}</p>}
              <p className="mt-1 text-sm text-slate-500">{fmtDate(r.date)} · {r.duration} · {r.mode === "online" ? "Online call" : r.mode === "upload" ? "Uploaded file" : "In person"}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone={r.state === "APPROVED" ? "green" : "amber"} dot>{r.state === "APPROVED" ? "Summary approved" : "Summary needs your review"}</Badge>
                {r.consentAt && <Badge tone="green"><ShieldCheck size={12} aria-hidden className="mr-1 inline" /><span className="whitespace-normal">Consent logged</span><span className="hidden whitespace-normal sm:inline">{" "}{new Date(r.consentAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</span></Badge>}
                <SourceBadge source={r.summarySource} label="Summary" /><SourceBadge source={r.transcriptSource} label="Transcript" />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {r.state === "DRAFT" && <button type="button" onClick={() => setAsk("approve")} className={btn.primary}><Check size={16} aria-hidden />Approve summary</button>}
            <Link href={`/cases/${r.caseId}?tab=meetings`} className={btn.secondary}><Briefcase size={16} aria-hidden />Open case</Link>
            <Menu label="Recording actions" items={[
              { label: "Rename", icon: Pencil, onSelect: () => setRenaming(true) },
              { label: "Download audio", icon: Download, disabled: !r.hasAudio, onSelect: () => { const a = document.createElement("a"); a.href = `/api/meetings/${r.id}/audio?download=1`; a.download = ""; a.click(); } },
              "divider",
              { label: "Delete recording", icon: Trash2, danger: true, onSelect: () => setAsk("delete") },
            ]} />
          </div>
        </div>
        <div className={r.hasAudio ? "mt-5 rounded-2xl bg-muted p-4" : "mt-5 border-t border-line pt-4"}>
          {r.hasAudio
            ? <audio ref={audio} controls preload="metadata" src={`/api/meetings/${r.id}/audio`} onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)} aria-label={`Recording: ${title}`} className="w-full" />
            : <p className="flex items-center gap-2 text-sm text-slate-600"><FileText size={16} aria-hidden />No audio file is stored for this meeting. The summary and transcript were added from notes.</p>}
        </div>
        <p className="mt-3 text-sm text-slate-500">Filed to <Link href={`/cases/${r.caseId}`} className="font-medium text-ink hover:underline">{r.caseTitle}</Link> · Client {r.client}</p>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-5 [&>*]:min-w-0">
        <Card className="lg:col-span-2">
          <SectionTitle title="Summary" subtitle={r.state === "APPROVED" ? "Approved by your team" : "AI draft. Check it against the recording."} />
          <p className="text-sm leading-relaxed text-slate-700">{r.summary || "No summary yet."}</p>
          {r.keyFacts.length > 0 && <><h3 className="mt-5 text-xs font-medium uppercase tracking-wide text-slate-500">Key facts</h3><ul className="mt-2 space-y-1.5 text-sm">{r.keyFacts.map((f) => <li key={f} className="flex gap-2"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0c2426]" />{f}</li>)}</ul></>}
          {r.actionItems.length > 0 && <><h3 className="mt-5 text-xs font-medium uppercase tracking-wide text-slate-500">Action items</h3><ul className="mt-2 space-y-1.5 text-sm">{r.actionItems.map((f) => <li key={f} className="flex gap-2"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#40ce82]" />{f}</li>)}</ul></>}
          {r.state === "DRAFT" && <AiNote>Approving turns action items into tasks and drafts a client update for you to check.</AiNote>}
        </Card>
        <Card className="lg:col-span-3">
          <SectionTitle title="Transcript" subtitle={r.hasAudio ? "Click a line to play from that moment." : `${r.transcript.length} lines`} action={r.transcript.length > 0 && (
            <div className="relative">
              <Search size={15} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <label htmlFor="find-line" className="sr-only">Find in transcript</label>
              <input id="find-line" type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find in transcript…" className={`${field} w-56 rounded-full pl-9`} />
            </div>
          )} />
          {r.transcript.length === 0 ? <EmptyState compact icon={FileText} title="No transcript" hint="Transcripts appear once speech-to-text is connected." />
            : lines.length === 0 ? <p className="py-6 text-center text-sm text-slate-500">No line mentions &ldquo;{find}&rdquo;.</p>
            : (
              <ol className="max-h-[520px] space-y-0.5 overflow-y-auto pr-1">
                {lines.map((l) => {
                  const i = r.transcript.indexOf(l);
                  return (
                    <li key={i}>
                      <button type="button" disabled={!r.hasAudio} onClick={() => seek(l.start)} aria-current={i === active ? "true" : undefined}
                        className={`grid w-full grid-cols-[52px_1fr] gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition enabled:hover:bg-muted disabled:cursor-default ${i === active ? "bg-[#40ce82]/15" : ""}`}>
                        <span className="pt-0.5 font-mono text-xs tabular-nums text-slate-500">{clock(l.start)}</span>
                        <span><b className="font-medium">{l.speaker}</b><span className="block text-slate-700">{mark(l.text)}</span></span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
        </Card>
      </div>

      {ask === "delete" && <ConfirmDialog danger title="Delete this recording?" confirmLabel="Delete recording" onClose={() => setAsk(null)}
        body={<>The audio, transcript and summary for &ldquo;{title}&rdquo; are removed for everyone in your firm. Tasks already created from it stay. You can restore it from Recently deleted for 30 days.</>}
        onConfirm={async () => { const res = await deleteMeeting(r.id); if (res.ok) { toast("Recording deleted"); router.push("/recordings"); } return res; }} />}
      {ask === "approve" && <ConfirmDialog title="Approve this summary?" confirmLabel="Approve and file" onClose={() => setAsk(null)}
        body={`${r.actionItems.length} action item${r.actionItems.length === 1 ? "" : "s"} become tasks on the case, and a client update is drafted for you to review before anything is shared.`}
        onConfirm={async () => { const res = await approveMeeting(r.id, { summary: r.summary, keyFacts: r.keyFacts, actionItems: r.actionItems, clientUpdateDraft: r.clientUpdateDraft }); if (res.ok) { toast("Summary approved"); router.refresh(); } return res; }} />}
    </>
  );
}
