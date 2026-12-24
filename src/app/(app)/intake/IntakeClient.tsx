"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, BellRing, SearchCheck, FileSignature, Briefcase, CalendarDays } from "lucide-react";
import { createCase } from "@/app/actions/cases";
import { addLead as addLeadAction, updateLead, deleteLead } from "@/app/actions/intake";
import { INTAKE_FIELDS, conflictCheck, type IntakeField, type IntakeSubmission } from "@/lib/demo/intake";
import { TEMPLATES, fillTemplate } from "@/lib/demo/templates";
import { fmtDate, today } from "@/lib/format";
import { Card, PageHeader, Badge, Tabs, ConfirmButton, Modal, EmptyState, btn, toast, fieldBlock as input, listRow, listWrap, SectionTitle } from "@/components/ui";
import { Inbox } from "lucide-react";

type CaseLite = { id: string; title: string; client: string };
const ALL_TABS = ["Board", "Submissions", "Form builder"] as const;
const BOARD: IntakeSubmission["status"][] = ["New", "Conflict check", "Engagement sent", "Signed", "Converted", "Declined"];
const addDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
function FollowUp({ date, short }: { date?: string; short?: boolean }) {
  if (!date) return null;
  const t = today(), late = date < t, now = date === t;
  return <span className={`inline-flex items-center gap-1 shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${late ? "bg-rose-50 text-rose-700" : now ? "bg-amber-50 text-amber-800" : "bg-muted text-slate-600"}`}><BellRing size={11} aria-hidden />{late ? (short ? "Overdue" : "Follow-up overdue") : now ? (short ? "Today" : "Follow up today") : short ? fmtDate(date).replace(/, \d{4}$/, "") : `Follow up ${fmtDate(date)}`}</span>;
}
const STAGE_COLOR: Record<IntakeSubmission["status"], string> = {
  New: "#9db3b0", "Conflict check": "#6e9893", "Engagement sent": "#3f7a72", Signed: "#40ce82", Converted: "#0c2426", Declined: "#c3cbca",
};
const STATUS_TONE: Record<IntakeSubmission["status"], string> = {
  New: "blue", "Conflict check": "amber", "Engagement sent": "violet", Signed: "green", Converted: "slate", Declined: "red",
};

export default function IntakeClient({ leads, cases, areas, firm, lawyer, preview }: { leads: IntakeSubmission[]; cases: CaseLite[]; areas: string[]; firm: string; lawyer: string; preview: boolean }) {
  const TABS = preview ? ALL_TABS : ALL_TABS.filter((t) => t !== "Form builder");
  const router = useRouter();
  const [tab, setTab] = useState<(typeof ALL_TABS)[number]>("Board");
  // Leads come from the server; local edits show at once and the page refreshes behind them.
  const [local, setLocal] = useState<Record<string, Partial<IntakeSubmission>>>({});
  const subs = leads.map((l) => ({ ...l, ...local[l.id] }));
  const [selected, setSelected] = useState(leads[0]?.id ?? "");
  const sub = subs.find((s) => s.id === selected) ?? subs[0];
  const update = async (patch: Partial<IntakeSubmission>) => {
    if (!sub) return;
    const id = sub.id;
    setLocal((m) => ({ ...m, [id]: { ...m[id], ...patch } }));
    const r = await updateLead(id, { ...(patch.status ? { status: patch.status } : {}), ...("followUp" in patch ? { followUpAt: patch.followUp ?? null } : {}) });
    if (!r.ok) { toast(r.error); setLocal((m) => { const n = { ...m }; delete n[id]; return n; }); }
    router.refresh();
  };
  const params = useSearchParams();
  const [adding, setAdding] = useState(() => params.get("new") === "1");
  const [addError, setAddError] = useState<string>();
  const addLead = async (fd: FormData) => {
    const r = await addLeadAction(fd);
    if (!r.ok) { setAddError(r.error); return; }
    setAddError(undefined); setAdding(false); if (r.id) setSelected(r.id); setTab("Submissions");
    toast(`${String(fd.get("name"))} added. Run a conflict check next.`);
    router.refresh();
  };

  return (
    <>
      <PageHeader title="Client intake" subtitle="Intake forms, conflict checks, engagement letters and e-signature." action={<button type="button" onClick={() => setAdding(true)} className={btn.primary}><Plus size={16} aria-hidden />Add lead</button>} />
      {adding && (
        <Modal onClose={() => setAdding(false)} labelledBy="add-lead" className="w-full max-w-lg rounded-2xl bg-surface p-6">
          <h2 id="add-lead" className="text-lg font-semibold">Add a lead</h2>
          <p className="text-sm text-slate-500">For enquiries by phone, email, referral or in person.</p>
          <form action={addLead} className="mt-4 grid gap-3 text-sm">
            <label>Name<input name="name" required maxLength={150} className={input} /></label>
            <div className="grid grid-cols-2 gap-3">
              <label>Email<input name="email" type="email" className={input} /></label>
              <label>Phone<input name="phone" type="tel" maxLength={40} className={input} /></label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label>Practice area<select name="practiceArea" className={input}>{areas.map((a) => <option key={a}>{a}</option>)}</select></label>
              <label>How they found you<select name="source" className={input}>{["Phone", "Walk-in", "Referral", "Email", "Website form"].map((a) => <option key={a}>{a}</option>)}</select></label>
            </div>
            <label>Other party<input name="otherParty" maxLength={150} className={input} placeholder="Used for the conflict check" /></label>
            <label>What happened<textarea name="matter" rows={3} maxLength={2000} className={`${input} h-auto py-2.5`} /></label>
            {addError && <p className="text-sm text-rose-600" role="alert">{addError}</p>}
            <div className="mt-2 flex justify-end gap-2"><button type="button" onClick={() => setAdding(false)} className={btn.secondary}>Cancel</button><button className={btn.primary}>Add lead</button></div>
          </form>
        </Modal>
      )}
      <Tabs tabs={TABS} value={tab} onChange={setTab} label="Intake sections">
      {tab === "Board" ? (
        <div className="-mx-1 overflow-x-auto pb-2">
          <div className="grid min-w-[1260px] grid-cols-6 gap-3 px-1 lg:min-w-[1080px]">
            {BOARD.map((st) => {
              const items = subs.filter((x) => x.status === st);
              return (
                <section key={st} aria-label={st} className="flex min-h-[calc(100dvh-340px)] min-w-0 flex-col rounded-2xl bg-[#f6f7f7] p-2 ring-1 ring-[#0c2426]/[0.05]">
                  <h2 className="mb-2 flex h-11 items-center justify-between gap-2 rounded-xl bg-white px-3 font-sans text-[13px] font-semibold text-ink shadow-[0_1px_2px_rgba(12,36,38,0.06)]">
                    <span className="flex min-w-0 items-center gap-2"><span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: STAGE_COLOR[st] }} /><span className="truncate">{st}</span>
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1.5 font-sans text-[11px] font-semibold leading-none tabular-nums text-white" style={{ background: STAGE_COLOR[st] === "#c3cbca" || STAGE_COLOR[st] === "#9db3b0" ? "#6b7f7d" : STAGE_COLOR[st] === "#40ce82" ? "#1f8a52" : STAGE_COLOR[st] }}>{items.length}</span></span>
                    {st === "New" && <button type="button" onClick={() => setAdding(true)} aria-label="Add a lead" className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-muted hover:text-ink"><Plus size={14} aria-hidden /></button>}
                  </h2>
                  <ul className="grid min-w-0 grid-cols-1 gap-2">
                    {items.map((x) => (
                      <li key={x.id}>
                        <button type="button" onClick={() => { setSelected(x.id); setTab("Submissions"); }} className="w-full rounded-xl bg-surface p-3.5 text-left text-sm shadow-[0_1px_2px_rgba(12,36,38,0.06),0_6px_16px_-10px_rgba(12,36,38,0.18)] ring-1 ring-[#0c2426]/[0.04] transition hover:-translate-y-0.5 hover:shadow-[0_2px_4px_rgba(12,36,38,0.06),0_14px_26px_-12px_rgba(12,36,38,0.26)] focus-visible:ring-2 focus-visible:ring-[#0c2426]">
                          <span className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                            <span className="truncate rounded-md border border-[#0c2426]/10 px-1.5 py-0.5 font-medium text-slate-600">{x.area}</span>
                            <span className="inline-flex shrink-0 items-center gap-1"><CalendarDays size={11} aria-hidden />{fmtDate(x.received).replace(/, \d{4}$/, "")}</span>
                          </span>
                          <span className="mt-2.5 block truncate font-semibold text-ink">{x.name}</span>
                          {x.summary && <span className="mt-1 block text-xs leading-snug text-slate-500 line-clamp-2">{x.summary}</span>}
                          <span className="mt-3 flex items-center justify-between gap-2 border-t border-dashed border-[#0c2426]/12 pt-2.5">
                            <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#e6f0ee] text-[10px] font-semibold text-[#0c2426]">{x.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
                            {x.followUp ? <FollowUp date={x.followUp} short /> : <span className="truncate text-[11px] text-slate-500">{x.otherParty && x.otherParty !== "—" ? `vs ${x.otherParty}` : "No other party"}</span>}
                          </span>
                        </button>
                      </li>
                    ))}
                    {items.length === 0 && <li className="grid place-items-center gap-1.5 rounded-xl border border-dashed border-[#0c2426]/15 px-3 py-7 text-center text-xs text-slate-500"><Inbox size={16} aria-hidden className="text-slate-400" />No leads here</li>}
                  </ul>
                  {st === "New" && <button type="button" onClick={() => setAdding(true)} className="mt-2 flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-slate-500 transition hover:bg-white hover:text-ink"><Plus size={13} aria-hidden />Add lead</button>}
                </section>
              );
            })}
          </div>
        </div>
      ) : tab === "Form builder" ? <FormBuilder areas={areas} firm={firm} /> : !sub ? (
        <EmptyState icon={Inbox} title="No leads yet" hint="When someone asks about hiring you, add them here to run a conflict check and send an engagement letter." action={<button type="button" onClick={() => setAdding(true)} className={btn.primary}><Plus size={16} aria-hidden />Add lead</button>} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <Card className="p-0 lg:col-span-2">
            <h2 className="px-5 pt-5 font-semibold">Submissions</h2>
            <ul className={`mt-2 ${listWrap}`}>
              {subs.map((s) => (
                <li key={s.id}>
                  <button onClick={() => setSelected(s.id)} aria-current={s.id === selected}
                    className={listRow(s.id === selected)}>
                    <span className="min-w-0"><span className={`block truncate ${s.id === selected ? "font-semibold" : "font-medium"}`}>{s.name}</span>
                    <span className="mt-0.5 block text-xs text-slate-500">{s.area} · {fmtDate(s.received)}</span>{s.followUp && <span className="mt-0.5 block"><FollowUp date={s.followUp} /></span>}</span>
                    <Badge tone={STATUS_TONE[s.status]}>{s.status}</Badge>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          <div className="space-y-6 lg:col-span-3">
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div><h2 className="font-semibold">{sub.name}</h2><p className="text-sm text-slate-500">{[sub.email, sub.phone, sub.area].filter(Boolean).join(" · ")}</p></div>
                <div className="flex flex-wrap gap-2">
                  {sub.status === "Declined" && <button type="button" onClick={() => update({ status: "New" })} className="rounded-full border border-line px-3 py-1.5 text-xs hover:bg-muted">Reopen</button>}
                  {sub.status !== "Declined" && sub.status !== "Converted" && (
                    <ConfirmButton className="rounded-full border border-line px-3 py-1.5 text-xs text-rose-700 hover:bg-rose-50" confirmLabel="Decline matter" onConfirm={() => update({ status: "Declined" })}>Decline</ConfirmButton>
                  )}
                  {sub.status !== "Converted" && (
                    <ConfirmButton className="rounded-full border border-line px-3 py-1.5 text-xs text-slate-600 hover:bg-muted" confirmLabel="Delete lead"
                      onConfirm={async () => { const r = await deleteLead(sub.id); if (!r.ok) return toast(r.error); toast(`${sub.name} deleted`); setSelected(""); router.refresh(); }}>Delete</ConfirmButton>
                  )}
                </div>
              </div>
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <div><dt className="text-slate-500">Other party</dt><dd>{sub.otherParty || "Not given"}</dd></div>
                <div><dt className="text-slate-500">Received</dt><dd>{fmtDate(sub.received)}{sub.source ? ` · ${sub.source}` : ""}</dd></div>
                <div className="sm:col-span-2"><dt className="text-slate-500">Summary</dt><dd>{sub.summary}</dd></div>
              </dl>
              {sub.status !== "Declined" && sub.status !== "Converted" && (
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4 text-sm">
                  <span className="mr-1 text-slate-500">Follow up</span>
                  {([["Tomorrow", 1], ["In 3 days", 3], ["Next week", 7]] as const).map(([l, n]) => (
                    <button key={l} type="button" aria-pressed={sub.followUp === addDays(n)} onClick={() => { update({ followUp: addDays(n) }); toast(`Follow-up set for ${fmtDate(addDays(n))}`); }}
                      className={`h-8 rounded-full px-3 text-xs transition ${sub.followUp === addDays(n) ? "bg-[#0c2426] font-medium text-white" : "border border-[#0c2426]/20 bg-white hover:border-[#0c2426]/40"}`}>{l}</button>
                  ))}
                  {sub.followUp && <><FollowUp date={sub.followUp} /><button type="button" onClick={() => update({ followUp: undefined })} className="text-xs text-slate-500 hover:underline">Clear</button></>}
                </div>
              )}
            </Card>
            <ConflictCheck key={`c-${sub.id}`} sub={sub} cases={cases} onRun={() => sub.status === "New" && update({ status: "Conflict check" })} />
            <Engagement key={`e-${sub.id}`} sub={sub} firm={firm} lawyer={lawyer} onStatus={(status) => update({ status })} />
            <Convert key={`v-${sub.id}`} sub={sub} areas={areas} />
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
      <SectionTitle icon={SearchCheck} title="Conflict check" subtitle="Against every client and opposing party on file" action={<button onClick={() => { setMatches(conflictCheck(sub, cases)); setCleared(false); onRun(); }} className={btn.smallPrimary}>{matches ? "Run again" : "Run conflict check"}</button>} />
      <p className="mt-1 text-xs text-slate-500">Checks “{sub.name}”{sub.otherParty ? <> and “{sub.otherParty}”</> : null} against every client and party in your {cases.length} cases.</p>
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

const LETTER_STEPS = ["Draft", "Sent", "Signed"] as const;

/** The firm sends the letter from its own email or e-signature tool and records each step here. */
function Engagement({ sub, firm, lawyer, onStatus }: { sub: IntakeSubmission; firm: string; lawyer: string; onStatus: (s: IntakeSubmission["status"]) => void }) {
  const step = sub.status === "Engagement sent" ? 1 : sub.status === "Signed" || sub.status === "Converted" ? 2 : 0;
  const [show, setShow] = useState(false);
  const letter = fillTemplate(TEMPLATES[0].body, {
    today: fmtDate(today()), "client.name": sub.name, "firm.name": firm, "lawyer.name": lawyer,
    "case.title": `${sub.name} — ${sub.area} matter`, "case.court": "the appropriate court",
  });
  const copy = async () => { try { await navigator.clipboard.writeText(letter); toast("Letter copied. Paste it into your email or e-signature tool."); } catch { toast("Couldn't copy. Open the letter and select the text."); } };
  const closed = sub.status === "Declined";
  return (
    <Card>
      <SectionTitle icon={FileSignature} title="Engagement letter" subtitle="Filled from this lead, ready to sign" action={<div className="flex gap-3 text-xs"><button onClick={() => setShow(!show)} className="text-brand-600">{show ? "Hide letter" : "Preview letter"}</button><button onClick={copy} className="text-brand-600">Copy letter</button></div>} />
      {show && <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-3 font-sans text-sm text-slate-700">{letter}</pre>}
      <ol className="mt-4 grid grid-cols-3 gap-1" aria-label="Engagement letter status">
        {LETTER_STEPS.map((s, i) => (
          <li key={s} className="text-center text-xs" aria-current={i === step ? "step" : undefined}>
            <div className={`h-1.5 rounded-full ${i <= step ? "bg-[#0c2426]" : "bg-muted"}`} />
            <span className={`mt-1 block ${i === step ? "font-semibold" : "text-slate-500"}`}>{s}</span>
          </li>
        ))}
      </ol>
      {!closed && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          {step === 0 && <><span className="text-slate-600">Send the letter from your email or e-signature tool, then:</span><button onClick={() => onStatus("Engagement sent")} className={btn.smallPrimary}>Mark as sent</button></>}
          {step === 1 && <><span className="text-slate-600">Waiting for {sub.name} to sign.</span><button onClick={() => onStatus("Signed")} className={btn.smallPrimary}>Mark as signed</button><button onClick={() => onStatus("New")} className="text-xs text-slate-500 hover:underline">Undo</button></>}
          {step === 2 && <span className="text-slate-700">✓ Signed. File the signed copy in the case once it&apos;s created.</span>}
        </div>
      )}
    </Card>
  );
}

function Convert({ sub, areas }: { sub: IntakeSubmission; areas: string[] }) {
  const [state, action, pending] = useActionState(createCase, undefined);
  const area = areas.includes(sub.area) ? sub.area : areas[0];
  if (sub.caseId) return (
    <Card>
      <SectionTitle icon={Briefcase} title="Converted to a case" className="mb-3" />
      <p className="text-sm text-slate-500">{sub.name} is now a client. <Link href={`/cases/${sub.caseId}`} className="font-medium text-brand-600 hover:underline">Open the case →</Link></p>
    </Card>
  );
  return (
    <Card>
      <SectionTitle icon={Briefcase} title="Convert to case" className="mb-3" />
      <p className="text-sm text-slate-500">Creates a real case with {sub.name} as the client. You&apos;ll be taken to the new case.</p>
      <form action={action} className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
        <label className="sm:col-span-2">Case title<input name="title" required defaultValue={sub.otherParty ? `${sub.name} v. ${sub.otherParty}` : `${sub.name} — ${sub.area}`} className={input} /></label>
        <label>Practice area<select name="practiceArea" defaultValue={area} className={input}>{areas.map((a) => <option key={a}>{a}</option>)}</select></label>
        <label>Client email<input name="clientEmail" type="email" defaultValue={sub.email} className={input} /></label>
        <input type="hidden" name="clientName" value={sub.name} />
        <input type="hidden" name="leadId" value={sub.id} />
        <div className="flex items-end sm:col-span-2">
          {sub.status === "Declined" ? <p className="text-sm text-slate-500">Reopen this lead to turn it into a case.</p>
            : <button disabled={pending} className={btn.primary}>{pending ? "Creating…" : "Create case"}</button>}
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
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="New question" aria-label="New question" className="min-w-40 flex-1 rounded-lg border border-transparent bg-muted px-3.5 text-sm text-ink placeholder:text-slate-400 transition hover:border-line focus:border-accent-500 focus:bg-surface h-10" />
          <select value={type} onChange={(e) => setType(e.target.value as IntakeField["type"])} aria-label="Answer type" className="rounded-lg border border-transparent bg-muted px-3.5 text-sm text-ink placeholder:text-slate-400 transition hover:border-line focus:border-accent-500 focus:bg-surface h-10">
            {["text", "email", "phone", "date", "textarea"].map((t) => <option key={t}>{t}</option>)}
          </select>
          <button className={btn.primary}>Add</button>
        </form>
        <div className="mt-5 flex flex-wrap items-center gap-2 rounded-lg bg-muted p-3 text-sm">
          <span className="min-w-0 flex-1 truncate font-mono text-xs">lawgicpilot.com/intake/{slug}</span>
          <button onClick={() => setCopied(true)} className="rounded-full border border-line bg-surface px-3 py-1 text-xs">{copied ? "Copied (preview)" : "Copy public link"}</button>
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
            <button disabled className={btn.primary}>Submit</button>
            <p className="text-xs text-slate-500">Submitting does not create a lawyer–client relationship. Please don&apos;t include confidential details until we confirm there is no conflict.</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
