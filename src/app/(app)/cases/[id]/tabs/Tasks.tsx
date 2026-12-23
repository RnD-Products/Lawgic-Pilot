"use client";
import { useRef, useState, useTransition } from "react";
import type { CaseView, TeamMember } from "@/lib/types";
import { fmtDate } from "@/lib/format";
import { addTask, toggleTask } from "@/app/actions/cases";
import { ListChecks, Plus, CheckCircle2, Circle, Pencil } from "lucide-react";
import TaskEditDialog, { type EditableTask } from "@/components/TaskEditDialog";
import { today } from "@/lib/format";
import { Card, Badge, SectionTitle, EmptyState, btn, field } from "@/components/ui";

export default function Tasks({ c, team, currentUserId }: { c: CaseView; team: TeamMember[]; currentUserId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const form = useRef<HTMLFormElement>(null);
  const [editing, setEditing] = useState<EditableTask>();
  const add = (fd: FormData) => start(async () => { const r = await addTask(c.id, fd); setError(r.ok ? undefined : r.error); if (r.ok) form.current?.reset(); });
  return (
    <Card>
      <SectionTitle icon={ListChecks} title="Tasks" subtitle={`${c.tasks.filter((t) => !t.done).length} open · ${c.tasks.filter((t) => t.done).length} done`} />
      <form ref={form} className="flex flex-wrap gap-2 rounded-xl bg-muted p-2" action={add}>
        <input name="text" required maxLength={300} placeholder="Add a task…" aria-label="Task" className={`${field} min-w-48 flex-1 bg-surface`} />
        <input name="due" type="date" aria-label="Due date" className={`${field} bg-surface`} />
        <select name="ownerId" defaultValue={currentUserId} aria-label="Owner" className={`${field} bg-surface`}>{team.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        <button disabled={pending} className={btn.primary}><Plus size={15} aria-hidden />Add</button>
      </form>
      {error && <p className="mt-2 text-sm text-rose-600" role="alert">{error}</p>}
      {editing && <TaskEditDialog task={editing} team={team} onClose={() => setEditing(undefined)} />}
      {c.tasks.length === 0 && <EmptyState compact icon={ListChecks} title="No tasks yet" hint="Add one above; action items from approved meetings land here too." />}
      <ul className="mt-3 divide-y divide-line">
        {c.tasks.map((t) => {
          const late = !t.done && t.due && t.due < today();
          return (
            <li key={t.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <button type="button" role="checkbox" aria-checked={t.done} disabled={pending} aria-label={`Mark "${t.text}" ${t.done ? "not done" : "done"}`}
                onClick={() => start(async () => { await toggleTask(t.id, !t.done); })} className="shrink-0 rounded-full text-slate-400 hover:text-brand-600 disabled:opacity-50">
                {t.done ? <CheckCircle2 size={19} className="text-emerald-500" aria-hidden /> : <Circle size={19} aria-hidden />}
              </button>
              <span className={`min-w-0 flex-1 ${t.done ? "text-slate-500 line-through" : "font-medium"}`}>{t.text}</span>
              {t.source && t.source !== "manual" && <Badge tone="violet">from {t.source}</Badge>}
              <span className="text-xs text-slate-500">{t.owner}</span>
              <Badge tone={late ? "red" : t.done ? "slate" : "blue"}>{fmtDate(t.due)}</Badge>
              <button type="button" onClick={() => setEditing({ id: t.id, text: t.text, due: t.due, ownerId: t.ownerId })} aria-label={`Edit "${t.text}"`} className={btn.icon}><Pencil size={15} aria-hidden /></button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
