"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Bell, Gavel, ListChecks, Mic, Receipt, MessageSquare, CheckCircle2, BellOff } from "lucide-react";
import type { Note } from "@/lib/notifications";

const ICON = { hearing: Gavel, task: ListChecks, review: Mic, invoice: Receipt, update: MessageSquare, paid: CheckCircle2, message: MessageSquare } as const;
const KEY = "lp-seen-notes";
const subscribe = (cb: () => void) => { window.addEventListener("lp-seen", cb); window.addEventListener("storage", cb); return () => { window.removeEventListener("lp-seen", cb); window.removeEventListener("storage", cb); }; };

/** Bell with an unread count and a panel of what needs attention. "Seen" is remembered on this device. */
export default function Notifications({ notes }: { notes: Note[] }) {
  const [open, setOpen] = useState(false);
  // "Seen" ids live in localStorage; read through useSyncExternalStore so the server render (nothing seen) hydrates cleanly.
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY) ?? "[]", () => "[]");
  const seen = new Set<string>(JSON.parse(raw) as string[]);
  const setSeen = (s: Set<string>) => { localStorage.setItem(KEY, JSON.stringify([...s])); window.dispatchEvent(new Event("lp-seen")); };
  const panel = useRef<HTMLDivElement>(null);
  const bell = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: MouseEvent) => { if (!panel.current?.contains(e.target as Node) && !bell.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); bell.current?.focus(); } };
    document.addEventListener("mousedown", out); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", out); document.removeEventListener("keydown", esc); };
  }, [open]);
  const unread = notes.filter((n) => !seen.has(n.id)).length;
  const markAll = () => setSeen(new Set(notes.map((n) => n.id)));
  return (
    <span className="sm:relative">
      <button ref={bell} type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="dialog" aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
        className="relative grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-slate-700 transition hover:bg-slate-50 hover:text-ink aria-expanded:bg-muted">
        <Bell size={17} aria-hidden />
        {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#40ce82] px-1 text-[10px] font-bold text-[#0c2426] ring-2 ring-canvas">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <div ref={panel} role="dialog" aria-label="Notifications" className="absolute inset-x-3 top-[calc(100%-12px)] z-50 rounded-2xl border border-line bg-white shadow-xl sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[380px] motion-safe:animate-[toast-in_.15s_ease-out]">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="font-semibold">Notifications</p>
            {unread > 0 && <button type="button" onClick={markAll} className="text-xs font-medium text-accent-600 hover:underline">Mark all as read</button>}
          </div>
          {notes.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-10 text-center"><span className="grid h-12 w-12 place-items-center rounded-full bg-muted text-slate-500"><BellOff size={20} aria-hidden /></span><p className="mt-3 font-medium">You&apos;re all caught up</p><p className="text-sm text-slate-500">Court dates, overdue tasks and payments show up here.</p></div>
          ) : (
            <ul className="max-h-[50vh] overflow-y-auto sm:max-h-[60vh] p-1.5">
              {notes.map((n) => {
                const Icon = ICON[n.kind];
                const isNew = !seen.has(n.id);
                return (
                  <li key={n.id}>
                    <Link href={n.href} onClick={() => { setSeen(new Set(seen).add(n.id)); setOpen(false); }}
                      className="flex gap-3 rounded-xl px-3 py-2.5 text-sm transition hover:bg-muted">
                      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${n.urgent ? "bg-[#40ce82]/15 text-[#0c2426]" : "bg-muted text-slate-600"}`}><Icon size={16} aria-hidden /></span>
                      <span className="min-w-0 flex-1"><span className={`block ${isNew ? "font-semibold" : "text-slate-700"}`}>{n.title}</span><span className="block truncate text-xs text-slate-500">{n.detail}</span></span>
                      {isNew && <span aria-label="New" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#40ce82]" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </span>
  );
}
