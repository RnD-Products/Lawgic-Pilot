import type { ResearchCase } from "@/lib/demo/research";
import { Badge } from "@/components/ui";

/** One research result. `level` keeps the heading outline valid where the card is used (h3 under a page section, h5 inside "Similar cases"). */
export default function ResearchCard({ r, relevance, action, level = 3 }: { r: ResearchCase; relevance?: number; action?: React.ReactNode; level?: 3 | 5 }) {
  const H = level === 3 ? "h3" : "h5";
  return (
    <article className="rounded-xl border border-transparent bg-muted p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <H className="font-medium">{r.name}</H>
          <p className="text-xs text-slate-500">{r.citation} · {r.court} · {r.jurisdiction} · {r.year}</p>
        </div>
        {relevance !== undefined && <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">{relevance}% relevant</span>}
      </div>
      <p className="mt-2 text-sm text-slate-700">{r.holding}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {r.verified ? <Badge tone="green">✓ Citation format checked (demo)</Badge> : <Badge tone="amber">Citation needs review</Badge>}
        <Badge>{r.area}</Badge>
        <span className="cursor-not-allowed text-xs text-slate-500" title="Links to the full opinion once a research provider is connected">Open full opinion ↗ (demo)</span>
        <span className="ml-auto">{action}</span>
      </div>
    </article>
  );
}
