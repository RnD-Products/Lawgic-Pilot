// Small, dependency-free SVG charts (server-rendered). Colours come from the theme tokens in globals.css.

type Pt = [number, number];

/** Smooth line through points (Catmull-Rom converted to cubic Béziers). */
function smooth(pts: Pt[]) {
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

/** Thin trend line for stat cards. Decorative: the number next to it carries the meaning. */
export function Sparkline({ values, className = "h-10 w-24" }: { values: number[]; className?: string }) {
  const W = 96, H = 40, max = Math.max(...values, 1), min = Math.min(...values, 0);
  const pts: Pt[] = values.map((v, i) => [(i / Math.max(values.length - 1, 1)) * W, H - 4 - ((v - min) / (max - min || 1)) * (H - 8)]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} aria-hidden preserveAspectRatio="none">
      <path d={smooth(pts)} fill="none" stroke="var(--color-slate-400)" strokeWidth="1.75" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export type Series = { name: string; color: string; values: number[] };

/** Area chart with soft gradient fills, light gridlines, month labels and a legend. */
export function AreaChart({ id, labels, series, height = 220 }: { id: string; labels: string[]; series: Series[]; height?: number }) {
  const W = 640, H = height, top = 12, bottom = 28, left = 28, right = 8;
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const nice = Math.ceil(max / 4) * 4;
  const x = (i: number) => left + (i / Math.max(labels.length - 1, 1)) * (W - left - right);
  const y = (v: number) => top + (1 - v / nice) * (H - top - bottom);
  const ticks = [0, nice / 4, nice / 2, (3 * nice) / 4, nice];
  const summary = series.map((s) => `${s.name}: ${s.values.map((v, i) => `${labels[i]} ${v}`).join(", ")}`).join(". ");
  return (
    <figure>
      <div className="mb-3 flex flex-wrap gap-4 text-xs text-slate-600">
        {series.map((s) => (
          <span key={s.name} className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-full" style={{ background: s.color }} />{s.name}</span>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={summary}>
        <defs>
          {series.map((s, k) => (
            <linearGradient key={k} id={`${id}-g${k}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={left} x2={W - right} y1={y(t)} y2={y(t)} stroke="var(--color-line)" strokeDasharray={t === 0 ? undefined : "3 4"} />
            <text x={left - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--color-slate-500)">{Math.round(t)}</text>
          </g>
        ))}
        {series.map((s, k) => {
          const pts: Pt[] = s.values.map((v, i) => [x(i), y(v)]);
          const line = smooth(pts);
          return (
            <g key={k}>
              <path d={`${line} L${x(s.values.length - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill={`url(#${id}-g${k})`} />
              <path d={line} fill="none" stroke={s.color} strokeWidth="2.25" strokeLinecap="round" />
              <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="4" fill="var(--color-surface)" stroke={s.color} strokeWidth="2" />
            </g>
          );
        })}
        {labels.map((l, i) => <text key={l + i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--color-slate-500)">{l}</text>)}
      </svg>
    </figure>
  );
}

export type Slice = { label: string; value: number; color: string };

/** Donut with a big centred total and a legend underneath. */
export function Donut({ slices, total, caption }: { slices: Slice[]; total: React.ReactNode; caption: string }) {
  const sum = slices.reduce((s, d) => s + d.value, 0) || 1;
  const R = 70, C = 2 * Math.PI * R, gap = 3;
  const lens = slices.map((s) => (s.value / sum) * C);
  const starts = lens.map((_, i) => lens.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <figure>
      <div className="relative mx-auto aspect-square w-full max-w-[220px]">
        <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90" role="img" aria-label={slices.map((s) => `${s.label} ${s.value}`).join(", ")}>
          <circle cx="90" cy="90" r={R} fill="none" stroke="var(--color-muted)" strokeWidth="18" />
          {slices.map((s, i) => (
            <circle key={s.label} cx="90" cy="90" r={R} fill="none" stroke={s.color} strokeWidth="18" strokeDasharray={`${Math.max(lens[i] - gap, 0)} ${C}`} strokeDashoffset={-starts[i]} />
          ))}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div><p className="text-4xl font-semibold leading-none tracking-tight tabular-nums">{total}</p><p className="mt-1.5 text-xs text-slate-500">{caption}</p></div>
        </div>
      </div>
      <ul className="mt-5 space-y-2 text-sm">
        {slices.map((s) => (
          <li key={s.label} className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2"><span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.color }} /><span className="truncate">{s.label}</span></span>
            <span className="tabular-nums text-slate-600">{s.value} · {Math.round((s.value / sum) * 100)}%</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
