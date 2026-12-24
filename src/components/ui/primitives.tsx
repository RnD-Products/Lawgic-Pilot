import Link from "next/link";
import { btn } from "./styles";
import type { LucideIcon } from "lucide-react";
import { FileText, Mic, Gavel, Briefcase, BookOpen, Sparkles, Plus, Info } from "lucide-react";

/** White card on the grey page. No border, no shadow. */
export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  // Default 24px on every side; a caller's own padding replaces it only on the sides it names
  // (px-0 keeps the top and bottom padding, pb-2 keeps the rest).
  const has = (re: RegExp) => re.test(className);
  const pad = has(/(^|\s)p-/) ? "" : [
    has(/(^|\s)(py|pt)-/) ? "" : "pt-6",
    has(/(^|\s)(py|pb)-/) ? "" : "pb-6",
    has(/(^|\s)(px|pl)-/) ? "" : "pl-6",
    has(/(^|\s)(px|pr)-/) ? "" : "pr-6",
  ].join(" ");
  return <div className={`rounded-2xl bg-surface ${pad} ${className}`}>{children}</div>;
}

/** Card heading: optional icon tile, title, one-line subtitle and something on the right (filters, a link, a count). */
export function SectionTitle({ title, subtitle, icon: Icon, action, className = "mb-5" }: {
  title: React.ReactNode; subtitle?: React.ReactNode; icon?: LucideIcon; action?: React.ReactNode; className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-start justify-between gap-3 ${className}`}>
      <div className="flex min-w-0 items-start gap-3">
        {Icon && <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-muted text-accent-500"><Icon size={18} strokeWidth={1.75} aria-hidden /></span>}
        <div className="min-w-0">
          <h2>{title}</h2>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="min-w-0 max-w-full">{action}</div>}
    </div>
  );
}

/**
 * Page heading. The visible page title and breadcrumb live in the top bar (from the URL), so here the title is
 * the page's h1 for screen readers, and what shows is the action row: a one-line description and the page's buttons.
 * Pass `visible` to show a big title inside the page too (e.g. a greeting).
 */
export function PageHeader({ title, subtitle, action, visible = false }: {
  title: string; subtitle?: React.ReactNode; action?: React.ReactNode; crumbs?: { label: string; href?: string }[]; visible?: boolean;
}) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 ${visible || subtitle || action ? "mb-6" : ""}`}>
      <div className="min-w-0">
        <h1 className={visible ? "text-[26px] font-semibold leading-tight tracking-tight" : "sr-only"}>{title}</h1>
        {subtitle && <p className={`text-sm text-slate-500 ${visible ? "mt-1" : ""}`}>{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

/**
 * Status colours, in one place. Every pill looks the same (light grey, dark grey text);
 * only the small dot carries meaning, and it stays restrained:
 *   blue  = new / active → near-black      green = success (signed, paid, won) → muted green
 *   red   = failure (declined, overdue, lost) → muted red      amber, violet, slate = in progress / neutral → grey
 */
const DOT: Record<string, string> = {
  blue: "bg-[#4f7cf0]", green: "bg-[#40ce82]", red: "bg-[#e0483e]", amber: "bg-[#f2911d]", violet: "bg-slate-400", slate: "bg-slate-400",
  // Case stages: neutral pill, the dot alone tells the phase apart.
  "stage-early": "bg-[var(--stage-early)]", "stage-mid": "bg-[var(--stage-mid)]", "stage-settle": "bg-[var(--stage-settle)]", "stage-trial": "bg-[var(--stage-trial)]", "stage-closed": "bg-slate-400",
};
/** Status pill. Success (green) and failure (red) are solid fills with white text; every other status is a neutral grey pill with a small dot. */
export function Badge({ children, tone = "slate", dot }: { children: React.ReactNode; tone?: keyof typeof DOT | string; dot?: boolean }) {
  // Statuses (blue/green/red/amber) get a dot; plain labels (slate/violet: categories, file kinds) don't, unless asked.
  const showDot = dot ?? (["blue", "green", "red", "amber"].includes(tone) || tone.startsWith("stage-"));
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-medium text-slate-700">
          {showDot && <span aria-hidden className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT[tone] ?? DOT.slate}`} />}{children}
    </span>
  );
}

/** Small outlined tag, e.g. a file type (PDF) or a category. */
export function Tag({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center rounded-full border border-line bg-surface px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-600">{children}</span>;
}

/** Headline number tile: a white card on the grey page. */
export function Stat({ label, value, hint, icon: Icon, tone }: { label: string; value: React.ReactNode; hint?: React.ReactNode; icon?: LucideIcon; tone?: "warn" }) {
  return (
    <div className="flex min-w-0 flex-col gap-4 rounded-2xl bg-surface p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] text-slate-500">{label}</p>
        {Icon && <span className="grid h-8 w-8 place-items-center rounded-full bg-muted text-accent-500"><Icon size={16} strokeWidth={1.75} aria-hidden /></span>}
      </div>
      <div>
        <p className="text-[28px] font-semibold leading-none tracking-tight tabular-nums">{value}</p>
        {hint && <p className={`mt-2 truncate text-xs ${tone === "warn" ? "text-rose-600" : "text-slate-500"}`}>{hint}</p>}
      </div>
    </div>
  );
}

/** Compact gray number tile, used inside summary headers. */
export function StatTile({ label, value, hint, hintTone, onCanvas }: { label: string; value: React.ReactNode; hint?: React.ReactNode; hintTone?: "up" | "down" | "warn"; onCanvas?: boolean }) {
  const hc = hintTone === "up" ? "text-emerald-700" : hintTone === "down" || hintTone === "warn" ? "text-rose-600" : "text-slate-500";
  return (
    <div className={`min-w-0 ${onCanvas ? "rounded-2xl bg-surface px-4 py-3.5" : "border-l border-[#0c2426]/8 py-1 pl-4 first:border-l-0 first:pl-0 max-md:odd:border-l-0 max-md:odd:pl-0"}`}>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1.5 text-2xl font-semibold leading-none tracking-tight tabular-nums">{value}</p>
      {hint && <p className={`mt-1.5 truncate text-xs ${hc}`} title={typeof hint === "string" ? hint : undefined}>{hint}</p>}
    </div>
  );
}

/** Big header card for a record (a case, a client): icon, title, status, description, meta line, and number tiles. */
export function SummaryHeader({ icon: Icon, title, status, description, meta, tiles, action }: {
  icon: LucideIcon; title: React.ReactNode; status?: React.ReactNode; description?: React.ReactNode; meta?: React.ReactNode[]; tiles?: React.ReactNode; action?: React.ReactNode;
}) {
  return (
    <Card className="mb-9 flex flex-col gap-6 p-5 2xl:flex-row 2xl:items-center">
      <div className="flex min-w-0 flex-1 flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-1 basis-[280px] items-start gap-4">
        <span className="grid h-11 w-11 shrink-0 sm:h-14 sm:w-14 place-items-center rounded-xl bg-muted text-slate-700"><Icon size={24} strokeWidth={1.6} aria-hidden /></span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-semibold leading-tight tracking-tight">{title}</h2>
            {status}
          </div>
          {description && <p className="mt-1.5 text-sm text-slate-600">{description}</p>}
          {meta && meta.length > 0 && (
            <p className="mt-2 flex flex-wrap gap-x-1.5 gap-y-1 text-xs text-slate-500">{meta.map((m, i) => <span key={i}>{i > 0 && <span aria-hidden className="mr-1.5">·</span>}{m}</span>)}</p>
          )}
        </div>
        </div>
        {action && <div className="flex w-full flex-wrap items-center gap-2 sm:ml-auto sm:w-auto">{action}</div>}
      </div>
      {tiles && <div className="grid shrink-0 grid-cols-2 gap-2.5 md:grid-cols-4 2xl:w-[640px]">{tiles}</div>}
    </Card>
  );
}

/** Friendly empty state: icon, one bold line, one hint, and up to two actions. */
export function EmptyState({ icon: Icon, title, hint, action, compact = false }: {
  icon: LucideIcon; title: string; hint?: React.ReactNode; action?: React.ReactNode; compact?: boolean;
}) {
  return (
    <div className={`flex flex-col items-center text-center ${compact ? "py-6" : "py-12"}`}>
      <span className={`relative grid place-items-center rounded-full bg-muted text-slate-500 ${compact ? "h-14 w-14" : "h-24 w-24"}`}>
        <Icon size={compact ? 22 : 34} strokeWidth={1.4} aria-hidden />
        {!compact && <span aria-hidden className="absolute bottom-1 right-1 grid h-7 w-7 place-items-center rounded-full bg-brand-600 text-white ring-4 ring-surface"><Plus size={14} /></span>}
      </span>
      <p className={`font-title ${compact ? "mt-3 text-lg" : "mt-5 text-2xl"}`}>{title}</p>
      {hint && <p className="mt-1 max-w-sm text-sm text-slate-500">{hint}</p>}
      {action && <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function ButtonLink({ href, children, variant = "primary", className = "" }: { href: string; children: React.ReactNode; variant?: "primary" | "secondary"; className?: string }) {
  return <Link href={href} className={`${variant === "primary" ? btn.primary : btn.secondary} ${className}`}>{children}</Link>;
}

/** The one notice style used across the app: white strip, hairline border, info icon. */
export function Notice({ children, className = "mb-5" }: { children: React.ReactNode; className?: string }) {
  return <div role="note" className={`flex items-start gap-2.5 rounded-xl border border-line bg-white px-4 py-3 text-sm text-slate-700 ${className}`}><Info size={16} aria-hidden className="mt-0.5 shrink-0 text-slate-500" /><div>{children}</div></div>;
}

export function AiNote({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 flex items-start gap-2 text-xs text-slate-500"><Sparkles size={13} aria-hidden className="mt-px shrink-0" /><span>{children}</span></p>;
}

/** Labels where AI/transcription output came from, so demo output is never mistaken for real output. */
export function SourceBadge({ source, label }: { source?: string; label: string }) {
  if (!source || source === "sample" || source === "manual" || source === "none") return null;
  if (source === "demo" || source === "rules") return <Badge tone="amber">{label}: {source === "demo" ? "demo" : "rule-based"}</Badge>;
  return <Badge tone="violet">{label}: {source === "claude" ? "Claude" : source === "deepgram" ? "Deepgram" : source}</Badge>;
}

/** A stage is not a success or a failure: closed stages get a grey dot, open ones a dark dot. */
export const stageTone = (s: string) => {
  const k = s.toLowerCase();
  if (k === "closed") return "stage-closed";
  if (/intake|investigation|consult|filing|application/.test(k)) return "stage-early";
  if (/negotiation|mediation|settlement/.test(k)) return "stage-settle";
  if (/trial|hearing|judgment|appeal/.test(k)) return "stage-trial";
  return "stage-mid";
};

/** Marks demo output so it is never mistaken for real AI or research results. */
export function DemoBadge({ label = "Demo" }: { label?: string }) {
  return <span className="inline-flex items-center rounded-full border border-dashed border-slate-300 px-2.5 py-0.5 text-xs font-medium text-slate-600" title="Sample output: no AI model or research database is connected yet">{label}</span>;
}

const SOURCE_ICON: Record<string, LucideIcon> = { doc: FileText, meeting: Mic, hearing: Gavel, case: Briefcase, research: BookOpen };
/** Where a statement came from. Statements without a source are not shown. */
export function SourceChips({ sources }: { sources: { kind: string; id: string; label: string }[] }) {
  return (
    <span className="mt-1 flex flex-wrap gap-1">
      {sources.map((s) => {
        const Icon = SOURCE_ICON[s.kind] ?? FileText;
        return (
          <span key={`${s.kind}-${s.id}`} className="inline-flex max-w-full items-center gap-1 truncate rounded-md border border-line bg-muted px-1.5 py-0.5 text-[11px] text-slate-600" title={`Source: ${s.label}`}>
            <Icon size={11} aria-hidden className="shrink-0" /><span className="truncate">{s.label}</span>
          </span>
        );
      })}
    </span>
  );
}

/** Previous / next links under a long table. `hrefFor(page)` builds the link for a page number (1-based). */
export function Pager({ page, size, total, hrefFor }: { page: number; size: number; total: number; hrefFor: (p: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages <= 1) return null;
  const from = (page - 1) * size + 1, to = Math.min(total, page * size);
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3 border-t border-line px-6 py-4 text-sm text-slate-600">
      <span>{from}–{to} of {total}</span>
      <span className="flex gap-2">
        {page > 1 ? <Link href={hrefFor(page - 1)} className={btn.smallSecondary}>Previous</Link> : <span className={`${btn.smallSecondary} pointer-events-none opacity-40`}>Previous</span>}
        {page < pages ? <Link href={hrefFor(page + 1)} className={btn.smallSecondary}>Next</Link> : <span className={`${btn.smallSecondary} pointer-events-none opacity-40`}>Next</span>}
      </span>
    </nav>
  );
}

/** A small dropdown of links (filters on server pages). */
export function LinkMenu({ label, items }: { label: string; items: { label: string; href: string; current?: boolean }[] }) {
  return (
    <details className="group relative">
      <summary className="flex h-9 cursor-pointer list-none items-center gap-2 rounded-full border border-line bg-white px-3.5 text-xs font-medium text-ink hover:border-[#0c2426]/30 [&::-webkit-details-marker]:hidden">
        {label}<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden className="transition group-open:rotate-180"><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
      </summary>
      <ul className="absolute left-0 z-20 mt-1.5 md:left-auto md:right-0 max-h-72 w-52 overflow-auto rounded-xl border border-line bg-white p-1.5 shadow-lg">
        {items.map((it) => <li key={it.href}><Link href={it.href} aria-current={it.current ? "true" : undefined} className={`block rounded-lg px-3 py-2 text-sm hover:bg-muted ${it.current ? "font-medium text-ink" : "text-slate-600"}`}>{it.label}</Link></li>)}
      </ul>
    </details>
  );
}
