"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { PRACTICE_AREAS } from "@/lib/format";
import { saveOnboarding } from "@/app/actions/auth";
import { Check, Building2, Layers, Sparkles, PartyPopper } from "lucide-react";
import { fieldBlock, btn } from "@/components/ui";
import AuthShell from "@/components/AuthShell";

type Initial = { name: string; size: string; country: string; state: string };

const STEPS = ["Your firm", "Practice areas", "Preview", "Done"];

export default function OnboardingForm({ initial, initialAreas, editing }: { initial: Initial; initialAreas: string[]; editing: boolean }) {
  const [step, setStep] = useState(0);
  const [firm, setFirm] = useState(initial);
  const [areas, setAreas] = useState<string[]>(initialAreas);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const finish = () => start(async () => {
    const r = await saveOnboarding({ name: firm.name, size: firm.size, country: firm.country, region: firm.state, practiceAreas: areas });
    if (r.error) return setError(r.error);
    setError(undefined); setStep(3);
  });
  const toggle = (a: string) => setAreas((xs) => (xs.includes(a) ? xs.filter((x) => x !== a) : [...xs, a]));

  return (
    <AuthShell wide>
      <ol className="mb-6 flex items-center gap-2 text-xs" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined} className="flex flex-1 items-center gap-2">
            <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${i < step ? "bg-brand-600 text-white" : i === step ? "bg-brand-600 text-white ring-4 ring-brand-100" : "bg-surface text-slate-500 ring-1 ring-line"}`}>{i < step ? <Check size={13} aria-hidden /> : i + 1}</span>
            <span className={`hidden sm:inline ${i === step ? "font-medium text-ink" : "text-slate-500"}`}>{s}</span>
            {i < STEPS.length - 1 && <span aria-hidden className={`h-0.5 flex-1 rounded-full ${i < step ? "bg-brand-600" : "bg-line"}`} />}
          </li>
        ))}
      </ol>

      <div className="rounded-2xl bg-surface p-7">
        {step === 0 && (
          <>
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600"><Building2 size={20} aria-hidden /></span>
            <h1 className="mt-4 text-xl font-semibold">Tell us about your firm</h1>
            <p className="mt-1 text-sm text-slate-500">This sets your workspace name and local rules.</p>
            <div className="mt-5 grid gap-4 text-sm">
              <label>Firm name<input value={firm.name} onChange={(e) => setFirm({ ...firm, name: e.target.value })} className={fieldBlock} placeholder="e.g. Harper & Lane LLP" /></label>
              <label>Team size<select value={firm.size} onChange={(e) => setFirm({ ...firm, size: e.target.value })} className={fieldBlock}>{["Solo", "2–5", "6–20", "21–100", "100+"].map((s) => <option key={s}>{s}</option>)}</select></label>
              <div className="grid grid-cols-2 gap-3">
                <label>Country<select value={firm.country} onChange={(e) => setFirm({ ...firm, country: e.target.value })} className={fieldBlock}>{["United States", "United Kingdom", "Canada", "Australia", "Other"].map((s) => <option key={s}>{s}</option>)}</select></label>
                <label>State / region<input value={firm.state} onChange={(e) => setFirm({ ...firm, state: e.target.value })} className={fieldBlock} placeholder="e.g. California" /></label>
              </div>
            </div>
          </>
        )}
        {step === 1 && (
          <>
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600"><Layers size={20} aria-hidden /></span>
            <h1 className="mt-4 text-xl font-semibold">What do you practice?</h1>
            <p className="mt-1 text-sm text-slate-500">Pick all that apply. We&apos;ll set up case types, stages, templates and statistics for each. You can change this anytime.</p>
            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {PRACTICE_AREAS.map((a) => (
                <button key={a} aria-pressed={areas.includes(a)} onClick={() => toggle(a)} className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left text-sm transition ${areas.includes(a) ? "border-brand-500 bg-brand-50 font-medium text-brand-700 ring-2 ring-brand-100" : "border-line bg-muted hover:border-slate-300"}`}>{a}{areas.includes(a) && <Check size={15} aria-hidden className="shrink-0" />}</button>
              ))}
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600"><Sparkles size={20} aria-hidden /></span>
            <h1 className="mt-4 text-xl font-semibold">Your workspace is personalized</h1>
            <ul className="mt-5 space-y-3 text-sm">
              {areas.map((a) => <li key={a} className="rounded-lg border border-line p-3"><b>{a}</b><br /><span className="text-slate-500">Case types, stages, intake fields, document templates and statistics widgets ready.</span></li>)}
            </ul>
            <p className="mt-4 text-sm text-slate-500">Recording consent notices will follow {firm.state || "your state"}&apos;s rules.</p>
          </>
        )}
        {step === 3 && (
          <div className="text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-muted text-slate-700"><PartyPopper size={24} aria-hidden /></span>
            <h1 className="mt-4 text-xl font-semibold">You&apos;re all set{firm.name ? `, ${firm.name}` : ""}</h1>
            <p className="mt-2 text-sm text-slate-500">{editing ? "Your firm settings are saved." : "Next: add your first case, record a meeting, and share progress with your client."}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {!editing && <Link href="/settings/team" className={btn.secondary}>Invite your team</Link>}
              <Link href="/dashboard" className={btn.primary}>Go to dashboard</Link>
            </div>
            {!editing && <p className="mt-3 text-xs text-slate-500">You can invite lawyers, paralegals and staff anytime from Settings, Team &amp; roles.</p>}
          </div>
        )}
        {error && <p className="mt-4 text-sm text-rose-600" role="alert">{error}</p>}
        {step < 3 && (
          <div className="mt-7 flex justify-between border-t border-line pt-5">
            <button disabled={step === 0} onClick={() => setStep(step - 1)} className={`${btn.secondary} ${step === 0 ? "invisible" : ""}`}>Back</button>
            <button disabled={(step === 0 && !firm.name.trim()) || (step === 1 && areas.length === 0) || pending} onClick={() => (step === 2 ? finish() : setStep(step + 1))} className={btn.primary}>{step === 2 ? (pending ? "Saving…" : "Save and finish") : "Continue"}</button>
          </div>
        )}
      </div>
    </AuthShell>
  );
}
