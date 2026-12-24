"use client";
import { useEffect, useRef } from "react";

/**
 * Dialog over the page: Escape and a click on the backdrop close it, focus moves into it on open,
 * Tab stays inside it, and focus returns to the opener on close.
 */
export function Modal({ onClose, labelledBy, label, className = "w-full max-w-lg rounded-2xl bg-surface p-6", children }: {
  onClose: () => void; labelledBy?: string; label?: string; className?: string; children: React.ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  // Keep the latest onClose without re-running the setup (which would move focus) on every render.
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const el = panel.current;
    (el?.querySelector<HTMLElement>("input, select, textarea") ?? el)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); close.current(); return; }
      if (e.key !== "Tab" || !el) return;
      const items = [...el.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])")];
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; opener?.focus?.(); };
  }, []);
  return (
    // Text styles are reset because some dialogs open from inside a table cell, which is right-aligned and never wraps.
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/30 p-4 backdrop-blur-[2px]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={labelledBy} aria-label={label} tabIndex={-1} className={`${className} whitespace-normal text-left font-normal text-ink outline-none`}>{children}</div>
    </div>
  );
}
