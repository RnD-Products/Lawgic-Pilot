"use client";
import { useActionState } from "react";
import { LockKeyhole } from "lucide-react";
import { verifySharePin } from "@/app/actions/share";

export default function PinForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(verifySharePin.bind(null, token), undefined);
  return (
    <div className="grid min-h-screen place-items-center bg-canvas px-4">
      <div className="w-full max-w-sm rounded-2xl bg-surface p-7 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100"><LockKeyhole size={22} aria-hidden /></span>
        <h1 className="mt-4 text-xl font-semibold">Enter your PIN</h1>
        <p className="mt-1 text-sm text-slate-500">Your lawyer gave you a 6-digit PIN with this link.</p>
        <form action={action} className="mt-6 space-y-3">
          <input name="pin" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required aria-label="PIN" placeholder="••••••"
            className="w-full rounded-xl border border-transparent bg-muted px-3 py-3 text-center font-mono text-2xl tracking-[0.5em] transition hover:border-line focus:border-accent-500 focus:bg-surface" />
          <button disabled={pending} className="w-full rounded-full bg-primary px-4 py-2.5 text-sm font-medium text-primary-ink hover:bg-primary-hover disabled:opacity-50">{pending ? "Checking…" : "Open my case"}</button>
        </form>
        {state?.error && <p className="mt-3 text-sm text-rose-600" role="alert">{state.error}</p>}
      </div>
    </div>
  );
}
