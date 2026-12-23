"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { acceptInvite } from "@/app/actions/team";

const field = "h-11 w-full rounded-full border border-[#11121414] bg-white px-4 text-sm outline-none transition placeholder:text-[#9a9ca2] focus:border-[#0c2426]/40 focus:ring-4 focus:ring-[#0c2426]/5";

export default function InviteForm({ token, info }: { token: string; info: { name: string; email: string; firm: string; role: string; joining: boolean } }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [name, setName] = useState(info.name);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const mismatch = pw2.length > 0 && pw !== pw2;

  return (
    <>
      <div className="text-center">
        <h1 className="text-[26px] font-medium tracking-tight">{info.joining ? `Join ${info.firm}` : "Set a new password"}</h1>
        <p className="mt-1.5 text-sm text-[#5f6268]">{info.joining ? `You've been invited as ${info.role}. Choose a password to finish.` : `For ${info.email}. You'll be signed out on other devices.`}</p>
      </div>
      <form className="mt-7 grid gap-4 text-sm" onSubmit={(e) => {
        e.preventDefault(); setError(undefined);
        if (pw !== pw2) return setError("The passwords don't match.");
        start(async () => {
          const r = await acceptInvite(token, { name, password: pw });
          if (!r.ok) return setError(r.error);
          router.replace("/dashboard");
        });
      }}>
        <label className="grid gap-1.5"><span className="font-medium">Email</span><input value={info.email} readOnly className={`${field} bg-[#f3f4f5] text-[#5f6268]`} /></label>
        {info.joining && <label className="grid gap-1.5"><span className="font-medium">Your name</span><input value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" className={field} /></label>}
        <label className="grid gap-1.5"><span className="font-medium">{info.joining ? "Password" : "New password"}</span><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={10} autoComplete="new-password" placeholder="10 or more characters" className={field} /></label>
        <label className="grid gap-1.5"><span className="font-medium">Confirm password</span><input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} required autoComplete="new-password" aria-invalid={mismatch} className={field} />
          {mismatch && <span className="text-xs text-[#c2372f]">The passwords don&apos;t match yet.</span>}</label>
        {error && <p className="text-[#c2372f]" role="alert">{error}</p>}
        <button disabled={pending || pw.length < 10 || mismatch} className="mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary font-medium text-primary-ink transition hover:bg-primary-hover disabled:opacity-50">
          {pending ? <><Loader2 size={16} className="animate-spin" aria-hidden />Saving…</> : <>{info.joining ? "Join the firm" : "Save password"}<ArrowRight size={16} aria-hidden /></>}
        </button>
      </form>
    </>
  );
}
