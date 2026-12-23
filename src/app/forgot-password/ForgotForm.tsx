"use client";
import { useState, useTransition } from "react";
import { ArrowRight, Loader2, MailCheck } from "lucide-react";
import { requestPasswordReset } from "@/app/actions/auth";

const field = "h-11 w-full rounded-full border border-[#11121414] bg-white px-4 text-sm outline-none transition placeholder:text-[#9a9ca2] focus:border-[#0c2426]/40 focus:ring-4 focus:ring-[#0c2426]/5";

export default function ForgotForm() {
  const [pending, start] = useTransition();
  const [sent, setSent] = useState<{ emailing: boolean } | null>(null);
  const [email, setEmail] = useState("");

  if (sent) return (
    <div className="text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#40ce82]/15 text-[#0c2426]"><MailCheck size={22} aria-hidden /></span>
      <h1 className="mt-4 text-[26px] font-medium tracking-tight">Check your email</h1>
      <p className="mt-2 text-sm text-[#5f6268]">If {email} has an account, a link to set a new password is on its way. It works once and lasts 7 days.</p>
      {!sent.emailing && <p className="mt-4 rounded-2xl bg-[#f3f4f5] px-4 py-3 text-left text-xs text-[#5f6268]">Email sending isn&apos;t connected on this installation yet. Your firm&apos;s owner or admin can create a reset link for you in Settings → Team.</p>}
    </div>
  );
  return (
    <>
      <div className="text-center">
        <h1 className="text-[26px] font-medium tracking-tight">Reset your password</h1>
        <p className="mt-1.5 text-sm text-[#5f6268]">Enter your work email and we&apos;ll send you a link.</p>
      </div>
      <form className="mt-7 grid gap-4 text-sm" onSubmit={(e) => { e.preventDefault(); start(async () => setSent(await requestPasswordReset(email))); }}>
        <label className="grid gap-1.5"><span className="font-medium">Email</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="you@yourfirm.com" className={field} /></label>
        <button disabled={pending} className="mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary font-medium text-primary-ink transition hover:bg-primary-hover disabled:opacity-50">
          {pending ? <><Loader2 size={16} className="animate-spin" aria-hidden />Sending…</> : <>Send reset link<ArrowRight size={16} aria-hidden /></>}
        </button>
      </form>
    </>
  );
}
