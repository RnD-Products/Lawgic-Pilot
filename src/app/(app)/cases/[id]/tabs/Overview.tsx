"use client";
import { useState, useTransition } from "react";
import type { CaseView } from "@/lib/types";
import { Check, Milestone, MessageSquareText, History, FileText, Mic, Gavel, Receipt, FolderOpen, type LucideIcon } from "lucide-react";
import { stagesFor, fmtDate, money, today } from "@/lib/format";
import { approveClientUpdate, updateStage } from "@/app/actions/cases";
import { Card, Badge, SectionTitle, EmptyState, StatusMessage, btn, field, type Msg } from "@/components/ui";

export default function Overview({ c }: { c: CaseView }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Msg>();
  const stages = stagesFor(c.area);
  const stageIdx = stages.indexOf(c.stage as (typeof stages)[number]);
  const drafts = c.updates.filter((u) => !u.approved);
  const approved = c.updates.filter((u) => u.approved);
  const changeStage = (stage: string) => start(async () => {
    const r = await updateStage(c.id, stage);
    setMsg(r.ok ? { ok: true, text: `Stage changed to ${stage}` } : { ok: false, text: r.error });
  });

  return (
    <div className="space-y-6">
      <Card>
        <SectionTitle icon={Milestone} title="Stage" subtitle={`Step ${stageIdx + 1} of ${stages.length}`} action={
          <select aria-label="Change stage" value={c.stage} disabled={pending} onChange={(e) => changeStage(e.target.value)} className={field}>
            {stages.map((s) => <option key={s}>{s}</option>)}
          </select>} />
        <ol className="grid gap-2 sm:flex sm:gap-0" aria-label="Case stages">
          {stages.map((s, i) => (
            <li key={s} aria-current={i === stageIdx ? "step" : undefined} className="flex flex-1 items-center gap-2 sm:flex-col sm:items-start sm:gap-2">
              <div className="flex items-center sm:w-full">
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${i < stageIdx ? "bg-brand-600 text-white" : i === stageIdx ? "bg-accent-500 text-white ring-4 ring-accent-100" : "bg-muted text-slate-500 ring-1 ring-line"}`}>
                  {i < stageIdx ? <Check size={13} aria-hidden /> : i + 1}
                </span>
                {i < stages.length - 1 && <span aria-hidden className={`mx-2 hidden h-0.5 flex-1 rounded-full sm:block ${i < stageIdx ? "bg-brand-600" : "bg-line"}`} />}
              </div>
              <span className={`text-xs ${i === stageIdx ? "font-semibold text-ink" : "text-slate-500"}`}>{s}</span>
            </li>
          ))}
        </ol>
        <StatusMessage msg={msg} className="mt-3 text-sm" />
      </Card>
      {drafts.length > 0 && (
        <Card>
          <SectionTitle icon={MessageSquareText} title="Client updates waiting for your approval" subtitle="Drafted from meetings and hearings. Edit, then approve." />
          <div className="space-y-4">{drafts.map((u) => <DraftUpdate key={u.id} id={u.id} text={u.text} />)}</div>
        </Card>
      )}
      <Card>
        <SectionTitle icon={MessageSquareText} title="Client updates" subtitle={`${approved.length} approved`} />
        {approved.length === 0 && <EmptyState compact icon={MessageSquareText} title="No updates yet" hint="Approved meeting and hearing summaries for the client appear here." />}
        <ol className="relative space-y-5 border-l border-line pl-5">
          {approved.map((u) => (
            <li key={u.id} className="relative text-sm">
              <span aria-hidden className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full bg-brand-500 ring-4 ring-surface" />
              <div className="flex items-center gap-2"><span className="text-xs font-medium text-slate-500">{fmtDate(u.date)}</span>{u.shared ? <Badge tone="green">Shared with client</Badge> : <Badge>Internal</Badge>}</div>
              <p className="mt-1 text-slate-700">{u.text}</p>
            </li>
          ))}
        </ol>
      </Card>
      <Activity c={c} />
    </div>
  );
}

type Event = { key: string; date: string; icon: LucideIcon; text: string; detail?: string };
const clip = (t: string) => (t.length > 120 ? t.slice(0, 117) + "…" : t);

/** Everything that happened on the case, newest first: case opened, documents, meetings, hearings, updates, invoices. */
function Activity({ c }: { c: CaseView }) {
  const [all, setAll] = useState(false);
  const events: Event[] = [
    { key: "open", date: c.opened, icon: FolderOpen, text: "Case opened", detail: `${c.area} · lead ${c.lead}` },
    ...c.docs.map((d) => ({ key: "d" + d.id, date: d.uploaded, icon: FileText, text: "Document added: " + d.name, detail: d.sharedWithClient ? "Shared with the client" : undefined })),
    ...c.meetings.map((m) => ({ key: "m" + m.id, date: m.date, icon: Mic, text: "Meeting recorded: " + m.title, detail: m.duration + (m.state === "APPROVED" ? " · summary approved" : " · summary waiting for review") })),
    ...c.hearings.map((h) => ({ key: "h" + h.id, date: h.date, icon: Gavel, text: "Hearing: " + h.title, detail: h.outcome })),
    ...c.updates.filter((u) => u.approved).map((u) => ({ key: "u" + u.id, date: u.date, icon: MessageSquareText, text: u.shared ? "Update shared with the client" : "Internal update approved", detail: clip(u.text) })),
    ...c.invoices.filter((i) => i.status !== "Draft").map((i) => ({ key: "i" + i.id, date: i.issued ?? c.opened, icon: Receipt, text: `Invoice ${i.number} sent`, detail: money(i.amount) })),
    ...c.invoices.filter((i) => i.paidOn).map((i) => ({ key: "p" + i.id, date: i.paidOn as string, icon: Receipt, text: `Invoice ${i.number} paid`, detail: money(i.amount) })),
  ].filter((e) => e.date && e.date.slice(0, 10) <= today()).sort((a, b) => b.date.localeCompare(a.date));
  const shown = all ? events : events.slice(0, 8);
  return (
    <Card>
      <SectionTitle icon={History} title="Activity" subtitle={`${events.length} events on this case`} />
      <ol className="relative ml-3 space-y-5 border-l border-line pl-6">
        {shown.map((e) => (
          <li key={e.key} className="relative">
            <span aria-hidden className="absolute -left-[37px] top-0 grid h-6 w-6 place-items-center rounded-full bg-muted text-slate-600 ring-4 ring-surface"><e.icon size={12} /></span>
            <p className="text-sm font-medium">{e.text}</p>
            <p className="text-xs text-slate-500">{fmtDate(e.date.slice(0, 10))}{e.detail ? " · " + e.detail : ""}</p>
          </li>
        ))}
      </ol>
      {events.length > 8 && <button type="button" onClick={() => setAll(!all)} className={"mt-4 " + btn.ghost}>{all ? "Show less" : `Show all ${events.length}`}</button>}
    </Card>
  );
}


function DraftUpdate({ id, text }: { id: string; text: string }) {
  const [value, setValue] = useState(text);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const approve = (share: boolean) => start(async () => { const r = await approveClientUpdate(id, value, share); setError(r.ok ? undefined : r.error); });
  return (
    <div>
      <textarea aria-label="Draft client update" value={value} onChange={(e) => setValue(e.target.value)} rows={3} className={`${field} w-full p-3`} />
      <div className="mt-2 flex flex-wrap gap-2">
        <button disabled={pending} onClick={() => approve(true)} className={btn.primary}>Approve & share with client</button>
        <button disabled={pending} onClick={() => approve(false)} className={btn.secondary}>Approve, keep internal</button>
      </div>
      {error && <p className="mt-2 text-sm text-rose-600" role="alert">{error}</p>}
    </div>
  );
}
