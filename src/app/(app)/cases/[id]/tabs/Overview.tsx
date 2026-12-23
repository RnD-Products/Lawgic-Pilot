"use client";
import { useState, useTransition } from "react";
import type { CaseView } from "@/lib/types";
import { Check, Milestone, MessageSquareText, Sparkles } from "lucide-react";
import { stagesFor, fmtDate } from "@/lib/format";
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
              <div className="flex w-full items-center">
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
      <Card>
        <SectionTitle className="mb-2" icon={Sparkles} title="Case brief" />
        <p className="text-sm text-slate-600">For the case brief, timeline and evidence gaps, open <b className="font-medium">AI Prep</b>. Meeting and hearing summaries are in their own tabs.</p>
      </Card>
    </div>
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
