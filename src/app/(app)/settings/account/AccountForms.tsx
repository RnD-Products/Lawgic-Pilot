"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LogOut, UserRound } from "lucide-react";
import { Card, SectionTitle, Badge, btn, fieldBlock, labelText, toast } from "@/components/ui";
import { updateMember } from "@/app/actions/team";
import { changePassword, signOut } from "@/app/actions/auth";

type Me = { id: string; name: string; email: string; title: string | null; role: string; roleInfo: string; firm: string };

export default function AccountForms({ me }: { me: Me }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [name, setName] = useState(me.name);
  const [title, setTitle] = useState(me.title ?? "");
  const [pw, setPw] = useState({ current: "", next: "", again: "" });
  const [pwError, setPwError] = useState<string>();
  const dirty = name !== me.name || title !== (me.title ?? "");
  const mismatch = pw.again.length > 0 && pw.next !== pw.again;

  return (
    <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
      <Card>
        <SectionTitle icon={UserRound} title="Profile" subtitle="How your name shows to your team and clients" />
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await updateMember(me.id, { name, title }); if (!r.ok) return void toast(r.error, { tone: "error" }); toast("Profile saved"); router.refresh(); }); }}>
          <label><span className={labelText}>Name</span><input required value={name} onChange={(e) => setName(e.target.value)} className={fieldBlock} autoComplete="name" /></label>
          <label><span className={labelText}>Job title</span><input value={title} onChange={(e) => setTitle(e.target.value)} className={fieldBlock} placeholder="Partner" /></label>
          <label><span className={labelText}>Email</span><input value={me.email} readOnly className={`${fieldBlock} text-slate-500`} /><span className="mt-1 block text-xs text-slate-500">Ask an owner or admin to change the email you sign in with.</span></label>
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-canvas p-4 text-sm">
            <span><span className="font-medium">{me.role}</span> at {me.firm}<span className="block text-xs text-slate-500">{me.roleInfo}</span></span><Badge tone="blue">Your role</Badge>
          </div>
          <div className="flex justify-end"><button disabled={!dirty || pending || !name.trim()} className={btn.primary}>{pending ? "Saving…" : "Save profile"}</button></div>
        </form>
      </Card>
      <div className="grid content-start gap-6">
        <Card>
          <SectionTitle icon={KeyRound} title="Password" subtitle="Changing it signs you out on other devices" />
          <form className="grid gap-4" onSubmit={(e) => {
            e.preventDefault(); setPwError(undefined);
            if (pw.next !== pw.again) return setPwError("The new passwords don't match.");
            start(async () => { const r = await changePassword(pw.current, pw.next); if (!r.ok) return setPwError(r.error); setPw({ current: "", next: "", again: "" }); toast("Password changed"); });
          }}>
            <label><span className={labelText}>Current password</span><input type="password" required value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} className={fieldBlock} autoComplete="current-password" /></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label><span className={labelText}>New password</span><input type="password" required minLength={10} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} className={fieldBlock} autoComplete="new-password" placeholder="10 or more characters" /></label>
              <label><span className={labelText}>Confirm new password</span><input type="password" required value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} aria-invalid={mismatch} className={fieldBlock} autoComplete="new-password" /></label>
            </div>
            {mismatch && <p className="text-xs text-rose-600">The new passwords don&apos;t match yet.</p>}
            {pwError && <p role="alert" className="text-sm text-rose-600">{pwError}</p>}
            <div className="flex justify-end"><button disabled={pending || pw.next.length < 10 || mismatch || !pw.current} className={btn.primary}>Change password</button></div>
          </form>
        </Card>
        <Card className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm"><p className="font-medium">Sign out</p><p className="text-slate-500">End your session on this device.</p></div>
          <form action={signOut}><button className={btn.secondary}><LogOut size={16} aria-hidden />Sign out</button></form>
        </Card>
      </div>
    </div>
  );
}
