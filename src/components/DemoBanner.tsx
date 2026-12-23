"use client";
import { useState } from "react";

/** Shown while the site runs on the temporary demo database (see src/lib/demo-session.ts). */
export default function DemoBanner() {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div role="status" className="hidden items-center justify-between gap-3 md:flex border-b border-line/70 bg-muted px-4 py-2 md:px-8 text-sm text-slate-700">
      <span><b>Demo mode:</b> sample data. Changes you make may reset when the server restarts.</span>
      <button onClick={() => setOpen(false)} aria-label="Dismiss demo notice" className="rounded px-2 py-0.5 text-slate-700 hover:bg-muted">✕</button>
    </div>
  );
}
