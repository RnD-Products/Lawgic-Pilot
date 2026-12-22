"use client";
import Link from "next/link";
import type { CaseView } from "@/lib/types";
import { caseOutlook } from "@/lib/demo/analytics";
import { Card, DemoBadge, SourceChips, StatTile } from "@/components/ui";
import ResearchCard from "@/components/ResearchCard";
import { MotionBars } from "@/components/analytics/MotionBars";

export default function Outlook({ c }: { c: CaseView }) {
  const o = caseOutlook(c);
  return (
    <div className="space-y-6">
      <div role="note" className="rounded-xl bg-surface px-4 py-3 text-sm text-slate-700">
        <b>Analytics, not a guarantee.</b> These ranges come from patterns in similar past cases and court statistics. They are not a prediction of this case&apos;s result and must not be shared with the client as one.
      </div>
      <Card>
        <div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">Outcome ranges</h2><DemoBadge /></div>
        <ul className="mt-4 space-y-4">
          {o.ranges.map((r) => (
            <li key={r.label} className="text-sm">
              <div className="flex justify-between gap-2"><span>{r.label}</span><span className="font-medium tabular-nums">{r.low}–{r.high}%</span></div>
              <div className="relative mt-1 h-3 rounded-full bg-slate-100" role="img" aria-label={`${r.label}: between ${r.low} and ${r.high} percent`}>
                <div className={`absolute h-3 rounded-full opacity-80 ${r.tone}`} style={{ left: `${r.low}%`, width: `${Math.max(2, r.high - r.low)}%` }} />
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-slate-500">Wide bars mean less certainty. Ranges overlap and do not add up to 100%.</p>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="font-semibold">What drives these ranges</h3>
          <ul className="mt-3 space-y-3">
            {o.drivers.map((d) => (
              <li key={d.id} className="flex gap-2 text-sm">
                <span aria-label={d.effect === "up" ? "helps" : "hurts"} className={`mt-0.5 shrink-0 font-bold ${d.effect === "up" ? "text-slate-700" : "text-rose-600"}`}>{d.effect === "up" ? "▲" : "▼"}</span>
                <span>{d.text}<SourceChips sources={d.sources} /></span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <div className="flex items-center justify-between gap-2"><h3 className="font-semibold">{c.judge || "Assigned judge"}</h3><Link href="/analytics" className="text-sm text-brand-600">Full profile →</Link></div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <StatTile label="Median days to ruling" value={String(o.judge.medianDaysToRuling)} />
            <StatTile label="Reversal rate" value={`${o.judge.reversalRate}%`} />
          </div>
          <div className="mt-4"><MotionBars motions={o.judge.motions.slice(0, 3)} /></div>
        </Card>
      </div>
      <Card>
        <h3 className="font-semibold">Comparable cases</h3>
        <div className="mt-3 grid gap-3">
          {o.comparables.length === 0 && <p className="text-sm text-slate-500">No sample comparables for {c.area} yet.</p>}
          {o.comparables.map((r) => <ResearchCard key={r.id} r={r} />)}
        </div>
      </Card>
    </div>
  );
}
