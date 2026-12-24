"use client";
import { useState, useTransition } from "react";
import { Gavel, CalendarClock, Plus, Pencil, CalendarDays } from "lucide-react";
import type { CaseView, EventView, HearingView } from "@/lib/types";
import { fmtDate, today } from "@/lib/format";
import { addEvent, updateEvent, deleteEvent, updateHearing, deleteHearing } from "@/app/actions/hearings";
import { Card, Badge, SourceBadge, EmptyState, ButtonLink, Modal, ConfirmButton, SectionTitle, btn, fieldBlock, toast } from "@/components/ui";

const KIND = { hearing: "Court date", deadline: "Deadline", meeting: "Meeting" } as Record<string, string>;
type Res = { ok: true } | { ok: false; error: string };

function EditDialog({ title, onClose, onSave, onDelete, deleteLabel, children }: {
  title: string; onClose: () => void; onSave: (fd: FormData) => Promise<Res>; onDelete?: () => Promise<Res>; deleteLabel?: string; children: React.ReactNode;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const run = (fn: () => Promise<Res>, done: string) => start(async () => { const r = await fn(); if (!r.ok) return setError(r.error); toast(done); onClose(); });
  return (
    <Modal onClose={onClose} labelledBy="edit-dialog" className="w-full max-w-md rounded-2xl bg-surface p-6">
      <h2 id="edit-dialog" className="text-lg font-semibold">{title}</h2>
      <form action={(fd) => run(() => onSave(fd), "Saved")} className="mt-4 grid gap-3 text-sm">
        {children}
        {error && <p className="text-rose-600" role="alert">{error}</p>}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          {onDelete ? <ConfirmButton onConfirm={() => run(onDelete, "Deleted")} disabled={pending} confirmLabel={deleteLabel ?? "Delete"} className="text-sm text-rose-700 hover:underline">Delete</ConfirmButton> : <span />}
          <div className="flex gap-2"><button type="button" onClick={onClose} className={btn.secondary}>Cancel</button><button disabled={pending} className={btn.primary}>{pending ? "Saving…" : "Save"}</button></div>
        </div>
      </form>
    </Modal>
  );
}

function EventFields({ e }: { e?: EventView }) {
  return (
    <>
      <label>Title<input name="title" required maxLength={200} defaultValue={e?.title ?? ""} placeholder="e.g. Status conference" className={fieldBlock} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label>Date<input name="date" type="date" required defaultValue={e?.date ?? ""} className={fieldBlock} /></label>
        <label>Type<select name="kind" defaultValue={e?.kind ?? "hearing"} className={fieldBlock}>{Object.entries(KIND).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      </div>
    </>
  );
}

/** Court dates on the case's calendar, then every hearing logged, each editable. */
export function Hearings({ c, canEdit }: { c: CaseView; canEdit: boolean }) {
  const [adding, setAdding] = useState(false);
  const [event, setEvent] = useState<EventView>();
  const [hearing, setHearing] = useState<HearingView>();
  const t0 = today();
  const upcoming = c.events.filter((e) => e.date >= t0);
  const edit = "grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-muted hover:text-ink";
  return (
    <div className="space-y-4">
      <Card>
        <SectionTitle icon={CalendarDays} title="Coming up" subtitle={upcoming.length ? `${upcoming.length} date${upcoming.length === 1 ? "" : "s"} on the calendar` : "Nothing scheduled"}
          action={canEdit ? <button type="button" onClick={() => setAdding(true)} className={btn.secondary}><Plus size={15} aria-hidden />Add date</button> : undefined} />
        {upcoming.length === 0 ? <p className="text-sm text-slate-500">Add court dates and deadlines so they show on your dashboard and the client&apos;s case page.</p> : (
          <ul className="divide-y divide-line">
            {upcoming.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="w-24 shrink-0 tabular-nums text-slate-600">{fmtDate(e.date)}</span>
                <span className="min-w-0 flex-1 truncate font-medium">{e.title}</span>
                <Badge>{KIND[e.kind] ?? e.kind}</Badge>
                {canEdit && <button type="button" onClick={() => setEvent(e)} aria-label={`Edit ${e.title}`} className={edit}><Pencil size={15} aria-hidden /></button>}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card>
        <SectionTitle icon={Gavel} title="Hearings" subtitle={`${c.hearings.length} hearing${c.hearings.length === 1 ? "" : "s"} logged`} className={c.hearings.length ? "" : "mb-5"}
          action={canEdit ? <ButtonLink href={`/hearings/new?case=${c.id}`}><Gavel size={15} aria-hidden />Add hearing update</ButtonLink> : undefined} />
        {c.hearings.length === 0 && <EmptyState icon={Gavel} title="No hearings logged yet" hint="Add the court's order or your notes after a hearing." />}
      </Card>
      {c.hearings.map((h) => (
        <Card key={h.id}>
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted text-ink"><Gavel size={17} aria-hidden /></span>
            <div className="min-w-0 flex-1"><h3 className="font-semibold leading-tight">{h.title}</h3><p className="mt-0.5 text-xs text-slate-500">{fmtDate(h.date)}{h.court && ` · ${h.court}`}</p></div>
            {canEdit && <button type="button" onClick={() => setHearing(h)} aria-label={`Edit ${h.title}`} className={edit}><Pencil size={15} aria-hidden /></button>}
          </div>
          <div className="mt-2 flex gap-2">{h.outcome && <Badge>{h.outcome}</Badge>}<SourceBadge source={h.source} label="Extraction" /></div>
          {h.summary && <p className="mt-3 text-sm text-slate-600">{h.summary}</p>}
          {h.courtAsks.length > 0 && <ul className="mt-3 space-y-1.5 text-sm text-slate-700">{h.courtAsks.map((a) => <li key={a} className="flex gap-2"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ink" />{a}</li>)}</ul>}
          {h.nextDate && <p className="mt-4 inline-flex items-center gap-2 rounded-lg bg-muted px-3 py-1.5 text-sm"><CalendarClock size={15} aria-hidden />Next date: <b className="font-semibold">{fmtDate(h.nextDate)}</b></p>}
        </Card>
      ))}

      {adding && <EditDialog title="Add a date" onClose={() => setAdding(false)} onSave={(fd) => addEvent(c.id, fd)}><EventFields /></EditDialog>}
      {event && <EditDialog title="Edit date" onClose={() => setEvent(undefined)} onSave={(fd) => updateEvent(event.id, fd)} onDelete={() => deleteEvent(event.id)} deleteLabel="Delete date"><EventFields e={event} /></EditDialog>}
      {hearing && (
        <EditDialog title="Edit hearing" onClose={() => setHearing(undefined)} onSave={(fd) => updateHearing(hearing.id, fd)} onDelete={() => deleteHearing(hearing.id)} deleteLabel="Delete hearing">
          <label>Title<input name="title" required maxLength={200} defaultValue={hearing.title} className={fieldBlock} /></label>
          <div className="grid grid-cols-2 gap-3">
            <label>Date<input name="date" type="date" required defaultValue={hearing.date} className={fieldBlock} /></label>
            <label>Outcome<input name="outcome" maxLength={200} defaultValue={hearing.outcome ?? ""} className={fieldBlock} /></label>
          </div>
          <label>Notes<textarea name="summary" rows={4} maxLength={5000} defaultValue={hearing.summary ?? ""} className={`${fieldBlock} h-auto py-2.5`} /></label>
        </EditDialog>
      )}
    </div>
  );
}
