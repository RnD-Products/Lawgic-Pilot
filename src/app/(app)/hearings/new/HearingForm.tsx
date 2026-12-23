"use client";
import { Paperclip, Camera, Sparkles, Gavel } from "lucide-react";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { CaseOption } from "@/lib/types";
import { today } from "@/lib/format";
import { previewHearing, saveHearing } from "@/app/actions/hearings";
import type { HearingResult } from "@/lib/ai";
import { Card, PageHeader, AiNote, SourceBadge, SectionTitle, EmptyState, fieldBlock } from "@/components/ui";

const SAMPLE = "Hearing on plaintiff's motion to compel further responses. Court heard argument from both sides. Motion granted in part. Defendant shall serve verified further responses to Interrogatories 4-9 within 20 days. Plaintiff's request for sanctions denied. Matter continued to January 15, 2027 for status on compliance.";
const field = fieldBlock;

export default function HearingForm({ cases, ai }: { cases: CaseOption[]; ai: boolean }) {
  const params = useSearchParams();
  const [caseId, setCaseId] = useState(cases.find((c) => c.id === params.get("case"))?.id ?? cases[0]?.id ?? "");
  const [date, setDate] = useState(today());
  const [title, setTitle] = useState("Hearing");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File>();
  const [result, setResult] = useState<HearingResult>();
  const [asks, setAsks] = useState("");
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const c = cases.find((x) => x.id === caseId);

  async function onFile(f?: File) {
    setFile(f);
    if (f && (f.type.startsWith("text/") || f.name.endsWith(".txt"))) setText(await f.text());
  }

  if (!cases.length) return (<><PageHeader title="Hearing update" /><Card><p className="text-sm text-slate-500">Add an active case first. <Link href="/cases" className="text-brand-600">Go to cases →</Link></p></Card></>);

  return (
    <>
      <PageHeader title="Hearing update" subtitle="Upload the order or transcript, or paste your notes. We pull out the outcome, next date and what the court asked for." />
      {!ai && <p className="mb-4 rounded-lg bg-muted px-3 py-2 text-sm text-slate-700">Automatic reading isn&apos;t turned on for your firm, so dates and outcomes are picked out with simple rules. Check them before saving.</p>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <label>Case<select value={caseId} onChange={(e) => setCaseId(e.target.value)} className={field}>{cases.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
            <label>Hearing date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={field} /></label>
            <label className="col-span-2">Hearing title<input value={title} onChange={(e) => setTitle(e.target.value)} className={field} /></label>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <label className="cursor-pointer rounded-full border border-line inline-flex items-center gap-1.5 px-3 py-2 hover:bg-muted"><Paperclip size={14} aria-hidden />Attach order / transcript<input type="file" accept=".pdf,.doc,.docx,.txt" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} /></label>
            <label className="cursor-pointer rounded-full border border-line inline-flex items-center gap-1.5 px-3 py-2 hover:bg-muted"><Camera size={14} aria-hidden />Photo of order<input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} /></label>
            <button onClick={() => setText(SAMPLE)} className="rounded-full border border-line px-3 py-2">Use sample text</button>
          </div>
          {file && <p className="mt-2 text-xs text-slate-500">Attached: {file.name} (saved with the hearing{file.type.startsWith("text/") ? "" : "; paste the key text below so it can be read"})</p>}
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={9} aria-label="Hearing text" placeholder="Paste the minute order, transcript excerpt or your notes…" className="mt-4 w-full rounded-lg border border-line bg-muted focus:border-brand-500 focus:bg-surface p-3 text-sm" />
          <button disabled={!text.trim() || pending} onClick={() => start(async () => {
            const r = await previewHearing(text, date);
            if (!r.ok) return setError(r.error);
            setError(undefined); setSaved(false); setResult(r.result); setAsks(r.result.courtAsks.join("\n"));
          })} className="mt-3 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-ink disabled:opacity-40">{pending && !result ? "Reading…" : <><Sparkles size={14} aria-hidden className="mr-1.5 inline" />Summarize hearing</>}</button>
          {error && <p className="mt-2 text-sm text-rose-600" role="alert">{error}</p>}
        </Card>

        <Card>
          <SectionTitle className="mb-0" icon={Gavel} title="Result" subtitle="Check and edit before saving to the case." />
          {!result && <EmptyState compact icon={Sparkles} title="Nothing summarized yet" hint="Paste the order or notes, then press Summarize hearing. The outcome, next date and the court's asks appear here." />}
          {result && (
            <div className="mt-3 space-y-3 text-sm">
              <SourceBadge source={result.source} label="Extraction" />
              <label className="block">Outcome<input value={result.outcome} onChange={(e) => setResult({ ...result, outcome: e.target.value })} className={field} /></label>
              <label className="block">Summary<textarea value={result.summary} onChange={(e) => setResult({ ...result, summary: e.target.value })} rows={3} placeholder="Optional" className={field} /></label>
              <label className="block">Next court date<input type="date" value={result.nextDate ?? ""} onChange={(e) => setResult({ ...result, nextDate: e.target.value || null })} className={field} />
                {!result.nextDate && <span className="text-xs text-slate-500">Not found — add it manually if there is one.</span>}</label>
              <label className="block">What the court asked for (one per line → tasks)<textarea value={asks} onChange={(e) => setAsks(e.target.value)} rows={4} className={field} /></label>
              <AiNote>Check before saving. Saving files the hearing to the case, adds the next date to the calendar, turns the court&apos;s instructions into tasks and drafts a client update for your approval.</AiNote>
              <button disabled={pending || saved} onClick={() => start(async () => {
                const fd = new FormData(); if (file) fd.set("file", file);
                const r = await saveHearing({
                  caseId, date, title, text, outcome: result.outcome, summary: result.summary, nextDate: result.nextDate,
                  courtAsks: asks.split("\n").map((s) => s.trim()).filter(Boolean), source: result.source,
                }, fd);
                if (!r.ok) return setError(r.error);
                setSaved(true);
              })} className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-ink disabled:opacity-60">{saved ? `✓ Saved to ${c?.title}` : "Approve & save"}</button>
              {saved && <Link href={`/cases/${caseId}`} className="ml-3 text-brand-600">Open case →</Link>}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
