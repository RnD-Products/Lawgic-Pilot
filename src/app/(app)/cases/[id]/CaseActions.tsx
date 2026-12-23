"use client";
import { useState } from "react";
import { Pencil, PauseCircle, Archive, RotateCcw, MoreHorizontal } from "lucide-react";
import { updateCase, setCaseStatus } from "@/app/actions/cases";
import type { CaseView } from "@/lib/types";
import { Menu, Modal, ConfirmDialog, toast, btn, fieldBlock, labelText } from "@/components/ui";

const OUTCOMES = [["WON", "Won"], ["SETTLED", "Settled"], ["LOST", "Lost"], ["DISMISSED", "Dismissed"], ["OTHER", "Other / withdrawn"]] as const;

/** Case-level actions: edit details, put on hold, archive with an outcome, or reopen. Nothing is deleted. */
export default function CaseActions({ c }: { c: CaseView }) {
  const [ask, setAsk] = useState<"edit" | "hold" | "archive" | "reopen" | null>(null);
  const [outcome, setOutcome] = useState<(typeof OUTCOMES)[number][0]>("SETTLED");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const save = async (fd: FormData) => {
    setSaving(true); setError(undefined);
    const r = await updateCase(c.id, fd);
    setSaving(false);
    if (!r.ok) return setError(r.error);
    toast(r.message ?? "Saved"); setAsk(null);
  };
  const status = async (s: "ACTIVE" | "ON_HOLD" | "CLOSED") => {
    const r = await setCaseStatus(c.id, s, s === "CLOSED" ? outcome : undefined);
    if (r.ok) toast(r.message ?? "Saved");
    return r.ok ? { ok: true } : { ok: false, error: r.error };
  };
  return (
    <>
      <Menu label="Case actions" items={[
        { label: "Edit case details", icon: Pencil, onSelect: () => setAsk("edit") },
        ...(c.status === "Active" ? [{ label: "Put on hold", icon: PauseCircle, onSelect: () => setAsk("hold") }] : []),
        ...(c.status !== "Active" ? [{ label: "Reopen case", icon: RotateCcw, onSelect: () => setAsk("reopen") }] : []),
        ...(c.status !== "Closed" ? ["divider" as const, { label: "Archive case", icon: Archive, danger: true, onSelect: () => setAsk("archive") }] : []),
      ]} trigger={<span className={`${btn.secondary} w-11 !px-0`}><MoreHorizontal size={18} aria-hidden /></span>} />
      {ask === "edit" && (
        <Modal onClose={() => !saving && setAsk(null)} labelledBy="edit-case" className="w-full max-w-xl rounded-2xl bg-surface p-6">
          <h2 id="edit-case" className="text-lg font-semibold">Edit case details</h2>
          <form action={save} className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={`sm:col-span-2 ${labelText}`}>Case title<input name="title" defaultValue={c.title} required maxLength={200} className={fieldBlock} /></label>
            <label className={labelText}>Case number<input name="number" defaultValue={c.number} maxLength={60} className={fieldBlock} /></label>
            <label className={labelText}>Judge<input name="judge" defaultValue={c.judge} maxLength={100} className={fieldBlock} /></label>
            <label className={`sm:col-span-2 ${labelText}`}>Court<input name="court" defaultValue={c.court} maxLength={200} className={fieldBlock} /></label>
            <label className={labelText}>Client name<input name="clientName" defaultValue={c.client} required maxLength={150} className={fieldBlock} /></label>
            <label className={labelText}>Client email<input name="clientEmail" type="email" defaultValue={c.clientEmail} className={fieldBlock} /></label>
            {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 sm:col-span-2">{error}</p>}
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button type="button" onClick={() => setAsk(null)} className={btn.secondary}>Cancel</button>
              <button disabled={saving} className={btn.primary}>{saving ? "Saving…" : "Save changes"}</button>
            </div>
          </form>
        </Modal>
      )}
      {ask === "hold" && <ConfirmDialog title="Put this case on hold?" confirmLabel="Put on hold" onClose={() => setAsk(null)}
        body="It stays in your cases with an On hold badge and drops out of today's priorities. Reopen it any time." onConfirm={() => status("ON_HOLD")} />}
      {ask === "reopen" && <ConfirmDialog title="Reopen this case?" confirmLabel="Reopen" onClose={() => setAsk(null)}
        body="It moves back to your active cases." onConfirm={() => status("ACTIVE")} />}
      {ask === "archive" && (
        <ConfirmDialog title="Archive this case?" confirmLabel="Archive case" onClose={() => setAsk(null)}
          body="Archived cases are read-only in lists and hidden from the dashboard. Documents, recordings and invoices are kept, and you can reopen it later."
          onConfirm={() => status("CLOSED")}>
          <label className={`mt-4 block ${labelText}`}>Outcome
            <select value={outcome} onChange={(e) => setOutcome(e.target.value as typeof outcome)} className={fieldBlock}>
              {OUTCOMES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </ConfirmDialog>
      )}
    </>
  );
}
