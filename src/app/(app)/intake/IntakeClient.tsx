"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { createCase } from "@/app/actions/cases";
import { INTAKE_FIELDS, SAMPLE_SUBMISSIONS, conflictCheck, type IntakeField, type IntakeSubmission } from "@/lib/demo/intake";
import { TEMPLATES, fillTemplate } from "@/lib/demo/templates";
import { fmtDate, today } from "@/lib/format";
import { Card, PageHeader, Badge, DemoBadge, Tabs, ConfirmButton, Modal, btn, toast, fieldBlock as input, listRow, listWrap } from "@/components/ui";

type CaseLite = { id: string; title: string; client: string };
const TABS = ["Submissions", "Form builder"] as const;
const SIGN_STEPS = ["Draft", "Sent", "Viewed", "Signed"] as const;
const STATUS_TONE: Record<IntakeSubmission["status"], string> = {
  New: "blue", "Conflict check": "amber", "Engagement sent": "violet", Signed: "green", Converted: "slate", Declined: "red",
};

export default function IntakeClient({ cases, areas, firm, lawyer }: { cases: CaseLite[]; areas: string[]; firm: string; lawyer: string }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Submissions");
  const [subs, setSubs] = useState(SAMPLE_SUBMISSIONS);
  const [selected, setSelected] = useState(SAMPLE_SUBMISSIONS[0].id);
  const sub = subs.find((s) => s.id === selected)!;
  const update = (patch: Partial<IntakeSubmission>) => setSubs((all) => all.map((s) => (s.id === selected ? { ...s, ...patch } : s)));
  const params = useSearchParams();
  const [adding, setAdding] = useState(() => params.get("new") === "1");
  const addLead = (fd: FormData) => {
    const sub: IntakeSubmission = { ...SAMPLE_SUBMISSIONS[0], id: `new-${Date.now()}`, name: String(fd.get("name")), email: String(fd.get("email") ?? ""), area: String(fd.get("area")), otherParty: String(fd.get("otherParty") ?? "") || "Not given", summary: String(fd.get("summary") ?? "") || "Added by phone.", received: today(), status: "New" };
    setSubs((all) => [sub, ...all]); setSelected(sub.id); setTab("Submissions"); setAdding(false);
    toast(`${sub.name} added. Run a conflict check next.`);
  };

  return (
    <>
      <PageHeader title="Client intake" subtitle="Intake forms, conflict checks, engagement letters and e-signature." action={<><DemoBadge label="Demo: sample submissions" /><button type="button" onClick={() => setAdding(true)} className={btn.primary}><Plus size={16} aria-hidden />Add lead</button></>} />
      {adding && (
        <Modal onClose={() => setAdding(false)} labelledBy="add-lead" className="w-full max-w-lg rounded-2xl bg-surface p-6">
          <h2 id="add-lead" className="text-lg font-semibold">Add a lead</h2>
          <p className="text-sm text-slate-500">For enquiries by phone or in person. Web form submissions arrive here on their own.</p>
          <form action={addLead} className="mt-4 grid gap-3 text-sm">
            <label>Name<input name="name" required maxLength={150} className={input} /></label>
            <label>Email<input name="email" type="email" className={input} /></label>
            <label>Practice area<select name="area" className={input}>{areas.map((a) => <option key={a}>{a}</option>)}</select></label>
            <label>Other party<input name="otherParty" maxLength={150} className={input} placeholder="Used for the conflict check" /></label>
            <label>What happened<textarea name="summary" rows={3} maxLength={1000} className={`${input} h-auto py-2.5`} /></label>
            <div className="mt-2 flex justify-end gap-2"><button type="button" onClick={() => setAdding(false)} className={btn.secondary}>Cancel</button><button className={btn.primary}>Add lead</button></div>
          </form>
        </Modal>
      )}
      <Tabs tabs={TABS} value={tab} onChange={setTab} label="Intake sections">
      {tab === "Form builder" ? <FormBuilder areas={areas} firm={firm} /> : (
        <div className="grid gap-6 lg:grid-cols-5">
          <Card className="h-fit p-0 lg:col-span-2">
            <h2 className="px-5 pt-5 font-semibold">Submissions</h2>
            <ul className={`mt-2 ${listWrap}`}>
              {subs.map((s) => (
                <li key={s.id}>
                  <button onClick={() => setSelected(s.id)} aria-current={s.id === selected}
                    className={listRow(s.id === selected)}>
                    <span className="min-w-0"><span className={`block truncate ${s.id === selected ? "font-semibold" : "font-medium"}`}>{s.name}</span>
                    <span className="mt-0.5 block text-xs text-slate-500">{s.area} · {fmtDate(s.received)}</span></span>
                    <Badge tone={STATUS_TONE[s.status]}>{s.status}</Badge>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          <div className="space-y-6 lg:col-span-3">
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div><h2 className="font-semibold">{sub.name}</h2><p className="text-sm text-slate-500">{sub.email} · {sub.area}</p></div>
                {sub.status !== "Declined" && sub.status !== "Converted" && (
                  <ConfirmButton className="rounded-full border border-line px-3 py-1.5 text-xs text-rose-700 hover:bg-rose-50" confirmLabel="Decline matter" onConfirm={() => update({ status: "Declined" })}>Decline</ConfirmButton>
                )}
              </div>
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <div><dt className="text-slate-500">Other party</dt><dd>{sub.otherParty}</dd></div>
                <div><dt className="text-slate-500">Received</dt><dd>{fmtDate(sub.received)}</dd></div>
                <div className="sm:col-span-2"><dt className="text-slate-500">Summary</dt><dd>{sub.summary}</dd></div>
              </dl>
            </Card>
            <ConflictCheck key={`c-${sub.id}`} sub={sub} cases={cases} onRun={() => sub.status === "New" && update({ status: "Conflict check" })} />
            <Engagement key={`e-${sub.id}`} sub={sub} firm={firm} lawyer={lawyer} onStatus={(status) => update({ status })} />
            <Convert key={`v-${sub.id}`} sub={sub} areas={areas} onDone={() => update({ status: "Converted" })} />
          </div>
        </div>
      )}
      </Tabs>
    </>
  );
}

function ConflictCheck({ sub, cases, onRun }: { sub: IntakeSubmission; cases: CaseLite[]; onRun: () => void }) {
  const [matches, setMatches] = useState<ReturnType<typeof conflictCheck>>();
  const [cleared, setCleared] = useState(false);
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Conflict check</h2>
        <button onClick={() => { setMatches(conflictCheck(sub, cases)); setCleared(false); onRun(); }} className="rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-ink">{matches ? "Run again" : "Run conflict check"}</button>
      </div>
      <p className="mt-1 text-xs text-slate-500">Checks “{sub.name}” and “{sub.otherParty}” against every client and party in your {cases.length} cases.</p>
      {matches && (
        <div className="mt-4">
          {matches.length === 0 ? <p className="rounded-lg bg-muted px-3 py-2 text-sm text-slate-700">✓ No matches found.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead className="text-left text-slate-500"><tr><th className="py-2 font-medium">Name</th><th className="font-medium">Matches</th><th className="font-medium">In case</th><th className="font-medium">Strength</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {matches.map((m, i) => (
                    <tr key={i}>
                      <td className="py-2">{m.name}</td>
                      <td>{m.against}<span className="block text-xs text-slate-500">{m.relation}</span></td>
                      <td><Link href={`/cases/${m.caseId}`} className="hover:text-brand-600">{m.caseTitle}</Link></td>
                      <td><Badge tone={m.strength === "Exact" ? "red" : m.strength === "Strong" ? "amber" : "slate"}>{m.strength}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {matches.length > 0 && (
            <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" checked={cleared} onChange={(e) => setCleared(e.target.checked)} className="mt-1" />
              I reviewed these matches and there is no conflict (or a written waiver is on file).</label>
          )}
        </div>
      )}
    </Card>
  );
}

function Engagement({ sub, firm, lawyer, onStatus }: { sub: IntakeSubmission; firm: string; lawyer: string; onStatus: (s: IntakeSubmission["status"]) => void }) {
  const [step, setStep] = useState(sub.status === "Engagement sent" ? 1 : sub.status === "Signed" ? 3 : 0);
  const [show, setShow] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const letter = fillTemplate(TEMPLATES[0].body, {
    today: fmtDate(today()), "client.name": sub.name, "firm.name": firm, "lawyer.name": lawyer,
    "case.title": `${sub.name} — ${sub.area} matter`, "case.court": "the appropriate court",
  });
  const send = () => {
    setStep(1); onStatus("Engagement sent");
    timers.current.push(setTimeout(() => setStep(2), 2500), setTimeout(() => { setStep(3); onStatus("Signed"); }, 5500));
  };
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2"><h2 className="font-semibold">Engagement letter</h2><DemoBadge label="Demo e-signature" /></div>
        <button onClick={() => setShow(!show)} className="text-xs text-brand-600">{show ? "Hide letter" : "Preview letter"}</button>
      </div>
      {show && <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-3 font-sans text-sm text-slate-700">{letter}</pre>}
      <ol className="mt-4 grid grid-cols-4 gap-1" aria-label="E-signature status">
        {SIGN_STEPS.map((s, i) => (
          <li key={s} className="text-center text-xs">
            <div className={`h-1.5 rounded-full ${i <= step ? "bg-accent-500" : "track-hatch"}`} />
            <span className={`mt-1 block ${i === step ? "font-semibold" : "text-slate-500"}`}>{s}</span>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        {step === 0 && <button onClick={send} className="rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-ink">Send for e-signature to {sub.email}</button>}
        {step === 1 && <span className="text-slate-600">Sent. Waiting for {sub.name} to open it…</span>}
        {step === 2 && <span className="text-slate-600">Viewed by {sub.name}. Waiting for signature…</span>}
        {step === 3 && <span className="text-slate-700">✓ Signed. A signed copy is filed when the matter becomes a case.</span>}
      </div>
    </Card>
  );
}

function Convert({ sub, areas, onDone }: { sub: IntakeSubmission; areas: string[]; onDone: () => void }) {
  const [state, action, pending] = useActionState(createCase, undefined);
  const area = areas.includes(sub.area) ? sub.area : areas[0];
  return (
    <Card>
      <h2 className="font-semibold">Convert to case</h2>
      <p className="mt-1 text-sm text-slate-500">Creates a real case with {sub.name} as the client. You&apos;ll be taken to the new case.</p>
      <form action={(fd) => { onDone(); return action(fd); }} className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
        <label className="sm:col-span-2">Case title<input name="title" required defaultValue={`${sub.name} v. ${sub.otherParty}`} className={input} /></label>
        <label>Practice area<select name="practiceArea" defaultValue={area} className={input}>{areas.map((a) => <option key={a}>{a}</option>)}</select></label>
        <label>Client email<input name="clientEmail" type="email" defaultValue={sub.email} className={input} /></label>
        <input type="hidden" name="clientName" value={sub.name} />
        <div className="flex items-end sm:col-span-2">
          <button disabled={pending || sub.status === "Declined"} className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-ink disabled:opacity-40">{pending ? "Creating…" : "Create case"}</button>
        </div>
      </form>
      {state && !state.ok && <p className="mt-2 text-sm text-rose-600" role="alert">{state.error}</p>}
    </Card>
  );
}

function FormBuilder({ areas, firm }: { areas: string[]; firm: string }) {
  const [area, setArea] = useState(areas[0]);
  const [forms, setForms] = useState<Record<string, IntakeField[]>>({});
  const fields = forms[area] ?? INTAKE_FIELDS[area] ?? INTAKE_FIELDS.default;
  const set = (f: IntakeField[]) => setForms({ ...forms, [area]: f });
  const [label, setLabel] = useState("");
  const [type, setType] = useState<IntakeField["type"]>("text");
  const [copied, setCopied] = useState(false);
  const slug = area.toLowerCase().replace(/[^a-z]+/g, "-");
  const move = (i: number, d: number) => { const f = [...fields]; const [x] = f.splice(i, 1); f.splice(i + d, 0, x); set(f); };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <label className="text-sm font-medium">Practice area
          <select value={area} onChange={(e) => setArea(e.target.value)} className={input}>{areas.map((a) => <option key={a}>{a}</option>)}</select>
        </label>
        <h3 className="mt-5 font-semibold">Fields</h3>
        <ul className="mt-2 divide-y divide-line">
          {fields.map((f, i) => (
            <li key={f.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
              <span className="min-w-0 flex-1">{f.label} <span className="text-xs text-slate-500">({f.type})</span></span>
              <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={f.required} onChange={(e) => set(fields.map((x) => (x.id === f.id ? { ...x, required: e.target.checked } : x)))} /> Required</label>
              <button aria-label={`Move ${f.label} up`} disabled={i === 0} onClick={() => move(i, -1)} className="px-1 text-slate-500 disabled:opacity-30">↑</button>
              <button aria-label={`Move ${f.label} down`} disabled={i === fields.length - 1} onClick={() => move(i, 1)} className="px-1 text-slate-500 disabled:opacity-30">↓</button>
              <button aria-label={`Remove ${f.label}`} disabled={f.id === "name" || f.id === "email"} onClick={() => set(fields.filter((x) => x.id !== f.id))} className="px-1 text-rose-600 disabled:opacity-30">✕</button>
            </li>
          ))}
        </ul>
        <form className="mt-3 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (!label.trim()) return; set([...fields, { id: crypto.randomUUID(), label: label.trim(), type, required: false }]); setLabel(""); }}>
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="New question" aria-label="New question" className="min-w-40 flex-1 rounded-lg border border-line bg-muted focus:border-brand-500 focus:bg-surface px-3 py-2 text-sm" />
          <select value={type} onChange={(e) => setType(e.target.value as IntakeField["type"])} aria-label="Answer type" className="rounded-lg border border-line bg-muted focus:border-brand-500 focus:bg-surface px-2 py-2 text-sm">
            {["text", "email", "phone", "date", "textarea"].map((t) => <option key={t}>{t}</option>)}
          </select>
          <button className="rounded-full bg-primary px-3 py-2 text-sm font-medium text-primary-ink">Add</button>
        </form>
        <div className="mt-5 flex flex-wrap items-center gap-2 rounded-lg bg-muted p-3 text-sm">
          <span className="min-w-0 flex-1 truncate font-mono text-xs">lawgicpilot.com/intake/{slug}</span>
          <button onClick={() => setCopied(true)} className="rounded-full border border-line bg-surface px-3 py-1 text-xs">{copied ? "Copied (demo)" : "Copy public link"}</button>
        </div>
      </Card>
      <Card>
        <p className="text-xs uppercase tracking-wide text-slate-500">Client preview</p>
        <div className="mx-auto mt-3 max-w-md">
          <p className="text-sm text-slate-500">{firm}</p>
          <h3 className="text-lg font-semibold">{area} — tell us about your situation</h3>
          <div className="mt-4 grid gap-3 text-sm">
            {fields.map((f) => (
              <label key={f.id}>{f.label}{f.required && <span className="text-rose-600"> *</span>}
                {f.type === "textarea" ? <textarea rows={3} disabled className={input} />
                  : f.type === "select" ? <select disabled className={input}>{f.options?.map((o) => <option key={o}>{o}</option>)}</select>
                  : <input disabled type={f.type === "phone" ? "tel" : f.type} className={input} />}
              </label>
            ))}
            <button disabled className="rounded-full bg-primary px-4 py-2 font-medium text-primary-ink opacity-60">Submit</button>
            <p className="text-xs text-slate-500">Submitting does not create a lawyer–client relationship. Please don&apos;t include confidential details until we confirm there is no conflict.</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
