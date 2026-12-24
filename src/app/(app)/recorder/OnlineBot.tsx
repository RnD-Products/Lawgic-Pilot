"use client";
import { useEffect, useRef, useState } from "react";
import { BOT_STEPS, meetingPlatform, type BotStatus } from "@/lib/demo/meeting-bot";
import { Card, Badge, DemoBadge, ConfirmButton, fieldBlock as field } from "@/components/ui";

type Bot = { id: string; url: string; platform: string; when: string; announce: boolean; status: BotStatus; title: string };
const NEXT: Partial<Record<BotStatus, BotStatus>> = { joining: "recording", recording: "processing", processing: "ready" };
const DELAY: Partial<Record<BotStatus, number>> = { joining: 2500, recording: 6000, processing: 3000 };

export const ANNOUNCEMENT = "Hi everyone, this is the Lawgic Pilot notetaker for {firm}. This call is being recorded and transcribed for the case file. If you do not agree, please say so now or leave the call.";

/** Online-call notetaker (demo): no bot actually joins; the status steps are simulated. */
export default function OnlineBot({ caseTitle, title, firm }: { caseTitle: string; title: string; firm: string }) {
  const [url, setUrl] = useState("");
  const [when, setWhen] = useState<"now" | "later">("now");
  const [at, setAt] = useState("");
  const [announce, setAnnounce] = useState(true);
  const [bots, setBots] = useState<Bot[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const platform = meetingPlatform(url.trim());

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const advance = (id: string, status: BotStatus) => {
    setBots((b) => b.map((x) => (x.id === id ? { ...x, status } : x)));
    const next = NEXT[status];
    if (next) timers.current.push(setTimeout(() => advance(id, next), DELAY[status]));
  };
  const add = () => {
    const id = crypto.randomUUID();
    const bot: Bot = { id, url: url.trim(), platform: platform!, when: when === "now" ? "Now" : new Date(at).toLocaleString(), announce, status: "scheduled", title };
    setBots((b) => [bot, ...b]);
    setUrl("");
    if (when === "now") timers.current.push(setTimeout(() => advance(id, "joining"), 800));
  };

  return (
    <Card className="lg:col-span-2">
      <div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">Online call notetaker</h2><DemoBadge label="Demo: simulated, no bot joins" /></div>
      <p className="mt-1 text-sm text-slate-500">Paste a Zoom, Google Meet or Microsoft Teams link. The notetaker joins, announces itself, records, and files the summary to <b>{caseTitle}</b>.</p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <label className="text-sm font-medium">Meeting link
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://zoom.us/j/123456789" className={field} inputMode="url" />
          </label>
          {url.trim() && <p className={`mt-1 text-xs ${platform ? "text-slate-700" : "text-rose-600"}`}>{platform ? `✓ ${platform} link` : "Not a Zoom, Meet or Teams link"}</p>}
          <div className="mt-3 flex gap-2 text-sm" role="radiogroup" aria-label="When">
            {(["now", "later"] as const).map((w) => (
              <button key={w} role="radio" aria-checked={when === w} onClick={() => setWhen(w)} className={`rounded-lg border px-3 py-1.5 ${when === w ? "border-brand-600 bg-brand-50 text-brand-700" : "border-line"}`}>{w === "now" ? "Join now" : "Schedule"}</button>
            ))}
          </div>
          {when === "later" && <label className="mt-3 block text-sm">Start time<input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} className={field} /></label>}
        </div>
        <div>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={announce} onChange={(e) => setAnnounce(e.target.checked)} className="mt-1" />
            <span><b>Consent announcement</b> — the notetaker says this when it joins and posts it in the meeting chat:</span></label>
          <blockquote className="mt-2 border-l-2 border-[#40ce82] pl-3 text-sm italic text-slate-700">&ldquo;{ANNOUNCEMENT.replace("{firm}", firm)}&rdquo;</blockquote>
          {!announce && <p className="mt-2 text-xs text-slate-700">Without the announcement you must get everyone&apos;s consent yourself before recording.</p>}
        </div>
      </div>
      <button disabled={!platform || (when === "later" && !at)} onClick={add} className="mt-4 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-ink disabled:opacity-40">
        {when === "now" ? "Send notetaker now" : "Schedule notetaker"}
      </button>

      {bots.length > 0 && (
        <ul className="mt-6 space-y-4">
          {bots.map((b) => {
            const idx = BOT_STEPS.findIndex((s) => s.key === b.status);
            return (
              <li key={b.id} className="rounded-xl border border-transparent bg-muted p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-medium">{b.title} · {b.platform}</span>
                  <span className="text-xs text-slate-500">{b.when}{b.announce ? " · announcement on" : " · no announcement"}</span>
                </div>
                <ol className="mt-3 grid grid-cols-5 gap-1" aria-label="Notetaker status">
                  {BOT_STEPS.map((s, i) => (
                    <li key={s.key} className="text-center text-[11px] sm:text-xs">
                      <div className={`h-1.5 rounded-full ${i < idx ? "bg-brand-600" : i === idx ? (b.status === "recording" ? "animate-pulse bg-rose-500" : "animate-pulse bg-brand-500") : "bg-slate-200"}`} />
                      <span className={`mt-1 block ${i === idx ? "font-semibold text-slate-900" : "text-slate-500"}`}>{s.label}</span>
                    </li>
                  ))}
                </ol>
                <p className="mt-2 text-sm text-slate-600" aria-live="polite">
                  {b.status === "scheduled" && (b.when === "Now" ? "Starting…" : `Will join at ${b.when}.`)}
                  {b.status === "joining" && "Joining the call and waiting to be admitted…"}
                  {b.status === "recording" && <><Badge tone="red">● Recording</Badge> {b.announce && "Consent announcement played."}</>}
                  {b.status === "processing" && "Call ended. Transcribing and drafting the summary…"}
                  {b.status === "ready" && <>Summary ready for review. <Badge tone="amber">Demo</Badge> In the live version it appears under the case&apos;s Meetings tab for approval.</>}
                </p>
                {b.status === "scheduled" && b.when !== "Now" && (
                  <span className="mt-2 block"><ConfirmButton confirmLabel="Cancel bot" onConfirm={() => setBots((all) => all.filter((x) => x.id !== b.id))}>Cancel</ConfirmButton></span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
