"use client";
import { useActionState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import AuthShell from "@/components/AuthShell";
import { signIn, signUp } from "@/app/actions/auth";
import { authButton, authField as field } from "@/components/ui/styles";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [state, action, pending] = useActionState(mode === "login" ? signIn : signUp, undefined);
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
      <form action={action} className="mt-7 grid gap-4 text-sm">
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
        <button disabled={pending} className={authButton}>
          {pending ? "Please wait…" : isLogin ? "Sign in" : "Create account"}{!pending && <ArrowRight size={16} aria-hidden />}
        </button>
      </form>
    </AuthShell>
  );
}
