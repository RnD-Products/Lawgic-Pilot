"use client";
import { useActionState, useRef } from "react";
import Link from "next/link";
import { Mail, LockKeyhole, UserRound, ArrowRight, Sparkles } from "lucide-react";
import AuthShell from "@/components/AuthShell";
import { signIn, signUp } from "@/app/actions/auth";

const pillInput = "h-12 w-full rounded-full border border-transparent bg-white pl-11 pr-5 text-sm text-[#111214] placeholder:text-[#7a7d83] transition hover:border-[#e2e2e6] focus:border-[#111214] focus:outline-none";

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
  const isLogin = mode === "login";
  return (
    <AuthShell>
      <div className="text-center">
        <h1 className="font-sans text-[30px] font-semibold tracking-tight sm:text-[34px]">{isLogin ? "Welcome back" : "Create your account"}</h1>
        <p className="mx-auto mt-2 max-w-xs text-balance text-sm text-[#5f6268]">{isLogin ? "Sign in to your firm's workspace to see today's cases, dates and updates." : "Set up your firm in a couple of minutes. No card needed."}</p>
      </div>
      <form ref={form} action={action} className="mt-8 grid gap-3 text-sm">
        {mode === "signup" && (
          <label className="relative block"><span className="sr-only">Your name</span>
            <UserRound size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#5f6268]" />
            <input name="name" required autoComplete="name" placeholder="Your name" className={pillInput} />
          </label>
        )}
        <label className="relative block"><span className="sr-only">Email</span>
          <Mail size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#5f6268]" />
          <input name="email" type="email" required autoComplete="email" placeholder="Email address" defaultValue={state?.email} className={pillInput} />
        </label>
        <label className="relative block"><span className="sr-only">Password</span>
          <LockKeyhole size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#5f6268]" />
          <input name="password" type="password" required minLength={mode === "signup" ? 10 : undefined} autoComplete={isLogin ? "current-password" : "new-password"}
            placeholder={isLogin ? "Password" : "Password (10+ characters)"} className={pillInput} />
        </label>
        {state?.error && <p className="px-2 text-[#c2372f]" role="alert">{state.error}</p>}
        <button disabled={pending} className="mt-1 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[linear-gradient(180deg,#2a2c30,#111214)] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:brightness-125 disabled:opacity-50">
          {pending ? "Please wait…" : isLogin ? "Sign in" : "Create account"}{!pending && <ArrowRight size={16} aria-hidden />}
        </button>
      </form>
      {demo && isLogin && (
        <>
          <div className="my-6 flex items-center gap-3 text-xs text-[#5f6268]"><span className="h-px flex-1 bg-[#11121414]" />or explore the demo<span className="h-px flex-1 bg-[#11121414]" /></div>
          <button type="button" onClick={useDemo} disabled={pending} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white text-sm font-medium text-[#111214] transition hover:bg-[#f6f6f7] disabled:opacity-50">
            <Sparkles size={16} aria-hidden />Use the demo account
          </button>
          <p className="mt-2 text-center text-xs text-[#5f6268]">A fully furnished sample firm. Changes may reset.</p>
        </>
      )}
      <p className="mt-8 text-center text-sm text-[#5f6268]">
        {isLogin ? <>Don&apos;t have an account? <Link href="/signup" className="font-semibold text-[#111214] hover:underline">Sign up</Link></> : <>Already have an account? <Link href="/login" className="font-semibold text-[#111214] hover:underline">Sign in</Link></>}
      </p>
    </AuthShell>
  );
}
