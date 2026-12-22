"use client";
import { useActionState, useRef } from "react";
import Link from "next/link";
import { fieldBlock, labelText, btn } from "@/components/ui";
import AuthShell from "@/components/AuthShell";
import { signIn, signUp } from "@/app/actions/auth";

const input = `${fieldBlock} py-2.5 font-normal bg-surface!`;

export const DEMO_LOGIN = { email: "demo@lawgicpilot.test", password: "lawgicpilot-demo-2026" };

/** demo: the site runs on the temporary demo database, so only the demo account can sign in. */
export default function AuthForm({ mode, demo = false }: { mode: "login" | "signup"; demo?: boolean }) {
  const [state, action, pending] = useActionState(mode === "login" ? signIn : signUp, undefined);
  const form = useRef<HTMLFormElement>(null);
  const useDemo = () => {
    const f = form.current;
    if (!f) return;
    (f.elements.namedItem("email") as HTMLInputElement).value = DEMO_LOGIN.email;
    (f.elements.namedItem("password") as HTMLInputElement).value = DEMO_LOGIN.password;
    f.requestSubmit();
  };
  return (
    <AuthShell>
      <div>
        <h1 className="text-4xl">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="mt-1 text-sm text-slate-500">{mode === "login" ? "Sign in to your firm's workspace." : "Set up your firm in a couple of minutes."}</p>
        {demo && mode === "login" && (
          <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl bg-surface p-4 text-sm text-slate-700">
            <div className="min-w-0 flex-1">
              <p><b>Demo site:</b> explore a fully furnished firm.</p>
              <p className="mt-1 font-mono text-xs">{DEMO_LOGIN.email} / {DEMO_LOGIN.password}</p>
            </div>
            <button type="button" onClick={useDemo} disabled={pending} className="rounded-full bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700 disabled:opacity-50">Use demo account</button>
          </div>
        )}
        <form ref={form} action={action} className="mt-6 grid gap-4 text-sm">
          {mode === "signup" && <label className={labelText}>Your name<input name="name" required autoComplete="name" className={input} /></label>}
          <label className={labelText}>Email<input name="email" type="email" required autoComplete="email" defaultValue={state?.email} className={input} /></label>
          <label className={labelText}>Password<input name="password" type="password" required minLength={mode === "signup" ? 10 : undefined} autoComplete={mode === "login" ? "current-password" : "new-password"} className={input} />
            {mode === "signup" && <span className="mt-1 block text-xs font-normal text-slate-500">At least 10 characters.</span>}</label>
          {state?.error && <p className="text-rose-600" role="alert">{state.error}</p>}
          <button disabled={pending} className={`${btn.primary} mt-1 py-2.5`}>{pending ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button>
        </form>
      </div>
      <p className="mt-6 text-sm text-slate-500">
        {mode === "login" ? <>New to Lawgic Pilot? <Link href="/signup" className="text-brand-600 underline underline-offset-2">Create an account</Link></> : <>Already have an account? <Link href="/login" className="text-brand-600 underline underline-offset-2">Sign in</Link></>}
      </p>
    </AuthShell>
  );
}
