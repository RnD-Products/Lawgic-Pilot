"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { CaseOption } from "@/lib/types";
import { SAMPLE_CASES, SAMPLE_DRAFT, checkCitations, searchCases, type CitationCheck } from "@/lib/demo/research";
import { useSavedResearch, toggleSaved } from "@/lib/saved-research";
import { Card, PageHeader, Badge, DemoBadge, fieldBlock } from "@/components/ui";
import ResearchCard from "@/components/ResearchCard";

type Past = { id: string; title: string; area: string; outcome: string; court: string; lead: string };
const field = fieldBlock;
const JURISDICTIONS = [...new Set(SAMPLE_CASES.map((r) => r.jurisdiction.split(" (")[0]))];
const LEVELS = ["Supreme", "Appellate", "Trial", "Federal"];
const STATUS: Record<CitationCheck["status"], { label: string; tone: string }> = {
  verified: { label: "Verified", tone: "green" }, review: { label: "Needs review", tone: "amber" }, not_found: { label: "Not found", tone: "red" },
};

export default function ResearchClient({ cases, pastMatters, areas }: { cases: CaseOption[]; pastMatters: Past[]; areas: string[] }) {
  const params = useSearchParams();
  const [caseId, setCaseId] = useState(cases.find((c) => c.id === params.get("case"))?.id ?? cases[0]?.id ?? "");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [f, setF] = useState({ jurisdiction: "", level: "", from: 2015, to: 2026, area: "" });
  const [draft, setDraft] = useState("");
  const [checks, setChecks] = useState<CitationCheck[]>();
  const saved = useSavedResearch()[caseId] ?? [];
  const results = useMemo(() => searchCases(query, f), [query, f]);
  const past = pastMatters.filter((p) => (!f.area || p.area === f.area) && (!query || p.title.toLowerCase().includes(query.toLowerCase()) || p.area.toLowerCase().includes(query.toLowerCase())));

  return (
    <>
      <PageHeader title="Research" subtitle="Find similar cases, check citations, and save authorities to a case." action={<DemoBadge label="Demo: fictional sample cases" />} />
      <div className="mb-4 rounded-lg bg-muted px-3 py-2 text-sm text-slate-700">
        Every case below is a made-up sample with a “Demo” citation, for trying the screens. Real search and citation verification arrive when a research provider is connected.
      </div>
      <div className="grid gap-6 lg:grid-cols-4">
        <Card className="lg:col-span-1">
          <form onSubmit={(e) => { e.preventDefault(); setQuery(q); }}>
            <label className="text-sm font-medium">Search
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. truck driver fatigue negligence" className={field} />
            </label>
            <button className="mt-2 w-full rounded-full bg-primary px-3 py-2 text-sm font-medium text-primary-ink">Search</button>
          </form>
          <div className="mt-5 grid gap-3 text-sm">
            <label>Jurisdiction<select value={f.jurisdiction} onChange={(e) => setF({ ...f, jurisdiction: e.target.value })} className={field}><option value="">All</option>{JURISDICTIONS.map((j) => <option key={j}>{j}</option>)}</select></label>
            <label>Court level<select value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} className={field}><option value="">All</option>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></label>
            <label>Practice area<select value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} className={field}><option value="">All</option>{areas.map((a) => <option key={a}>{a}</option>)}</select></label>
            <div className="grid grid-cols-2 gap-2">
              <label>From<input type="number" value={f.from} min={1950} max={f.to} onChange={(e) => setF({ ...f, from: Number(e.target.value) })} className={field} /></label>
              <label>To<input type="number" value={f.to} min={f.from} max={2100} onChange={(e) => setF({ ...f, to: Number(e.target.value) })} className={field} /></label>
            </div>
            <label>Save results to<select value={caseId} onChange={(e) => setCaseId(e.target.value)} className={field}>{cases.length === 0 && <option value="">No active cases</option>}{cases.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
          </div>
        </Card>

        <div className="space-y-6 lg:col-span-3">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">{results.length} result{results.length === 1 ? "" : "s"}{query && <span className="font-normal text-slate-500"> for “{query}”</span>}</h2>
              {caseId && saved.length > 0 && <Link href={`/cases/${caseId}`} className="text-sm text-brand-600">{saved.length} saved to case →</Link>}
            </div>
            <div className="mt-4 grid gap-3">
              {results.length === 0 && <p className="text-sm text-slate-500">No sample cases match. Try fewer words or clear a filter.</p>}
              {results.map((r) => (
                <ResearchCard key={r.id} r={r} relevance={r.relevance} action={caseId && (
                  <button onClick={() => toggleSaved(caseId, r.id)} className="rounded-full border border-line px-3 py-1 text-xs hover:bg-muted">{saved.includes(r.id) ? "✓ Saved to case" : "Save to case"}</button>
                )} />
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="font-semibold">Firm&apos;s past matters</h2>
            <p className="mt-1 text-xs text-slate-500">Your own closed cases, matched on practice area and search words.</p>
            <ul className="mt-3 divide-y divide-line">
              {past.length === 0 && <p className="py-2 text-sm text-slate-500">No closed matters match yet.</p>}
              {past.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <span><Link href={`/cases/${p.id}`} className="font-medium hover:text-brand-600">{p.title}</Link><span className="block text-xs text-slate-500">{p.area} · {p.court || "—"} · {p.lead}</span></span>
                  <Badge tone={p.outcome === "Won" || p.outcome === "Settled" ? "green" : "slate"}>{p.outcome}</Badge>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">Citation checker</h2>
              <button onClick={() => { setDraft(SAMPLE_DRAFT); setChecks(undefined); }} className="text-xs text-brand-600">Use sample draft</button>
            </div>
            <textarea value={draft} onChange={(e) => { setDraft(e.target.value); setChecks(undefined); }} rows={5} aria-label="Draft text"
              placeholder="Paste a brief or letter. Each citation is checked against the reporter." className="mt-3 w-full rounded-lg border border-transparent bg-muted px-3.5 py-3 text-sm transition hover:border-line focus:border-accent-500 focus:bg-surface" />
            <button disabled={!draft.trim()} onClick={() => setChecks(checkCitations(draft))} className="mt-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-ink disabled:opacity-40">Check citations</button>
            {checks && (
              <div className="mt-4">
                <p className="text-sm">{checks.length} citation{checks.length === 1 ? "" : "s"} found · {checks.filter((c) => c.status === "verified").length} verified · {checks.filter((c) => c.status === "review").length} need review · {checks.filter((c) => c.status === "not_found").length} not found</p>
                <ul className="mt-3 space-y-2">
                  {checks.length === 0 && <p className="text-sm text-slate-500">No citations found in this text.</p>}
                  {checks.map((c) => (
                    <li key={c.text} className="flex flex-col gap-1 rounded-xl border border-transparent bg-muted p-3 text-sm sm:flex-row sm:items-start sm:gap-3">
                      <Badge tone={STATUS[c.status].tone}>{STATUS[c.status].label}</Badge>
                      <span><span className="font-mono text-xs">{c.text}</span><span className="block text-slate-600">{c.note}</span></span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
