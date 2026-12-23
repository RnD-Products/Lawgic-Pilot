"use client";
import { useEffect, useState } from "react";

// The server runs in UTC, so anything that shows the current time is rendered again in the viewer's own time zone.
// The server value is shown first (same markup), then replaced after mount; suppressHydrationWarning covers the swap.

type Kind = "time" | "greeting" | "dateline";

const fmt = (d: Date, kind: Kind) =>
  kind === "time" ? d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
  : kind === "dateline" ? d.toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" })
  : d.getHours() < 12 ? "Good morning" : d.getHours() < 18 ? "Good afternoon" : "Good evening";

function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 60_000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, []);
  return now;
}

export function LocalTime({ kind, initial }: { kind: Kind; initial: string }) {
  const now = useNow();
  return <span suppressHydrationWarning>{now ? fmt(now, kind) : initial}</span>;
}

/** "Now" line and label on the 7-day schedule (day 0 = today), placed by the viewer's local time. */
export function NowMarker({ initialPct, initialLabel }: { initialPct: number; initialLabel: string }) {
  const now = useNow();
  const pct = now ? ((now.getHours() + now.getMinutes() / 60) / 24 / 7) * 100 : initialPct;
  const label = now ? fmt(now, "time") : initialLabel;
  return (
    <>
      <div aria-hidden className="absolute bottom-6 top-6 w-px bg-brand-600" style={{ left: `${pct}%` }} />
      {/* Anchored at the line (not centred on it), so the label never runs off the card's left edge. */}
      <span suppressHydrationWarning className="absolute top-0 whitespace-nowrap rounded-full bg-[#40ce82] px-2 py-0.5 text-[11px] font-semibold text-[#0c2426]" style={{ left: `${pct}%` }}>
        Now {label}
      </span>
    </>
  );
}
