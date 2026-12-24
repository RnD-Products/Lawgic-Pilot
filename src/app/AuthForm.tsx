"use client";
import { useActionState, useRef } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import AuthShell from "@/components/AuthShell";
import { signIn, signUp } from "@/app/actions/auth";

const field = "h-11 w-full rounded-full border border-[#d5d9d9] bg-[#f6f7f7] px-4 text-sm text-[#111214] placeholder:text-[#7a7d83] transition hover:border-[#b9c0c0] focus:border-[#0c2426] focus:bg-white focus:outline-none";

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
  const footer = isLogin
    ? <>Don&apos;t have an account? <Link href="/signup" className="font-semibold text-[#0c2426] underline-offset-4 hover:underline">Sign up</Link></>
    : <>Already have an account? <Link href="/login" className="font-semibold text-[#0c2426] underline-offset-4 hover:underline">Sign in</Link></>;
  return (
    <AuthShell footer={footer}>
      <div className="text-center">
        <h1 className="text-[26px] font-medium tracking-tight">{isLogin ? "Sign in to your account" : "Create your account"}</h1>
        <p className="mt-1.5 text-sm text-[#5f6268]">{isLogin ? "Enter your email and password to continue." : "Set up your firm in a couple of minutes."}</p>
      </div>
      <form ref={form} action={action} className="mt-7 grid gap-4 text-sm">
        {mode === "signup" && (
          <label className="grid gap-1.5"><span className="font-medium">Your name</span>
            <input name="name" required autoComplete="name" placeholder="Alex Harper" className={field} />
          </label>
        )}
        <label className="grid gap-1.5"><span className="font-medium">Email</span>
          <input name="email" type="email" required autoComplete="email" placeholder="you@yourfirm.com" defaultValue={state?.email} className={field} />
        </label>
        <label className="grid gap-1.5"><span className="flex items-center justify-between font-medium">Password{isLogin && <Link href="/forgot-password" className="text-xs font-medium text-[#0c2426] underline-offset-4 hover:underline">Forgot password?</Link>}</span>
          <input name="password" type="password" required minLength={mode === "signup" ? 10 : undefined} autoComplete={isLogin ? "current-password" : "new-password"}
            placeholder={isLogin ? "Your password" : "10 or more characters"} className={field} />
        </label>
        {isLogin && (
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[#5f6268]">
            <input type="checkbox" name="remember" defaultChecked className="h-4 w-4 rounded accent-[#0c2426]" />Keep me signed in for 30 days
          </label>
        )}
        {state?.error && <p className="text-[#c2372f]" role="alert">{state.error}</p>}
        <button disabled={pending} className="mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary hover:bg-primary-hover font-medium text-primary-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition disabled:opacity-50">
          {pending ? "Please wait…" : isLogin ? "Sign in" : "Create account"}{!pending && <ArrowRight size={16} aria-hidden />}
        </button>
      </form>
      {demo && isLogin && (
        <>
          <div className="my-6 flex items-center gap-3 text-xs text-[#5f6268]"><span className="h-px flex-1 bg-[#11121414]" />or explore first<span className="h-px flex-1 bg-[#11121414]" /></div>
          <button type="button" onClick={useDemo} disabled={pending} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#0c2426]/20 bg-white text-sm font-medium text-primary-ink transition hover:border-[#0c2426]/40 hover:bg-[#f3f5f5] disabled:opacity-50">
            Use the demo account<Sparkles size={15} aria-hidden />
          </button>
        </>
      )}
    </AuthShell>
  );
}
