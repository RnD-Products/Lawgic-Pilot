"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Info, X } from "lucide-react";

const KEY = "lp-sample-note-dismissed";

/** Small, dismissible note that the firm is showing the sample practice. */
export default function SampleNote() {
  const stored = useSyncExternalStore(() => () => {}, () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } }, () => true);
  const [closed, setClosed] = useState(false);
  if (stored || closed) return null;
  return (
    <div className="mb-5 hidden items-center gap-3 rounded-2xl bg-surface px-4 py-2.5 md:flex text-[13px] text-slate-600">
      <Info size={16} strokeWidth={1.75} aria-hidden className="shrink-0 text-slate-500" />
      <p className="flex-1">You&apos;re looking at sample data: 17 example cases so every page shows a working practice. <Link href="/settings" className="font-medium text-ink hover:underline">Clear it in Settings</Link> when you&apos;re ready to start with your own.</p>
      <button aria-label="Dismiss" onClick={() => { setClosed(true); try { localStorage.setItem(KEY, "1"); } catch {} }} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-muted hover:text-ink"><X size={15} /></button>
    </div>
  );
}
