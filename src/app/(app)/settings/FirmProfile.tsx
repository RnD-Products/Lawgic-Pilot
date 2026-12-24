"use client";
import { useActionState, useState, useTransition } from "react";
import { Building2, FlaskConical } from "lucide-react";
import { updateFirmProfile, setPreviewFeatures } from "@/app/actions/firm";
import { Card, SectionTitle, Switch, btn, fieldBlock, toast } from "@/components/ui";

export type FirmProfileData = {
  name: string; address: string; phone: string; website: string;
  hourlyRate: number; invoiceDueDays: number; invoiceNote: string;
};

/** Firm details for invoices and statements, plus the default billing rate. */
export function FirmProfile({ firm }: { firm: FirmProfileData }) {
  const [state, action, pending] = useActionState(async (prev: Awaited<ReturnType<typeof updateFirmProfile>> | undefined, fd: FormData) => {
    const r = await updateFirmProfile(prev, fd);
    if (r.ok) toast("Firm details saved");
    return r;
  }, undefined);
  return (
    <Card className="lg:col-span-2">
      <SectionTitle icon={Building2} title="Firm details" subtitle="Shown on invoices, statements and your clients' case pages." />
      <form action={action} className="grid gap-3 text-sm sm:grid-cols-2">
        <label>Firm name <span className="text-rose-600" aria-hidden>*</span><input name="name" required maxLength={150} defaultValue={firm.name} className={fieldBlock} /></label>
        <label>Phone<input name="phone" type="tel" maxLength={40} defaultValue={firm.phone} className={fieldBlock} /></label>
        <label className="sm:col-span-2">Address<textarea name="address" rows={2} maxLength={400} defaultValue={firm.address} className={`${fieldBlock} h-auto py-2.5`} /></label>
        <label>Website<input name="website" maxLength={200} defaultValue={firm.website} placeholder="example.com" className={fieldBlock} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label>Hourly rate (USD)<input name="hourlyRate" type="number" min={0} max={10000} step="0.01" required defaultValue={firm.hourlyRate} className={fieldBlock} /></label>
          <label>Invoices due in (days)<input name="invoiceDueDays" type="number" min={0} max={180} required defaultValue={firm.invoiceDueDays} className={fieldBlock} /></label>
        </div>
        <label className="sm:col-span-2">Payment instructions on invoices<textarea name="invoiceNote" rows={3} maxLength={1000} defaultValue={firm.invoiceNote} placeholder="e.g. Pay by bank transfer to … or by cheque to …" className={`${fieldBlock} h-auto py-2.5`} /></label>
        {state && !state.ok && <p className="text-sm text-rose-600 sm:col-span-2" role="alert">{state.error}</p>}
        <div className="flex justify-end sm:col-span-2"><button disabled={pending} className={btn.primary}>{pending ? "Saving…" : "Save details"}</button></div>
      </form>
    </Card>
  );
}

/** Pages that still run on sample data stay hidden unless the firm wants to try them. */
export function PreviewFeatures({ on }: { on: boolean }) {
  const [value, setValue] = useState(on);
  const [pending, start] = useTransition();
  const change = (v: boolean) => start(async () => {
    setValue(v);
    const r = await setPreviewFeatures(v);
    if (!r.ok) { setValue(!v); toast(r.error); } else toast(v ? "Preview features turned on" : "Preview features turned off");
  });
  return (
    <Card>
      <SectionTitle icon={FlaskConical} title="Preview features" subtitle="Research, judge analytics, dockets, knowledge base, AI receptionist and AI case insights. They run on sample data and aren't ready for client work." />
      <div className="flex items-center justify-between gap-3 border-t border-line pt-4 text-sm">
        <span>{value ? "Shown to everyone in your firm" : "Hidden"}</span>
        <span aria-busy={pending}><Switch checked={value} onChange={change} label="Show preview features" /></span>
      </div>
    </Card>
  );
}
