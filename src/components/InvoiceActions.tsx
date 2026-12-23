"use client";
import { useState } from "react";
import { Send, CheckCircle2, Ban, Trash2, Link2 } from "lucide-react";
import { sendInvoice, voidInvoice, markInvoicePaid } from "@/app/actions/cases";
import type { InvoiceView } from "@/lib/types";
import { money } from "@/lib/format";
import { Menu, ConfirmDialog, toast, btn, type MenuItem } from "@/components/ui";

type Ask = "send" | "paid" | "void" | null;

/** Row actions for an invoice: send a draft, record a payment, void or delete. Each change is confirmed first. */
export default function InvoiceActions({ i, compact = false }: { i: InvoiceView; compact?: boolean }) {
  const [ask, setAsk] = useState<Ask>(null);
  const open = i.status === "Due" || i.status === "Overdue";
  const items: MenuItem[] = [
    ...(i.status === "Draft" ? [{ label: "Send to client", icon: Send, onSelect: () => setAsk("send") }] : []),
    ...(open ? [{ label: "Record payment", icon: CheckCircle2, onSelect: () => setAsk("paid") },
      { label: "Copy payment reminder", icon: Link2, onSelect: () => { void navigator.clipboard?.writeText(`Reminder: invoice ${i.number} for ${money(i.amount)} is ${i.status === "Overdue" ? "overdue" : "due"}. You can pay it from your secure case link.`); toast("Reminder text copied"); } }] : []),
    ...(i.status !== "Paid" && i.status !== "Void" ? ["divider" as const, { label: i.status === "Draft" ? "Delete draft" : "Void invoice", icon: i.status === "Draft" ? Trash2 : Ban, danger: true, onSelect: () => setAsk("void") }] : []),
  ];
  const done = (r: { ok: boolean; message?: string; error?: string }) => { if (r.ok) toast(r.message ?? "Saved"); return r.ok ? { ok: true } : { ok: false, error: r.error }; };
  return (
    <>
      {!compact && i.status === "Draft" && <button type="button" onClick={() => setAsk("send")} className={btn.smallPrimary}><Send size={13} aria-hidden />Send</button>}
      {items.length > 0 && <Menu items={items} label={`Actions for ${i.number}`} />}
      {ask === "send" && <ConfirmDialog title={`Send ${i.number}?`} confirmLabel="Send invoice" onClose={() => setAsk(null)}
        body={<>The client will see {money(i.amount)} as due on their shared case link{ i.due ? "" : ", due in 14 days" }. Email delivery starts once email is connected in Settings.</>}
        onConfirm={async () => done(await sendInvoice(i.id))} />}
      {ask === "paid" && <ConfirmDialog title={`Record ${money(i.amount)} as paid?`} confirmLabel="Record payment" onClose={() => setAsk(null)}
        body={`Use this for cheques, bank transfers or cash. ${i.number} will be marked paid today into the ${i.account.toLowerCase()} account.`}
        onConfirm={async () => done({ ...(await markInvoicePaid(i.id)), message: `${i.number} marked paid` })} />}
      {ask === "void" && <ConfirmDialog danger title={i.status === "Draft" ? `Delete draft ${i.number}?` : `Void ${i.number}?`} confirmLabel={i.status === "Draft" ? "Delete draft" : "Void invoice"} onClose={() => setAsk(null)}
        body={i.status === "Draft" ? "The draft is removed. Nothing was sent to the client." : "The invoice stays on record as void and the client can no longer pay it. This can't be undone."}
        onConfirm={async () => done(await voidInvoice(i.id))} />}
    </>
  );
}
