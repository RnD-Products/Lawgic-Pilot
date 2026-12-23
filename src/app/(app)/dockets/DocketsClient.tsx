"use client";
import { RefreshCw, Landmark, ScrollText, CalendarPlus, Send, Plus, Check, X, Building2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { CaseView } from "@/lib/types";
import { COURT_CONNECTIONS, FILING_STEPS, FILING_TYPES, docketFor, sampleFilings, type FilingStatus } from "@/lib/demo/dockets";
import { useFmt } from "@/lib/locale";
import { Card, PageHeader, Badge, DemoBadge, Modal, SectionTitle, EmptyState, btn, fieldBlock as field, field as inlineField } from "@/components/ui";

type Filing = { id: string; caseTitle: string; court: string; docs: { name: string; type: string }[]; fee: number; status: FilingStatus; at: string };
const STATUS_TONE: Record<FilingStatus, string> = { Submitted: "blue", "Under clerk review": "amber", Accepted: "green", Rejected: "red" };

export default function DocketsClient({ cases, todayIso }: { cases: CaseView[]; todayIso: string }) {
  const f = useFmt();
  const [caseId, setCaseId] = useState(cases[0]?.id ?? "");
  const c = cases.find((x) => x.id === caseId);
  const docket = useMemo(() => (c ? docketFor(c, todayIso) : { entries: [], suggestions: [] }), [c, todayIso]);
  const [added, setAdded] = useState<string[]>([]);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [filings, setFilings] = useState<Filing[]>(() => sampleFilings(cases));
  const [wizard, setWizard] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const track = (id: string) => {
    timers.current.push(setTimeout(() => setFilings((all) => all.map((x) => (x.id === id ? { ...x, status: "Under clerk review" } : x))), 2500));
    timers.current.push(setTimeout(() => setFilings((all) => all.map((x) => (x.id === id ? { ...x, status: "Accepted" } : x))), 6500));
  };
  const newCount = docket.entries.filter((e) => e.isNew).length;
  const suggestions = docket.suggestions.filter((s) => !dismissed.includes(s.id));

  return (
    <>
      <PageHeader title="Court dockets & e-filing" subtitle={<span className="flex flex-wrap items-center gap-2">Docket updates from connected courts, deadline suggestions, and e-filing. <DemoBadge label="Demo: simulated court data" /></span>}
        action={<>
          <button onClick={() => { setSyncing(true); timers.current.push(setTimeout(() => setSyncing(false), 1500)); }} disabled={syncing} className={btn.secondary}><RefreshCw size={16} aria-hidden className={syncing ? "animate-spin" : ""} />{syncing ? "Syncing…" : "Sync courts"}</button>
          <button onClick={() => setWizard(true)} disabled={!c} title={c ? undefined : "Add a case first"} className={btn.primary}><Plus size={16} aria-hidden />New filing</button>
        </>} />
      <Card className="mb-6">
        <SectionTitle icon={Landmark} title="Connected courts" subtitle={`${COURT_CONNECTIONS.filter((x) => x.status === "Connected").length} of ${COURT_CONNECTIONS.length} connected`} />
        <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {COURT_CONNECTIONS.map((cc) => (
            <li key={cc.id} className="flex gap-3 rounded-xl bg-muted p-4 text-sm">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-slate-600"><Building2 size={18} strokeWidth={1.75} aria-hidden /></span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2"><span className="font-medium leading-snug">{cc.name}</span>
                  <Badge dot tone={cc.status === "Connected" ? "green" : cc.status === "Syncing" ? "blue" : "amber"}>{syncing && cc.status === "Connected" ? "Syncing" : cc.status}</Badge></div>
                <p className="mt-1 text-xs text-slate-500">{cc.system} · {cc.cases} case{cc.cases === 1 ? "" : "s"} · synced {cc.lastSync}</p>
                {cc.status === "Needs login" && <button className="mt-2 text-xs font-medium text-accent-600 hover:underline" title="Demo: court portal sign-in arrives with the live integration">Reconnect (demo)</button>}
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <SectionTitle icon={ScrollText} title="Docket" subtitle={c ? `${c.number} · ${c.court}` : "No case selected"} action={cases.length > 0 && (
            <div className="flex items-center gap-2">
              {newCount > 0 && <Badge tone="blue" dot>{newCount} new</Badge>}
              <label className="sr-only" htmlFor="docket-case">Case</label>
              <select id="docket-case" value={caseId} onChange={(e) => setCaseId(e.target.value)} className={`${inlineField} w-64 rounded-full`}>{cases.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>
            </div>
          )} />
          {cases.length === 0 && <EmptyState icon={ScrollText} title="No cases to follow yet" hint="Add a case with a court and case number, and its docket shows up here." action={<Link href="/cases" className={btn.primary}>Go to cases</Link>} />}
          <ol className="divide-y divide-line">
            {docket.entries.map((e) => (
              <li key={e.id} className="flex items-start gap-4 py-3.5 text-sm">
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-xs font-semibold tabular-nums ${e.isNew ? "bg-brand-600 text-white" : "bg-muted text-slate-600"}`}>{e.no}</span>
                <span className="min-w-0 flex-1">
                  <span className="font-medium">{e.title}</span>{e.isNew && <span className="ml-2"><Badge tone="blue" dot>New</Badge></span>}
                  <span className="block text-xs text-slate-500">{f.date(e.date)} · filed by {e.filedBy} · {e.pages} pages</span>
                </span>
              </li>
            ))}
          </ol>
        </Card>

        <div className="min-w-0 space-y-6">
          <Card>
            <SectionTitle icon={CalendarPlus} title="Calendar suggestions" subtitle="From new docket entries. Check against court rules." />
            {suggestions.length === 0 && <EmptyState compact icon={CalendarPlus} title="Nothing new to add" hint="New deadlines appear when the docket changes." />}
            <ul className="space-y-2.5">
              {suggestions.map((s) => (
                <li key={s.id} className="rounded-xl bg-muted p-4 text-sm">
                  <p className="font-medium">{s.title}</p>
                  <p className="text-xs text-slate-500">{f.date(s.date)} · {s.rule} · from entry #{s.fromEntry}</p>
                  <div className="mt-3 flex gap-2">
                    {added.includes(s.id) ? <Badge tone="green"><Check size={12} aria-hidden />On calendar</Badge> : <>
                      <button onClick={() => setAdded([...added, s.id])} className={btn.smallPrimary}><CalendarPlus size={13} aria-hidden />Add to calendar</button>
                      <button onClick={() => setDismissed([...dismissed, s.id])} className={btn.small}>Dismiss</button>
                    </>}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <SectionTitle icon={Send} title="E-filing" subtitle={`${filings.length} filing${filings.length === 1 ? "" : "s"}`} />
            {filings.length === 0 && <EmptyState compact icon={Send} title="No filings yet" hint="Use New filing to send documents to a court." />}
            <ul className="divide-y divide-line">
              {filings.map((x) => (
                <li key={x.id} className="py-3 text-sm first:pt-0">
                  <div className="flex items-center justify-between gap-2"><span className="truncate font-medium">{x.docs[0]?.name}{x.docs.length > 1 && ` +${x.docs.length - 1}`}</span><Badge dot tone={STATUS_TONE[x.status]}>{x.status}</Badge></div>
                  <p className="text-xs text-slate-500">{x.caseTitle} · {x.court} · fee {f.money(x.fee)} · {x.at}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      {wizard && c && <FilingWizard c={c} onClose={() => setWizard(false)} onSubmit={(fl) => { setFilings([fl, ...filings]); track(fl.id); }} />}
    </>
  );
}

function FilingWizard({ c, onClose, onSubmit }: { c: CaseView; onClose: () => void; onSubmit: (f: Filing) => void }) {
  const f = useFmt();
  const [step, setStep] = useState(0);
  const [court, setCourt] = useState(COURT_CONNECTIONS.find((x) => x.name === c.court)?.name ?? COURT_CONNECTIONS[0].name);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const docs = c.docs.length ? c.docs.map((d) => ({ id: d.id, name: d.name })) : [{ id: "draft", name: "Draft motion (no documents in this case yet)" }];
  const chosen = Object.entries(picked).map(([id, type]) => ({ name: docs.find((d) => d.id === id)!.name, type }));
  const fee = chosen.reduce((s, d) => s + (FILING_TYPES.find((t) => t.type === d.type)?.fee ?? 0), 0);
  const service = chosen.length ? 5 : 0;
  const canNext = step === 0 ? !!court : step === 1 ? chosen.length > 0 : step === 3 ? confirm : true;
  const submit = () => {
    onSubmit({ id: crypto.randomUUID(), caseTitle: c.title, court, docs: chosen, fee: fee + service, status: "Submitted", at: "just now" });
    setStep(4);
  };

  return (
    <Modal onClose={onClose} labelledBy="filing-title" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-surface p-6">
        <div className="flex items-center justify-between gap-2"><h2 id="filing-title" className="font-semibold">New e-filing <span className="ml-1 align-middle"><DemoBadge label="Demo: nothing is filed" /></span></h2><button onClick={onClose} aria-label="Close" className={btn.icon}><X size={16} aria-hidden /></button></div>
        <ol className="mt-4 grid grid-cols-5 gap-1 text-center text-[11px] sm:text-xs" aria-label={`Step ${step + 1} of ${FILING_STEPS.length}`}>
          {FILING_STEPS.map((s, i) => <li key={s} aria-current={i === step ? "step" : undefined}><div className={`h-1.5 rounded-full ${i < step ? "bg-brand-600" : i === step ? "bg-brand-600" : "bg-slate-200"}`} /><span className={i === step ? "font-semibold" : "text-slate-500"}>{s}</span></li>)}
        </ol>
        <div className="mt-5 text-sm">
          {step === 0 && <label className="font-medium">Court<select value={court} onChange={(e) => setCourt(e.target.value)} className={field}>{COURT_CONNECTIONS.map((x) => <option key={x.id} disabled={x.status === "Needs login"}>{x.name}{x.status === "Needs login" ? " (reconnect first)" : ""}</option>)}</select>
            <span className="mt-2 block font-normal text-slate-500">Case: {c.title} · {c.number}</span></label>}
          {step === 1 && <ul className="space-y-2">{docs.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-transparent bg-muted p-2">
              <label className="flex min-w-0 flex-1 items-center gap-2"><input type="checkbox" checked={d.id in picked} onChange={(e) => { const n = { ...picked }; if (e.target.checked) n[d.id] = FILING_TYPES[0].type; else delete n[d.id]; setPicked(n); }} /><span className="truncate">{d.name}</span></label>
              {d.id in picked && <select aria-label={`Filing type for ${d.name}`} value={picked[d.id]} onChange={(e) => setPicked({ ...picked, [d.id]: e.target.value })} className="h-8 rounded-lg border border-transparent bg-surface px-2 text-xs focus:border-accent-500">{FILING_TYPES.map((t) => <option key={t.type}>{t.type}</option>)}</select>}
            </li>))}</ul>}
          {step === 2 && <table className="w-full"><tbody className="divide-y divide-line">
            {chosen.map((d) => <tr key={d.name}><td className="py-2">{d.name}<span className="block text-xs text-slate-500">{d.type}</span></td><td className="text-right tabular-nums">{f.money(FILING_TYPES.find((t) => t.type === d.type)?.fee ?? 0)}</td></tr>)}
            <tr><td className="py-2">E-filing service fee</td><td className="text-right tabular-nums">{f.money(service)}</td></tr>
            <tr className="font-semibold"><td className="py-2">Total</td><td className="text-right tabular-nums">{f.money(fee + service)}</td></tr>
          </tbody></table>}
          {step === 3 && <div className="space-y-2">
            <p><b>Court:</b> {court}</p><p><b>Case:</b> {c.title}</p>
            <p><b>Documents:</b> {chosen.map((d) => `${d.name} (${d.type})`).join(", ")}</p><p><b>Fees:</b> {f.money(fee + service)} (demo: not charged)</p>
            <label className="mt-3 flex items-start gap-2"><input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} className="mt-1" />I reviewed the documents and they are ready to file.</label>
          </div>}
          {step === 4 && <p className="rounded-lg bg-muted p-3 text-slate-700">Submitted (demo). Track its status under E-filing — it moves to clerk review and then accepted. <Link href={`/cases/${c.id}`} className="underline">Open case</Link></p>}
        </div>
        <div className="mt-5 flex justify-between gap-2">
          {step > 0 && step < 4 ? <button onClick={() => setStep(step - 1)} className={btn.secondary}>Back</button> : <span />}
          {step < 3 && <button disabled={!canNext} onClick={() => setStep(step + 1)} className={btn.primary}>Next</button>}
          {step === 3 && <button disabled={!canNext} onClick={submit} className={btn.primary}>Submit filing</button>}
          {step === 4 && <button onClick={onClose} className={btn.primary}>Done</button>}
        </div>
    </Modal>
  );
}
