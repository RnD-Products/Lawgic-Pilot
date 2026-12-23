"use client";
import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { Check, Pencil } from "lucide-react";
import TaskEditDialog, { type EditableTask } from "@/components/TaskEditDialog";
import { toggleTask } from "@/app/actions/cases";
import { fmtDate, today } from "@/lib/format";
import { toast } from "@/components/ui";

export type TaskRow = { id: string; text: string; due?: string; done: boolean; owner: string; ownerId?: string; mine: boolean; caseId: string; caseTitle: string; source?: string };

/** Task rows with an instant checkbox (optimistic), and Undo in the confirmation. */
export default function TaskList({ rows, team = [], canEdit = false }: { rows: TaskRow[]; team?: { id: string; name: string }[]; canEdit?: boolean }) {
  const [, start] = useTransition();
  const [editing, setEditing] = useState<EditableTask>();
  const [items, setDone] = useOptimistic(rows, (s, { id, done }: { id: string; done: boolean }) => s.map((r) => (r.id === id ? { ...r, done } : r)));
  const t0 = today();
  const flip = (r: TaskRow, done: boolean) => start(async () => {
    setDone({ id: r.id, done });
    const res = await toggleTask(r.id, done);
    if (!res.ok) return toast(res.error, { tone: "error" });
    toast(done ? "Task done" : "Task reopened", done ? { action: { label: "Undo", run: () => flip(r, false) } } : {});
  });
  return (
    <>
    {editing && <TaskEditDialog task={editing} team={team} onClose={() => setEditing(undefined)} />}
    <ul className="divide-y divide-line border-t border-line">
      {items.map((r) => {
        const late = !r.done && r.due && r.due < t0;
        return (
          <li key={r.id} className="flex items-start gap-3 px-6 py-3.5 text-sm transition hover:bg-slate-50">
            <button type="button" role="checkbox" aria-checked={r.done} aria-label={`Mark "${r.text}" ${r.done ? "not done" : "done"}`} onClick={() => flip(r, !r.done)}
              className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition focus-visible:ring-2 focus-visible:ring-[#0c2426]/30 ${r.done ? "border-[#0c2426] bg-[#0c2426] text-white" : "border-slate-300 bg-white hover:border-[#0c2426]"}`}>
              {r.done && <Check size={13} strokeWidth={3} aria-hidden />}
            </button>
            <div className="min-w-0 flex-1 sm:flex sm:items-start sm:justify-between sm:gap-3">
             <div className="min-w-0">
              <p className={r.done ? "text-slate-400 line-through" : "font-medium"}>{r.text}</p>
              <p className="mt-0.5 text-xs text-slate-500"><Link href={`/cases/${r.caseId}?tab=tasks`} className="hover:underline">{r.caseTitle}</Link> · {r.owner}{r.source && r.source !== "manual" ? ` · from ${r.source}` : ""}</p>
             </div>
             {r.due && <span className={`mt-1.5 inline-block shrink-0 rounded-full px-2.5 py-1 text-xs sm:mt-0 ${late ? "bg-rose-50 font-medium text-rose-700" : "bg-muted text-slate-600"}`}>{late ? "Overdue · " : ""}{fmtDate(r.due)}</span>}
            </div>
            {canEdit && <button type="button" onClick={() => setEditing({ id: r.id, text: r.text, due: r.due, ownerId: r.ownerId })} aria-label={`Edit "${r.text}"`} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-muted hover:text-ink"><Pencil size={15} aria-hidden /></button>}
          </li>
        );
      })}
    </ul>
    </>
  );
}
