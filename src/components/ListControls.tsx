import Link from "next/link";
import { Search, X } from "lucide-react";
import { field } from "@/components/ui";

/** Segmented filter as links (works without JavaScript; the URL keeps the filter for refresh and sharing). */
export function FilterTabs({ label, items, current, hrefFor }: { label: string; items: { key: string; label: string; count?: number }[]; current: string; hrefFor: (key: string) => string }) {
  return (
    <nav aria-label={label} className="no-scrollbar scroll-fade flex h-10 max-w-full items-center overflow-x-auto rounded-full bg-muted p-1 text-[13px] [&>a]:shrink-0">
      {items.map((v) => (
        <Link key={v.key} href={hrefFor(v.key)} aria-current={current === v.key ? "page" : undefined} scroll={false}
          className={`flex h-8 items-center gap-1.5 rounded-full px-3.5 transition ${current === v.key ? "bg-brand-600 font-medium text-white" : "text-slate-500 hover:text-ink"}`}>
          {v.label}{v.count !== undefined && <span className={`text-xs ${current === v.key ? "text-white/75" : "text-slate-500"}`}>{v.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

/** Search box that submits as ?q=. Keeps other params as hidden fields. Shows a clear button when a query is set. */
export function SearchBox({ id, label, q, keep = {}, clearHref, className = "w-60" }: { id: string; label: string; q: string; keep?: Record<string, string>; clearHref: string; className?: string }) {
  return (
    <form role="search" aria-label={label} className="relative">
      {Object.entries(keep).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <Search size={16} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
      <label htmlFor={id} className="sr-only">{label}</label>
      <input id={id} name="q" type="search" defaultValue={q} placeholder={`${label}…`} className={`${field} ${className} rounded-full pl-10 pr-9`} />
      {q && <Link href={clearHref} aria-label="Clear search" className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-slate-500 hover:bg-white hover:text-ink"><X size={14} aria-hidden /></Link>}
    </form>
  );
}

export const qs = (o: Record<string, string | undefined | false>) => {
  const p = new URLSearchParams(Object.entries(o).filter(([, v]) => v) as [string, string][]);
  return p.size ? `?${p}` : "";
};
