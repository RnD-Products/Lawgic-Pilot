"use client";
import { useTransition, useState } from "react";
import { updateTask, deleteTask } from "@/app/actions/cases";
import { Modal, ConfirmButton, btn, fieldBlock, toast } from "@/components/ui";

export type EditableTask = { id: string; text: string; due?: string; ownerId?: string };

/** Edit a task's text, due date and owner, or delete it. */
export default function TaskEditDialog({ task, team, onClose }: { task: EditableTask; team: { id: string; name: string }[]; onClose: () => void }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const save = (fd: FormData) => start(async () => {
    const r = await updateTask(task.id, fd);
    if (!r.ok) return setError(r.error);
    toast("Task updated"); onClose();
  });
  const remove = () => start(async () => {
    const r = await deleteTask(task.id);
    if (!r.ok) return setError(r.error);
    toast("Task deleted"); onClose();
  });
  return (
    <Modal onClose={onClose} labelledBy="edit-task" className="w-full max-w-md rounded-2xl bg-surface p-6">
      <h2 id="edit-task" className="text-lg font-semibold">Edit task</h2>
      <form action={save} className="mt-4 grid gap-3 text-sm">
        <label>Task<input name="text" required maxLength={300} defaultValue={task.text} className={fieldBlock} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label>Due<input name="due" type="date" defaultValue={task.due ?? ""} className={fieldBlock} /></label>
          <label>Owner<select name="ownerId" defaultValue={task.ownerId ?? ""} className={fieldBlock}>{team.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        </div>
        {error && <p className="text-rose-600" role="alert">{error}</p>}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <ConfirmButton onConfirm={remove} disabled={pending} confirmLabel="Delete task" className="text-sm text-rose-700 hover:underline">Delete</ConfirmButton>
          <div className="flex gap-2"><button type="button" onClick={onClose} className={btn.secondary}>Cancel</button><button disabled={pending} className={btn.primary}>{pending ? "Saving…" : "Save"}</button></div>
        </div>
      </form>
    </Modal>
  );
}
