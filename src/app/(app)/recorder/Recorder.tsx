"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { CaseOption } from "@/lib/types";
import { processMeeting, approveMeeting, type MeetingDraft } from "@/app/actions/meetings";
import { Users, Video, Upload, Mic, Square, ShieldCheck, ClipboardList, Check, Loader2 } from "lucide-react";
import { Card, PageHeader, Badge, AiNote, SourceBadge, SectionTitle, fieldBlock, labelText } from "@/components/ui";
import OnlineBot from "./OnlineBot";

type Phase = "setup" | "recording" | "processing" | "review" | "approved";
const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

export default function Recorder({ cases, region, lawyer, firm, demo }: { cases: CaseOption[]; region: string | null; lawyer: string; firm: string; demo: { ai: boolean; stt: boolean } }) {
  const params = useSearchParams();
  const initial = cases.find((c) => c.id === params.get("case"))?.id ?? cases[0]?.id ?? "";
  const [caseId, setCaseId] = useState(initial);
  const [title, setTitle] = useState("Client meeting");
  const [mode, setMode] = useState<"in-person" | "online" | "upload">("in-person");
  const [consent, setConsent] = useState(false);
  const [names, setNames] = useState(lawyer);
  const [file, setFile] = useState<File>();
  const [phase, setPhase] = useState<Phase>("setup");
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string>();
  const [error, setError] = useState<string>();
  const [draft, setDraft] = useState<MeetingDraft>();
  const [edit, setEdit] = useState({ summary: "", keyFacts: "", actionItems: "", clientUpdateDraft: "" });
  const [tasksMade, setTasksMade] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const caseTitle = cases.find((x) => x.id === caseId)?.title ?? "";

  async function submit(audio: Blob | File | undefined, durationSec: number) {
    setPhase("processing"); setError(undefined);
    const fd = new FormData();
    fd.set("caseId", caseId); fd.set("title", title); fd.set("mode", mode); fd.set("consent", String(consent));
    fd.set("consentNames", names); fd.set("durationSec", String(durationSec));
    if (audio) fd.set("audio", audio instanceof File ? audio : new File([audio], "meeting.webm", { type: audio.type || "audio/webm" }));
    const r = await processMeeting(fd);
    if (!r.ok) { setError(r.error); setPhase("setup"); return; }
    setDraft(r.draft);
    setEdit({ summary: r.draft.summary, keyFacts: r.draft.keyFacts.join("\n"), actionItems: r.draft.actionItems.join("\n"), clientUpdateDraft: r.draft.clientUpdateDraft });
    setPhase("review");
  }

  async function start() {
    setError(undefined);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const r = new MediaRecorder(stream);
      const began = Date.now();
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: r.mimeType });
        setAudioUrl(URL.createObjectURL(blob));
        void submit(blob, Math.round((Date.now() - began) / 1000));
      };
      r.start(); rec.current = r; setSeconds(0); setPhase("recording");
      timer.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch { setError("Microphone access was blocked. Allow the microphone in your browser, or upload a recording instead."); }
  }
  function stop() { if (timer.current) clearInterval(timer.current); rec.current?.stop(); }
  async function approve() {
    if (!draft) return;
    const r = await approveMeeting(draft.id, { summary: edit.summary, keyFacts: lines(edit.keyFacts), actionItems: lines(edit.actionItems), clientUpdateDraft: edit.clientUpdateDraft });
    if (!r.ok) return setError(r.error);
    setTasksMade(r.tasks ?? 0); setPhase("approved");
  }
  function reset() { setPhase("setup"); setDraft(undefined); setAudioUrl(undefined); setFile(undefined); setConsent(false); setError(undefined); }
  const mmss = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  if (!cases.length) return (<><PageHeader title="Record a client meeting" /><Card><p className="text-sm text-slate-500">Add an active case first. <Link href="/cases" className="text-brand-600">Go to cases →</Link></p></Card></>);

  return (
    <>
      <PageHeader title="Record a client meeting" subtitle="Recording, transcript and AI summary are filed to the case." />
      {(demo.ai || demo.stt) && phase !== "approved" && (
        <p className="mb-5 rounded-xl bg-surface px-4 py-2.5 text-sm text-slate-700">
          Demo mode: {[demo.stt && "transcripts are sample text (add DEEPGRAM_API_KEY)", demo.ai && "summaries are sample text (add ANTHROPIC_API_KEY)"].filter(Boolean).join("; ")}. Your audio is still saved to the case.
        </p>
      )}
      {phase === "setup" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <SectionTitle icon={ClipboardList} title="Meeting details" subtitle="Filed to the case you pick." />
            <label className={labelText}>Case
              <select value={caseId} onChange={(e) => setCaseId(e.target.value)} className={`${fieldBlock} font-normal`}>
                {cases.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
              </select>
            </label>
            <label className={`mt-4 block ${labelText}`}>Meeting title
              <input value={title} onChange={(e) => setTitle(e.target.value)} className={`${fieldBlock} font-normal`} />
            </label>
            <p className={`mt-5 ${labelText}`}>Meeting type</p>
            <div className="mt-2 grid gap-2 text-sm sm:grid-cols-3">
              {([["in-person", "In person", "Record on this device", Users], ["online", "Online call", "Send a notetaker", Video], ["upload", "Upload file", "Audio or video", Upload]] as const).map(([k, l, d, Icon]) => (
                <button key={k} onClick={() => setMode(k)} aria-pressed={mode === k} className={`flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition ${mode === k ? "border-brand-500 bg-brand-50/60 ring-2 ring-brand-100" : "border-line bg-muted hover:border-slate-300"}`}>
                  <span className="flex w-full items-center justify-between">
                    <span className={`grid h-8 w-8 place-items-center rounded-lg ${mode === k ? "bg-brand-600 text-white" : "bg-surface text-slate-500 ring-1 ring-line"}`}><Icon size={16} aria-hidden /></span>
                    {mode === k && <Check size={16} aria-hidden className="text-brand-600" />}
                  </span>
                  <span><span className="block font-medium">{l}</span><span className="text-xs text-slate-500">{d}</span></span>
                </button>
              ))}
            </div>
            {mode === "upload" && <input type="file" accept="audio/*,video/*" aria-label="Recording file" className="mt-3 text-sm" onChange={(e) => setFile(e.target.files?.[0])} />}
          </Card>
          <Card>
            <SectionTitle icon={ShieldCheck} title="Recording consent" subtitle="Read this to everyone in the meeting." />
            <blockquote className="mt-2 rounded-lg bg-muted p-3 text-sm italic text-slate-700">&ldquo;This meeting is being recorded and transcribed so we have an accurate record for your case. The recording is confidential and stored securely. Do you agree to be recorded?&rdquo;</blockquote>
            <label className="mt-4 block text-sm">People present (comma-separated)
              <input value={names} onChange={(e) => setNames(e.target.value)} className={fieldBlock} />
            </label>
            <label className={`mt-3 flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition ${consent ? "border-emerald-300 bg-muted" : "border-line bg-muted"}`}><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-emerald-600" /> Everyone present agreed to be recorded. Log consent with time and names.</label>
            {mode === "online" ? <p className="mt-5 rounded-lg bg-muted p-3 text-sm text-slate-600">For online calls, use the notetaker below. You can also record on this device with the call on speaker by switching to In person.</p>
              : mode === "upload"
              ? <button disabled={!consent || !file} onClick={() => submit(file, 0)} className="mt-5 w-full rounded-full bg-primary px-4 py-3 font-medium text-primary-ink disabled:opacity-40">Upload and summarize</button>
              : <button disabled={!consent} onClick={start} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 font-medium text-primary-ink transition hover:bg-primary-hover disabled:opacity-40"><Mic size={17} aria-hidden />Start recording</button>}
            {error && <p className="mt-3 text-sm text-rose-600" role="alert">{error}</p>}
            <p className="mt-3 text-xs text-slate-500">{region ? `${region}: ` : ""}Some US states require every participant&apos;s consent. Recording stays locked until consent is confirmed.</p>
          </Card>
          {mode === "online" && <OnlineBot caseTitle={caseTitle} title={title} firm={firm} />}
        </div>
      )}

      {phase === "recording" && (
        <Card className="text-center">
          <div className="relative mx-auto mt-6 grid h-24 w-24 place-items-center"><span className="absolute inset-0 animate-ping rounded-full bg-slate-200/40" /><span className="relative grid h-20 w-20 place-items-center rounded-full bg-rose-500 text-white shadow-pop"><Mic size={30} aria-hidden /></span></div>
          <p className="mt-4 font-mono text-3xl" aria-live="polite">{mmss}</p>
          <p className="text-sm text-slate-500">Recording for {caseTitle}</p>
          <button onClick={stop} className="mb-4 mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-medium text-primary-ink hover:bg-slate-800"><Square size={15} aria-hidden fill="currentColor" />Stop and summarize</button>
        </Card>
      )}

      {phase === "processing" && (
        <Card className="text-center"><p className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500" aria-live="polite"><Loader2 size={16} aria-hidden className="animate-spin text-brand-600" />Saving the recording, transcribing and drafting the summary…</p></Card>
      )}

      {phase === "review" && draft && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">AI summary (draft)</h2><Badge tone="amber">Needs your review</Badge></div>
            <div className="mt-2 flex gap-2"><SourceBadge source={draft.summarySource} label="Summary" /><SourceBadge source={draft.transcriptSource} label="Transcript" /></div>
            {audioUrl && <audio controls src={audioUrl} className="mt-4 w-full" />}
            <label className="mt-5 block text-sm font-medium">Summary<textarea value={edit.summary} onChange={(e) => setEdit({ ...edit, summary: e.target.value })} rows={4} className="mt-1 w-full rounded-lg border border-line bg-muted focus:border-brand-500 focus:bg-surface p-3 text-sm font-normal" /></label>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium">Key facts (one per line)<textarea value={edit.keyFacts} onChange={(e) => setEdit({ ...edit, keyFacts: e.target.value })} rows={4} className="mt-1 w-full rounded-lg border border-line bg-muted focus:border-brand-500 focus:bg-surface p-3 text-sm font-normal" /></label>
              <label className="text-sm font-medium">Action items → tasks (one per line)<textarea value={edit.actionItems} onChange={(e) => setEdit({ ...edit, actionItems: e.target.value })} rows={4} className="mt-1 w-full rounded-lg border border-line bg-muted focus:border-brand-500 focus:bg-surface p-3 text-sm font-normal" /></label>
            </div>
            <label className="mt-4 block text-sm font-medium">Draft update for the client<textarea value={edit.clientUpdateDraft} onChange={(e) => setEdit({ ...edit, clientUpdateDraft: e.target.value })} rows={3} className="mt-1 w-full rounded-lg border border-line bg-muted focus:border-brand-500 focus:bg-surface p-3 text-sm font-normal" /></label>
            <details className="mt-4 text-sm"><summary className="cursor-pointer text-slate-500">Transcript</summary>
              <ul className="mt-2 space-y-1">{draft.transcript.map((s, i) => <li key={i}><span className="font-mono text-xs text-slate-500">{Math.floor(s.start / 60)}:{String(Math.floor(s.start % 60)).padStart(2, "0")}</span> <b>{s.speaker}:</b> {s.text}</li>)}</ul>
            </details>
            <AiNote>Check every line against the recording before approving. Nothing is shared with the client until you approve the update separately.</AiNote>
            {error && <p className="mt-3 text-sm text-rose-600" role="alert">{error}</p>}
            <div className="mt-5 flex gap-2">
              <button onClick={approve} className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-ink">Approve & file to case</button>
              <button onClick={reset} className="rounded-full border border-line px-4 py-2 text-sm">Discard review, record another</button>
            </div>
          </Card>
          <Card>
            <h2 className="font-semibold">Filed to</h2>
            <p className="mt-2 text-sm">{caseTitle}</p>
            <p className="mt-4 text-sm text-slate-500">Consent: <Badge tone="green">Logged {new Date(draft.consentAt).toLocaleString()}</Badge></p>
            <p className="mt-4 text-sm text-slate-500">After approval, action items become tasks and the client update goes to the case for your approval.</p>
          </Card>
        </div>
      )}

      {phase === "approved" && (
        <Card>
          <h2 className="font-semibold">✓ Approved and filed to {caseTitle}</h2>
          <p className="mt-2 text-sm text-slate-600">{tasksMade} task{tasksMade === 1 ? "" : "s"} created. The client update is waiting for your approval on the case overview.</p>
          <div className="mt-4 flex gap-2">
            <Link href={`/cases/${caseId}`} className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-ink">Open case</Link>
            <button onClick={reset} className="rounded-full border border-line px-4 py-2 text-sm">Record another</button>
          </div>
        </Card>
      )}
    </>
  );
}
