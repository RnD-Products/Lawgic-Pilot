"use client";
import Link from "next/link";
import { SAMPLE_CASES, searchCases } from "@/lib/demo/research";
import { useSavedResearch, toggleSaved } from "@/lib/saved-research";
import { Card, DemoBadge } from "@/components/ui";
import ResearchCard from "./ResearchCard";

/** Case panel: sample cases in the same practice area, plus anything saved to this case from the Research page. */
export default function SimilarCases({ area, caseId }: { area: string; caseId: string }) {
  const saved = useSavedResearch()[caseId] ?? [];
  const results = searchCases("", { jurisdiction: "", level: "", from: 2000, to: 2100, area }).slice(0, 3);
  const savedCases = SAMPLE_CASES.filter((r) => saved.includes(r.id));
  const save = (id: string) => (
    <button onClick={() => toggleSaved(caseId, id)} className="rounded-full border border-line px-3 py-1 text-xs hover:bg-muted">
      {saved.includes(id) ? "✓ Saved to case" : "Save to case"}
    </button>
  );
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2"><h3 className="font-semibold">Similar cases</h3><DemoBadge label="Demo: sample cases, not real authorities" /></div>
        <Link href={`/research?case=${caseId}`} className="text-sm text-brand-600">Open research →</Link>
      </div>
      {savedCases.length > 0 && (
        <>
          <h4 className="mt-4 text-sm font-medium text-slate-500">Saved to this case</h4>
          <div className="mt-2 grid gap-3">{savedCases.map((r) => <ResearchCard key={r.id} r={r} level={5} action={save(r.id)} />)}</div>
        </>
      )}
      <h4 className="mt-4 text-sm font-medium text-slate-500">Suggested for {area}</h4>
      <div className="mt-2 grid gap-3">
        {results.length === 0 && <p className="text-sm text-slate-500">No sample cases for this practice area yet. Try the Research page.</p>}
        {results.map((r) => <ResearchCard key={r.id} r={r} level={5} relevance={r.relevance} action={save(r.id)} />)}
      </div>
    </Card>
  );
}
