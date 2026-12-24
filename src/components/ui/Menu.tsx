"use client";
import { useEffect, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";

export type MenuItem = { label: string; onSelect: () => void; danger?: boolean; disabled?: boolean; icon?: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }> } | "divider";

/** Small dropdown of row actions. Arrow keys move, Escape closes and returns focus, a click outside closes. */
export function Menu({ items, label = "More actions", trigger, align = "right" }: { items: MenuItem[]; label?: string; trigger?: React.ReactNode; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLElement>("[role=menuitem]:not([disabled])")?.focus();
    const out = (e: MouseEvent) => { if (!list.current?.contains(e.target as Node) && !btnRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", out);
    return () => document.removeEventListener("mousedown", out);
  }, [open]);
  const onKey = (e: React.KeyboardEvent) => {
    const els = [...(list.current?.querySelectorAll<HTMLElement>("[role=menuitem]:not([disabled])") ?? [])];
    const i = els.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") { setOpen(false); btnRef.current?.focus(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); els[(i + 1) % els.length]?.focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); els[(i - 1 + els.length) % els.length]?.focus(); }
    else if (e.key === "Tab") setOpen(false);
  };
  return (
    <span className="row-menu relative inline-block">
      <button ref={btnRef} type="button" aria-haspopup="menu" aria-expanded={open} aria-label={label} onClick={() => setOpen(!open)}
        className={trigger ? "" : "grid h-8 w-8 place-items-center rounded-full text-slate-500 transition hover:bg-muted hover:text-ink aria-expanded:bg-muted aria-expanded:text-ink"}>
        {trigger ?? <MoreHorizontal size={17} aria-hidden />}
      </button>
      {open && (
        <div ref={list} role="menu" aria-label={label} onKeyDown={onKey}
          className={`absolute z-40 mt-1.5 w-max min-w-[200px] whitespace-nowrap rounded-xl border border-line bg-white p-1.5 text-left text-sm shadow-lg motion-safe:animate-[toast-in_.12s_ease-out] ${align === "right" ? "right-0" : "left-0"}`}>
          {items.map((it, i) => it === "divider" ? <div key={i} role="separator" className="my-1 h-px bg-line" /> : (
            <button key={i} role="menuitem" type="button" disabled={it.disabled} onClick={() => { setOpen(false); it.onSelect(); }}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left outline-none [&>svg]:shrink-0 transition focus:bg-muted hover:bg-muted disabled:opacity-40 ${it.danger ? "text-rose-600" : "text-ink"}`}>
              {it.icon && <it.icon size={15} aria-hidden />}{it.label}
            </button>
          ))}
        </div>
      )}
    </span>
  );
}
