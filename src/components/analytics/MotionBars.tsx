import type { MotionStat } from "@/lib/demo/analytics";

/** Granted / partly granted / denied bars per motion type (judge analytics and the case Outlook). */
export function MotionBars({ motions }: { motions: MotionStat[] }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3 text-xs text-slate-500" aria-hidden>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-brand-600" />Granted</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-slate-400" />Partly granted</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-slate-200" />Denied</span>
      </div>
      {motions.map((m) => (
        <div key={m.type} className="text-sm">
          <div className="flex flex-wrap justify-between gap-2"><span>{m.type}</span><span className="text-xs text-slate-500">{m.n} rulings · median {m.medianDays} days</span></div>
          <div className="mt-1 flex h-3 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${m.type}: ${m.grant}% granted, ${m.partial}% partly granted, ${m.deny}% denied`}>
            <div className="bg-brand-600" style={{ width: `${m.grant}%` }} />
            <div className="bg-slate-400" style={{ width: `${m.partial}%` }} />
            <div className="bg-slate-200" style={{ width: `${m.deny}%` }} />
          </div>
          <div className="mt-0.5 text-xs text-slate-500">{m.grant}% granted · {m.partial}% partly · {m.deny}% denied</div>
        </div>
      ))}
    </div>
  );
}
