"use client";
import { useRef, useState, useTransition } from "react";
import type { CaseView } from "@/lib/types";
import { money, fmtDate } from "@/lib/format";
import { createInvoice, markInvoicePaid } from "@/app/actions/cases";
import { suggestTime } from "@/lib/demo/time";
import TimeSuggestions from "@/components/TimeSuggestions";
import { Receipt, FilePlus2 } from "lucide-react";
import { Card, Badge, ConfirmButton, StatusMessage, SectionTitle, EmptyState, btn, fieldBlock, type Msg } from "@/components/ui";

const STATUS_TONE: Record<string, string> = { Paid: "green", Overdue: "red" };

export default function Billing({ c }: { c: CaseView }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Msg>();
  const form = useRef<HTMLFormElement>(null);
  const create = (fd: FormData) => start(async () => {
    const r = await createInvoice(c.id, fd);
    setMsg(r.ok ? { ok: true, text: r.message ?? "Created" } : { ok: false, text: r.error });
    if (r.ok) form.current?.reset();
  });
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <SectionTitle icon={Receipt} title="Invoices" subtitle={`${money(c.billed)} billed · ${money(c.paid)} paid`} />
        {c.invoices.length === 0 && <EmptyState compact icon={Receipt} title="No invoices yet" hint="Create one here or bill accepted time below." />}
        <ul className="divide-y divide-line">
          {c.invoices.map((i) => (
            <li key={i.id} className="flex items-center justify-between gap-3 py-3 text-sm">
              <span className="min-w-0"><span className="font-medium">{i.description}</span> <span className="font-mono text-[11px] text-slate-500">{i.number}</span><br /><span className="text-xs text-slate-500">Due {fmtDate(i.due)} · {i.account} account{i.provider === "demo" && " · demo payment"}</span></span>
              <span className="flex items-center gap-3 text-right">
                {(i.status === "Due" || i.status === "Overdue") && (
                  <ConfirmButton disabled={pending} className={btn.link} confirmLabel={`Mark ${money(i.amount)} paid`} onConfirm={() => start(async () => { await markInvoicePaid(i.id); })}>Record payment</ConfirmButton>
                )}
                <span><span className="block font-semibold tabular-nums">{money(i.amount)}</span><Badge tone={STATUS_TONE[i.status] ?? "amber"} dot>{i.status}</Badge></span>
              </span>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <SectionTitle icon={FilePlus2} title="New invoice" subtitle="Bill this matter" />
        <form ref={form} className="grid gap-3 text-sm" action={create}>
          <label>Amount (USD)<input name="amount" type="number" min="1" step="0.01" required inputMode="decimal" className={fieldBlock} /></label>
          <label>Description<input name="description" maxLength={300} placeholder="Legal services" className={fieldBlock} /></label>
          <label>Funds go to<select name="account" className={fieldBlock}><option value="OPERATING">Operating account</option><option value="TRUST">Trust (IOLTA) account</option></select></label>
          <label>Due date<input name="due" type="date" className={fieldBlock} /></label>
          <button disabled={pending} className={btn.primary}>Create invoice</button>
          <StatusMessage msg={msg} className="" />
          <p className="text-xs text-slate-500">Retainers go to trust; earned fees to operating. Processing fees are never taken from trust.</p>
        </form>
      </Card>
      <Card className="lg:col-span-3"><TimeSuggestions suggestions={suggestTime(c)} /></Card>
    </div>
  );
}
