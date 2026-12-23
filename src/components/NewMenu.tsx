"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Plus, ChevronDown } from "lucide-react";
import { NEW_ACTIONS } from "./nav";

/** "New" button in the top bar: the one place to start a recording, log a hearing, open a case or take an intake. */
export default function NewMenu() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    const out = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", out);
    return () => document.removeEventListener("mousedown", out);
  }, [open]);
  const onKey = (e: React.KeyboardEvent) => {
    const els = [...(box.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
    const i = els.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") { setOpen(false); trigger.current?.focus(); }
    if (e.key === "ArrowDown") { e.preventDefault(); els[(i + 1) % els.length]?.focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); els[(i - 1 + els.length) % els.length]?.focus(); }
  };
  return (
    <span ref={box} className="relative hidden sm:inline-block" onKeyDown={onKey}>
      <button ref={trigger} type="button" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open}
        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary pl-4 pr-3 text-sm font-medium text-primary-ink transition hover:bg-primary-hover">
        <Plus size={16} aria-hidden />New<ChevronDown size={14} aria-hidden className={`transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div role="menu" aria-label="Create" className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-line bg-white p-1.5 shadow-xl motion-safe:animate-[toast-in_.12s_ease-out]">
          {NEW_ACTIONS.map((a) => (
            <Link key={a.href} href={a.href} role="menuitem" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 outline-none transition hover:bg-muted focus:bg-muted">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted text-ink"><a.icon size={16} aria-hidden /></span>
              <span><span className="block text-sm font-medium">{a.label}</span><span className="block text-xs text-slate-500">{a.hint}</span></span>
            </Link>
          ))}
        </div>
      )}
    </span>
  );
}
