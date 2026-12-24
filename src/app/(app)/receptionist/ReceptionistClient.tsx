"use client";
import { Phone, MessageCircle, MessageSquareText, Play, type LucideIcon } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { RECEPTION_LOG, VOICES, DEFAULT_SCRIPT, type ReceptionLog } from "@/lib/demo/receptionist";
import { conflictCheck } from "@/lib/demo/intake";
import { MessagesSquare, UserCheck, CalendarCheck, Moon } from "lucide-react";
import { Card, PageHeader, Badge, Stat, DemoBadge, Tabs, ChipToggle, btn } from "@/components/ui";

const toggleIn = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

type CaseLite = { id: string; title: string; client: string };
const TABS = ["Activity", "Leads", "Consultations", "Settings"] as const;
const CH_ICON: Record<ReceptionLog["channel"], LucideIcon> = { Call: Phone, Chat: MessageCircle, SMS: MessageSquareText };
const STATUS_TONE: Record<ReceptionLog["status"], string> = { Qualified: "green", "Needs review": "amber", "Not a fit": "slate" };
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function conflictFor(l: ReceptionLog, cases: CaseLite[]) {
  if (!l.otherParty) return { label: "Not needed", tone: "slate" };
  const m = conflictCheck({ id: l.id, name: l.name, email: "", area: l.area, received: "", otherParty: l.otherParty, summary: "", status: "New" }, cases);
  if (!m.length) return { label: "Clear", tone: "green" };
  return m.some((x) => x.strength === "Exact" && x.relation === "Existing client") ? { label: "Conflict — client of firm", tone: "red" } : { label: `Possible match (${m[0].caseTitle})`, tone: "amber" };
}

export default function ReceptionistClient({ firm, areas, cases }: { firm: string; areas: string[]; cases: CaseLite[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Activity");
  const [open, setOpen] = useState<string>();
  const [log, setLog] = useState(RECEPTION_LOG);
  const leads = log.filter((l) => l.status !== "Not a fit").sort((a, b) => b.score - a.score);
  const booked = log.filter((l) => l.booked);

  return (
    <>
      <PageHeader title="AI receptionist" subtitle="Answers calls and chats 24/7, screens new matters, runs conflict checks and books consultations." action={<DemoBadge label="Demo: no phone line connected" />} />
      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat icon={MessagesSquare} label="Conversations (7 days)" value={String(log.length)} />
        <Stat icon={UserCheck} label="Qualified leads" value={String(log.filter((l) => l.status === "Qualified").length)} />
        <Stat icon={CalendarCheck} label="Consultations booked" value={String(booked.length)} />
        <Stat icon={Moon} label="After hours" value={`${Math.round((log.filter((l) => l.afterHours).length / log.length) * 100)}%`} />
      </div>
      <Tabs tabs={TABS} value={tab} onChange={setTab} label="Receptionist views" className="mb-3">

      {tab === "Activity" && (
        <Card className="p-0">
          <ul className="divide-y divide-line">
            {log.map((l) => (
              <li key={l.id} className="px-5 py-3 text-sm">
                <button onClick={() => setOpen(open === l.id ? undefined : l.id)} aria-expanded={open === l.id} className="flex w-full flex-wrap items-center gap-2 text-left">
                  {(() => { const I = CH_ICON[l.channel]; return <span role="img" aria-label={l.channel} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted text-slate-500"><I size={15} aria-hidden /></span>; })()}
                  <span className="min-w-0 flex-1"><span className="font-medium">{l.name}</span> <span className="text-xs text-slate-500">· {l.when}{l.afterHours && " · after hours"}</span>
                    <span className="block truncate text-slate-600">{l.summary}</span></span>
                  <Badge tone={STATUS_TONE[l.status]}>{l.status}</Badge>
                </button>
                {open === l.id && (
                  <div className="mt-3 ml-7 space-y-2 rounded-lg bg-muted p-3">
                    <p><b>Contact:</b> {l.contact} · <b>Length:</b> {l.duration} · <b>Matter:</b> {l.area}</p>
                    <p className="whitespace-pre-line text-slate-700">{`Assistant: Thank you for contacting ${firm}. How can I help?\n${l.name.split(" ")[0]}: ${l.summary}\nAssistant: Thank you. I've noted the details and a member of our team will follow up.`}</p>
                    <p className="text-xs text-slate-500">Transcript is a demo sample.</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {tab === "Leads" && (
        <div className="grid gap-4">
          {leads.map((l) => {
            const cf = conflictFor(l, cases);
            return (
              <Card key={l.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0"><h3 className="font-medium">{l.name} <span className="text-sm font-normal text-slate-500">· {l.area}</span></h3><p className="mt-1 text-sm text-slate-600">{l.summary}</p></div>
                  <div className="text-right"><span className="text-2xl font-semibold tabular-nums">{l.score}</span><span className="block text-xs text-slate-500">qualification score</span></div>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-slate-100"><div className={`h-1.5 rounded-full ${l.score >= 75 ? "bg-brand-600" : l.score >= 50 ? "bg-slate-400" : "bg-slate-400"}`} style={{ width: `${l.score}%` }} /></div>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-slate-500">Conflict check:</span><Badge tone={cf.tone}>{cf.label}</Badge>
                  {l.otherParty && <span className="text-xs text-slate-500">vs. {l.otherParty}</span>}
                  <span className="ml-auto flex gap-2">
                    {l.booked ? <Badge tone="blue">Booked {l.booked}</Badge> : <button onClick={() => setLog(log.map((x) => (x.id === l.id ? { ...x, booked: "Dec 23, 11:00 AM", status: "Qualified" } : x)))} className={btn.smallPrimary}>Book consultation</button>}
                    <Link href="/intake" className={btn.smallSecondary}>Open in intake</Link>
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {tab === "Consultations" && (
        <Card className="p-0">
          <ul className="divide-y divide-line">
            {booked.length === 0 && <li className="p-5 text-sm text-slate-500">No consultations booked.</li>}
            {booked.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                <span className="w-40 shrink-0 font-medium">{l.booked}</span>
                <span className="min-w-0 flex-1">{l.name}<span className="block text-xs text-slate-500">{l.area} · booked by {l.channel.toLowerCase()} · confirmation text sent (demo)</span></span>
                <Badge tone={conflictFor(l, cases).tone}>{conflictFor(l, cases).label}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {tab === "Settings" && <ReceptionSettings firm={firm} areas={areas} />}
      </Tabs>
    </>
  );
}

function ReceptionSettings({ firm, areas }: { firm: string; areas: string[] }) {
  const [afterHours, setAfterHours] = useState(true);
  const [days, setDays] = useState(DAYS.slice(0, 5));
  const [open, setOpen] = useState("09:00");
  const [close, setClose] = useState("17:30");
  const [voice, setVoice] = useState<string>(VOICES[0]);
  const [tone, setTone] = useState(40);
  const [script, setScript] = useState(DEFAULT_SCRIPT);
  const [accept, setAccept] = useState(areas);
  const [saved, setSaved] = useState(false);
  const toneLabel = tone < 34 ? "Formal" : tone < 67 ? "Professional & warm" : "Friendly & casual";
  const mark = () => setSaved(false);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <h2 className="font-semibold">Office hours & after hours</h2>
        <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label="Open days">{DAYS.map((d) => <ChipToggle key={d} on={days.includes(d)} onToggle={() => { setDays(toggleIn(days, d)); mark(); }} className="rounded-lg px-2.5 py-1 text-xs">{d}</ChipToggle>)}</div>
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          <label>Opens<input type="time" value={open} onChange={(e) => { setOpen(e.target.value); mark(); }} className="ml-2 rounded-lg border border-transparent bg-muted px-3.5 text-sm text-ink placeholder:text-slate-400 transition hover:border-line focus:border-accent-500 focus:bg-surface h-10" /></label>
          <label>Closes<input type="time" value={close} onChange={(e) => { setClose(e.target.value); mark(); }} className="ml-2 rounded-lg border border-transparent bg-muted px-3.5 text-sm text-ink placeholder:text-slate-400 transition hover:border-line focus:border-accent-500 focus:bg-surface h-10" /></label>
        </div>
        <label className="mt-4 flex items-start gap-2 text-sm"><input type="checkbox" checked={afterHours} onChange={(e) => { setAfterHours(e.target.checked); mark(); }} className="mt-1" />
          <span><b>Answer after hours</b><span className="block text-slate-500">Outside office hours the assistant screens the caller and books the next open slot. Urgent matters are texted to the on-call lawyer.</span></span></label>
        <h2 className="mt-6 font-semibold">Matters to accept</h2>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Matters to accept">{areas.map((a) => <ChipToggle key={a} variant="outline" on={accept.includes(a)} onToggle={() => { setAccept(toggleIn(accept, a)); mark(); }}>{a}</ChipToggle>)}</div>
        <p className="mt-2 text-xs text-slate-500">Anything else is politely referred out.</p>
      </Card>
      <Card>
        <h2 className="font-semibold">Voice & tone</h2>
        <label className="mt-3 block text-sm">Voice<select value={voice} onChange={(e) => { setVoice(e.target.value); mark(); }} className="mt-1 w-full rounded-lg border border-transparent bg-muted px-3.5 text-sm text-ink placeholder:text-slate-400 transition hover:border-line focus:border-accent-500 focus:bg-surface h-10">{VOICES.map((v) => <option key={v}>{v}</option>)}</select></label>
        <label className="mt-4 block text-sm">Tone: <b>{toneLabel}</b><input type="range" min={0} max={100} value={tone} onChange={(e) => { setTone(Number(e.target.value)); mark(); }} className="mt-2 w-full" /></label>
        <div className="mt-1 flex justify-between text-xs text-slate-500"><span>Formal</span><span>Casual</span></div>
        <button disabled title="Voice preview plays once a voice provider is connected" className="mt-4 rounded-full border border-line px-3 py-1.5 text-xs text-slate-500"><Play size={12} aria-hidden className="mr-1 inline" />Preview voice (demo)</button>
      </Card>
      <Card className="lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Call script</h2><button onClick={() => { setScript(DEFAULT_SCRIPT); mark(); }} className="text-xs text-brand-600">Reset to default</button></div>
        <textarea value={script} onChange={(e) => { setScript(e.target.value); mark(); }} rows={12} aria-label="Call script" className="mt-3 w-full rounded-lg border border-transparent bg-muted px-3.5 py-3 transition hover:border-line focus:border-accent-500 focus:bg-surface font-mono text-xs" />
        <p className="mt-1 text-xs text-slate-500">Greeting preview: “{script.match(/Greeting: "([^"]*)"/)?.[1]?.replace("{{firm.name}}", firm) ?? "—"}”</p>
        <div className="mt-3 flex items-center gap-3"><button onClick={() => setSaved(true)} className={btn.primary}>Save settings</button>{saved && <span className="text-sm text-slate-700" role="status">Saved for this session (demo)</span>}</div>
      </Card>
    </div>
  );
}
