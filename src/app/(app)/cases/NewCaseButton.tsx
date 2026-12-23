"use client";
import { useActionState, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { createCase } from "@/app/actions/cases";
import { Plus, Briefcase, User, X } from "lucide-react";
import { Modal, btn, fieldBlock } from "@/components/ui";

export default function NewCaseButton({ areas, clients = [] }: { areas: string[]; clients?: { id: string; name: string; email: string | null }[] }) {
  const params = useSearchParams();
  const router = useRouter();
  // /cases?new=1 (from the top bar's New menu) opens the form straight away.
  const [open, setOpenState] = useState(() => params.get("new") === "1");
  const setOpen = (v: boolean) => { setOpenState(v); if (!v && params.get("new")) router.replace("/cases", { scroll: false }); };
  const [state, action, pending] = useActionState(createCase, undefined);
  const [existing, setExisting] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className={btn.primary}><Plus size={16} aria-hidden />New case</button>
      {open && (
        <Modal onClose={() => setOpen(false)} labelledBy="new-case-title" className="w-full max-w-xl rounded-2xl bg-surface p-6">
          <form action={action}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="new-case-title" className="text-lg font-semibold">New case</h2>
                <p className="text-sm text-slate-500">Open a matter. You can add documents, hearings and billing next.</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className={btn.icon} aria-label="Close"><X size={16} aria-hidden /></button>
            </div>
            <div className="mt-5 grid gap-3 text-sm">
              <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500"><Briefcase size={14} aria-hidden />Matter</p>
              <label>Case title <span className="text-rose-600" aria-hidden>*</span><input name="title" required maxLength={200} className={fieldBlock} placeholder="e.g. Morgan v. Westfield Logistics" /></label>
              <div className="grid grid-cols-2 gap-3">
                <label>Case number<input name="number" maxLength={60} className={fieldBlock} placeholder="Optional" /></label>
                <label>Practice area<select name="practiceArea" className={fieldBlock}>{areas.map((a) => <option key={a}>{a}</option>)}</select></label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label>Court<input name="court" maxLength={200} className={fieldBlock} placeholder="Optional" /></label>
                <label>Judge<input name="judge" maxLength={100} className={fieldBlock} placeholder="Optional" /></label>
              </div>
              <p className="mt-2 flex items-center gap-2 border-t border-line pt-4 text-xs font-medium uppercase tracking-wide text-slate-500"><User size={14} aria-hidden />Client</p>
              {clients.length > 0 && (
                <div role="radiogroup" aria-label="Client" className="inline-flex w-fit rounded-full bg-muted p-1 text-sm">
                  {([[false, "New client"], [true, "Existing client"]] as const).map(([v, l]) => (
                    <button key={l} type="button" role="radio" aria-checked={existing === v} onClick={() => setExisting(v)}
                      className={`h-8 rounded-full px-4 transition ${existing === v ? "bg-[#0c2426] font-medium text-white" : "text-slate-600 hover:text-slate-900"}`}>{l}</button>
                  ))}
                </div>
              )}
              {existing ? (
                <label>Client <span className="text-rose-600" aria-hidden>*</span>
                  <select name="clientId" required className={fieldBlock} defaultValue="">
                    <option value="" disabled>Choose a client</option>
                    {clients.map((c) => <option key={c.id} value={c.id}>{c.name}{c.email ? ` (${c.email})` : ""}</option>)}
                  </select>
                </label>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <label>Client name <span className="text-rose-600" aria-hidden>*</span><input name="clientName" required maxLength={150} autoComplete="off" className={fieldBlock} /></label>
                  <label>Client email<input name="clientEmail" type="email" autoComplete="off" className={fieldBlock} placeholder="Optional" /></label>
                </div>
              )}
            </div>
            {state && !state.ok && <p className="mt-3 text-sm text-rose-600" role="alert">{state.error}</p>}
            <div className="mt-6 flex justify-end gap-2 border-t border-line pt-4">
              <button type="button" onClick={() => setOpen(false)} className={btn.secondary}>Cancel</button>
              <button disabled={pending} className={btn.primary}>{pending ? "Creating…" : "Create case"}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
