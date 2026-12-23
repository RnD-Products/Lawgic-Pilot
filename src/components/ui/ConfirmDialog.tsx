"use client";
import { useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Modal } from "./Modal";
import { btn } from "./styles";

/** Confirmation dialog for actions that change or remove data. Shows a spinner while the action runs and keeps any error in the dialog. */
export function ConfirmDialog({ title, body, confirmLabel, danger, onConfirm, onClose, children }: {
  title: string; body?: React.ReactNode; confirmLabel: string; danger?: boolean;
  onConfirm: () => Promise<{ ok: boolean; error?: string } | void>; onClose: () => void; children?: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const run = async () => {
    setBusy(true); setError(undefined);
    try {
      const r = await onConfirm();
      if (r && !r.ok) { setError(r.error ?? "Something went wrong"); setBusy(false); return; }
      onClose();
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong"); setBusy(false); }
  };
  return (
    <Modal onClose={() => !busy && onClose()} labelledBy="confirm-title" className="w-full max-w-md rounded-2xl bg-surface p-6">
      <div className="flex gap-4">
        {danger && <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-rose-50 text-rose-600"><AlertTriangle size={19} aria-hidden /></span>}
        <div className="min-w-0 flex-1">
          <h2 id="confirm-title" className="text-lg font-semibold">{title}</h2>
          {body && <div className="mt-1.5 text-sm text-slate-600">{body}</div>}
          {children}
          {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={onClose} disabled={busy} className={btn.secondary}>Cancel</button>
        <button type="button" onClick={run} disabled={busy} className={danger ? `${btn.primary} !bg-rose-600 !text-white hover:!bg-rose-700` : btn.primary}>
          {busy && <Loader2 size={16} aria-hidden className="animate-spin" />}{confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
