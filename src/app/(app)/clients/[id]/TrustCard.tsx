"use client";
import { useState, useTransition } from "react";
import { Landmark, Plus } from "lucide-react";
import { recordTrustDeposit, payInvoiceFromTrust, refundTrust } from "@/app/actions/trust";
import { fmtDate, money } from "@/lib/format";
import { Card, SectionTitle, Modal, btn, fieldBlock, toast } from "@/components/ui";

export type TrustRow = { id: string; date: string; amount: number; kind: string; memo: string };
type OpenInvoice = { id: string; number: string; amount: number };
const KIND: Record<string, string> = { deposit: "Deposit", applied: "Paid invoice", refund: "Refund" };

/** The client's trust (IOLTA) balance and ledger. Money is only recorded here; it moves in the firm's own bank. */
export default function TrustCard({ clientId, rows, open, canEdit }: { clientId: string; rows: TrustRow[]; open: OpenInvoice[]; canEdit: boolean }) {
  const [dialog, setDialog] = useState<"deposit" | "refund">();
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const held = rows.reduce((s, r) => s + r.amount, 0);
  const done = (r: { ok: true; message: string } | { ok: false; error: string }) => {
    if (!r.ok) { setError(r.error); toast(r.error, { tone: "error" }); return false; }
    toast(r.message); setError(undefined); setDialog(undefined); return true;
  };
  const payable = open.filter((i) => i.amount <= held);
  return (
    <Card>
      <SectionTitle icon={Landmark} title="Trust account" subtitle="Client money held for this client" action={canEdit ? <button type="button" onClick={() => setDialog("deposit")} className={btn.smallSecondary}><Plus size={15} aria-hidden />Deposit</button> : undefined} />
      <p className="font-title text-3xl tabular-nums">{money(held)}</p>
      <p className="mt-1 text-xs text-slate-500">Record deposits when money reaches your trust bank account.</p>
      {canEdit && payable.length > 0 && (
        <div className="mt-5 border-t border-line pt-4 text-sm">
          <p className="font-medium">Pay from trust</p>
          <ul className="mt-2 space-y-1.5">{payable.map((i) => (
            <li key={i.id} className="flex items-center justify-between gap-2"><span className="tabular-nums">{i.number} · {money(i.amount)}</span>
              <button type="button" disabled={pending} onClick={() => start(async () => { done(await payInvoiceFromTrust(i.id)); })} className={btn.smallPrimary}>Pay</button></li>
          ))}</ul>
        </div>
      )}
      {rows.length > 0 && (
        <ul className="mt-4 divide-y divide-line text-sm">
          {rows.slice(0, 8).map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0"><span className="block truncate">{r.memo || KIND[r.kind]}</span><span className="text-xs text-slate-500">{fmtDate(r.date)} · {KIND[r.kind] ?? r.kind}</span></span>
              <span className={`shrink-0 tabular-nums ${r.amount < 0 ? "text-slate-600" : "font-medium"}`}>{r.amount < 0 ? "−" : "+"}{money(Math.abs(r.amount))}</span>
            </li>
          ))}
        </ul>
      )}
      {canEdit && held > 0 && <button type="button" onClick={() => setDialog("refund")} className="mt-3 text-xs text-slate-500 hover:underline">Refund to client</button>}
      {dialog && (
        <Modal onClose={() => setDialog(undefined)} labelledBy="trust-dialog" className="w-full max-w-sm rounded-2xl bg-surface p-6">
          <h2 id="trust-dialog" className="text-lg font-semibold">{dialog === "deposit" ? "Record a trust deposit" : "Refund from trust"}</h2>
          <form action={(fd) => start(async () => { done(dialog === "deposit" ? await recordTrustDeposit(clientId, fd) : await refundTrust(clientId, fd)); })} className="mt-4 grid gap-3 text-sm">
            <label>Amount (USD)<input name="amount" type="number" min="0.01" step="0.01" required max={dialog === "refund" ? held : undefined} className={fieldBlock} /></label>
            <label>Note<input name="memo" maxLength={200} placeholder={dialog === "deposit" ? "e.g. Retainer received" : "e.g. Unused retainer returned"} className={fieldBlock} /></label>
            {error && <p className="text-rose-600" role="alert">{error}</p>}
            <div className="mt-2 flex justify-end gap-2"><button type="button" onClick={() => setDialog(undefined)} className={btn.secondary}>Cancel</button><button disabled={pending} className={btn.primary}>{pending ? "Saving…" : dialog === "deposit" ? "Record deposit" : "Record refund"}</button></div>
          </form>
        </Modal>
      )}
    </Card>
  );
}
