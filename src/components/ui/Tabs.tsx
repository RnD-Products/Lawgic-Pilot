"use client";
import { useId, useRef } from "react";
import type { LucideIcon } from "lucide-react";

// WAI-ARIA tabs: one tab stop for the whole list, arrow keys / Home / End move between tabs,
// and the content (children) is a tabpanel labelled by the selected tab.
type TabsProps<T extends string> = {
  tabs: readonly T[];
  value: T;
  onChange: (t: T) => void;
  label: string;
  /** Spacing below the tab list. */
  className?: string;
  /** Extra content inside a tab, e.g. a count badge. */
  extra?: (t: T) => React.ReactNode;
  /** Optional icon per tab. */
  icons?: Partial<Record<T, LucideIcon>>;
  /** Buttons at the right end of the tab row. */
  end?: React.ReactNode;
  children: React.ReactNode;
};

export function Tabs<T extends string>({ tabs, value, onChange, label, className = "mb-6", extra, icons, end, children }: TabsProps<T>) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const active = tabs.indexOf(value);
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const to = ({ ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 } as Record<string, number>)[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = (to + tabs.length) % tabs.length;
    onChange(tabs[next]);
    refs.current[next]?.focus();
  };
  return (
    <>
      <div className={`${className} flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3 xl:flex-nowrap`}>
      <div className="no-scrollbar scroll-fade -mx-1 flex min-w-0 max-w-full items-center gap-0.5 overflow-x-auto px-1 md:flex-wrap md:overflow-visible" role="tablist" aria-label={label}>
        {tabs.map((t, i) => (
          <button key={t} ref={(el) => { refs.current[i] = el; }} type="button" role="tab" id={`${id}-tab-${i}`} aria-selected={i === active}
            aria-controls={`${id}-panel`} tabIndex={i === active ? 0 : -1} onClick={() => onChange(t)} onKeyDown={(e) => onKey(e, i)}
            data-active={i === active || undefined} className={`group/tab inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-3 text-sm transition ${i === active ? "bg-brand-600 font-medium text-white" : "text-slate-500 hover:text-ink"}`}>
            {(() => { const I = icons?.[t] as LucideIcon | undefined; return I ? <I size={16} strokeWidth={1.75} aria-hidden className="hidden shrink-0 2xl:block" /> : null; })()}{t}{extra?.(t)}
          </button>
        ))}
      </div>
      {end && <div className="flex flex-wrap items-center gap-2">{end}</div>}
      </div>
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${active}`}>{children}</div>
    </>
  );
}
