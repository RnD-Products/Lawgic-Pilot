"use client";
import { useEffect, useState } from "react";
import { Check, X, AlertTriangle } from "lucide-react";

type T = { id: number; text: string; tone: "ok" | "error"; action?: { label: string; run: () => void } };
const listeners = new Set<(t: T) => void>();
let n = 0;

/** Shows a short confirmation at the bottom of the screen. Call from any client component. */
export function toast(text: string, opts: { tone?: "ok" | "error"; action?: T["action"] } = {}) {
  const t: T = { id: ++n, text, tone: opts.tone ?? "ok", action: opts.action };
  listeners.forEach((l) => l(t));
}

/** Mounted once in the app layout. Toasts stack, pause on hover, and close after 5 seconds. */
export function Toaster() {
  const [items, setItems] = useState<T[]>([]);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const add = (t: T) => setItems((xs) => [...xs.slice(-2), t]);
    listeners.add(add);
    return () => { listeners.delete(add); };
  }, []);
  useEffect(() => {
    if (paused || !items.length) return;
    const id = setTimeout(() => setItems((xs) => xs.slice(1)), 5000);
    return () => clearTimeout(id);
  }, [items, paused]);
  const close = (id: number) => setItems((xs) => xs.filter((x) => x.id !== id));
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {items.map((t) => (
        <div key={t.id} role={t.tone === "error" ? "alert" : "status"} className="pointer-events-auto flex max-w-md items-center gap-3 rounded-full bg-[#0c2426] py-2 pl-3 pr-2 text-sm text-white shadow-lg motion-safe:animate-[toast-in_.2s_ease-out]">
          <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${t.tone === "error" ? "bg-rose-500" : "bg-[#40ce82] text-[#0c2426]"}`}>
            {t.tone === "error" ? <AlertTriangle size={13} aria-hidden /> : <Check size={14} aria-hidden />}
          </span>
          <span className="min-w-0">{t.text}</span>
          {t.action && <button type="button" onClick={() => { t.action!.run(); close(t.id); }} className="rounded-full px-2.5 py-1 font-semibold text-[#40ce82] hover:bg-white/10">{t.action.label}</button>}
          <button type="button" onClick={() => close(t.id)} aria-label="Dismiss" className="grid h-7 w-7 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"><X size={14} aria-hidden /></button>
        </div>
      ))}
    </div>
  );
}
