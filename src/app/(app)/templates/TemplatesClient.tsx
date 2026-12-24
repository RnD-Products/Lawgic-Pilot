"use client";
import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { uploadDocuments } from "@/app/actions/cases";
import { MERGE_FIELDS, TEMPLATES, fillTemplate, type Template } from "@/lib/demo/templates";
import { fmtDate, today } from "@/lib/format";
import { Card, PageHeader, DemoBadge, btn, listRow, listWrap } from "@/components/ui";

type CaseLite = { id: string; title: string; number: string; court: string; judge: string; client: string; area: string; nextDate: string };
const KINDS = ["All", "Letter", "Pleading", "Court form", "Agreement"] as const;

export default function TemplatesClient({ cases, firm, lawyer, areas }: { cases: CaseLite[]; firm: string; lawyer: string; areas: string[] }) {
  const [library, setLibrary] = useState<Template[]>(TEMPLATES);
  const [area, setArea] = useState("All");
  const [kind, setKind] = useState<(typeof KINDS)[number]>("All");
  const [selected, setSelected] = useState(TEMPLATES[0].id);
  const [caseId, setCaseId] = useState(cases[0]?.id ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>();
  const [pending, start] = useTransition();
  const editor = useRef<HTMLTextAreaElement>(null);
  const t = library.find((x) => x.id === selected)!;
  const c = cases.find((x) => x.id === caseId);
  const shown = library.filter((x) => (area === "All" || x.area === area || x.area === "All") && (kind === "All" || x.kind === kind));
  const values: Record<string, string> = {
    "firm.name": firm, "lawyer.name": lawyer, today: fmtDate(today()),
    ...(c ? { "client.name": c.client, "case.title": c.title, "case.number": c.number, "case.court": c.court, "case.judge": c.judge, "case.nextDate": c.nextDate ? fmtDate(c.nextDate) : "" } : {}),
  };
  const preview = fillTemplate(t.body, values);
  const missing = [...t.body.matchAll(/\{\{([a-zA-Z.]+)\}\}/g)].map((m) => m[1]).filter((k, i, a) => a.indexOf(k) === i && !values[k]);
  const setBody = (body: string) => { setLibrary((l) => l.map((x) => (x.id === t.id ? { ...x, body } : x))); setMsg(undefined); };
  const insert = (f: string) => {
    const el = editor.current; const tag = `{{${f}}}`;
    if (!el) return setBody(t.body + tag);
    const s = el.selectionStart, e = el.selectionEnd;
    setBody(t.body.slice(0, s) + tag + t.body.slice(e));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + tag.length, s + tag.length); });
  };
  const generate = () => start(async () => {
    if (!c) return;
    const fd = new FormData();
    fd.set("files", new File([preview], `${t.name} - ${c.client}.txt`.replace(/[/\\]/g, "-"), { type: "text/plain" }));
    const r = await uploadDocuments(c.id, fd);
    setMsg(r.ok ? { ok: true, text: `Saved to ${c.title}` } : { ok: false, text: r.error });
  });

  return (
    <>
      <PageHeader title="Templates & court forms" subtitle="Fill letters, pleadings and forms from case data, then save them to the case." action={<DemoBadge label="Demo template library" />} />
      <div className="grid gap-6 lg:grid-cols-4">
        <Card className="p-0 lg:col-span-1">
          <div className="grid gap-3 px-6 pb-1 pt-6 text-sm">
            <label>Practice area<select value={area} onChange={(e) => setArea(e.target.value)} className="mt-1 w-full rounded-lg border border-transparent bg-muted px-3.5 text-sm text-ink placeholder:text-slate-400 transition hover:border-line focus:border-accent-500 focus:bg-surface h-10">
              <option>All</option>{[...new Set([...areas, ...TEMPLATES.map((x) => x.area).filter((a) => a !== "All")])].map((a) => <option key={a}>{a}</option>)}</select></label>
            <label>Type<select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className="mt-1 w-full rounded-lg border border-transparent bg-muted px-3.5 text-sm text-ink placeholder:text-slate-400 transition hover:border-line focus:border-accent-500 focus:bg-surface h-10">{KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
          </div>
          <ul className={listWrap}>
            {shown.length === 0 && <p className="p-4 text-sm text-slate-500">No templates for this filter.</p>}
            {shown.map((x) => (
              <li key={x.id}>
                <button onClick={() => { setSelected(x.id); setMsg(undefined); }} aria-current={x.id === selected} className={listRow(x.id === selected)}>
                  <span className="min-w-0"><span className={x.id === selected ? "font-semibold" : "font-medium"}>{x.name}</span>
                  <span className="mt-0.5 block text-xs text-slate-500">{x.kind} · {x.area === "All" ? "All areas" : x.area}</span></span>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="flex flex-col lg:col-span-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h2 className="font-semibold">{t.name}</h2><p className="text-xs text-slate-500">{t.kind}{t.kind === "Court form" && " · sample layout; check your court's current official form before filing"}</p></div>
            <label className="text-sm">Fill from case
              <select value={caseId} onChange={(e) => { setCaseId(e.target.value); setMsg(undefined); }} className="mt-1 block w-64 max-w-full rounded-lg border border-transparent bg-muted px-3.5 text-sm text-ink placeholder:text-slate-400 transition hover:border-line focus:border-accent-500 focus:bg-surface h-10">
                {cases.length === 0 && <option value="">No open cases</option>}
                {cases.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
              </select>
            </label>
          </div>
          <div className="mt-4 flex flex-wrap gap-1" aria-label="Insert merge field">
            {MERGE_FIELDS.map((f) => <button key={f} onClick={() => insert(f)} className="rounded-md border border-line bg-muted px-2 py-0.5 font-mono text-[11px] hover:bg-slate-100">{`{{${f}}}`}</button>)}
          </div>
          <div className="mt-3 grid flex-1 gap-4 md:grid-cols-2">
            <label className="flex flex-col text-sm font-medium">Template
              <textarea ref={editor} value={t.body} onChange={(e) => setBody(e.target.value)} rows={16} className="mt-1 block min-h-[22.5rem] w-full flex-1 resize-none rounded-lg border border-line bg-white p-4 font-mono text-xs font-normal leading-relaxed transition hover:border-slate-300 focus:border-accent-500" />
            </label>
            <div className="flex flex-col text-sm font-medium">Preview
              <pre tabIndex={0} aria-label="Document preview" className="mt-1 min-h-[22.5rem] flex-1 overflow-auto whitespace-pre-wrap rounded-lg border border-line bg-white p-4 font-serif text-sm font-normal leading-relaxed text-slate-800">{preview}</pre>
            </div>
          </div>
          {missing.length > 0 && <p className="mt-2 text-xs text-slate-700">Missing from this case: {missing.join(", ")}. They show as [field] in the document.</p>}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button disabled={!c || pending} onClick={generate} className={btn.primary}>{pending ? "Saving…" : "Generate document into case"}</button>
            {msg && <span className={`text-sm ${msg.ok ? "text-slate-700" : "text-rose-600"}`} role="status">{msg.text}{msg.ok && c && <> · <Link href={`/cases/${c.id}`} className="text-brand-600">Open case</Link></>}</span>}
          </div>
          <p className="mt-2 text-xs text-slate-500">Edits to templates are kept until you leave this page (demo). Generated documents are saved to the case for real.</p>
        </Card>
      </div>
    </>
  );
}
