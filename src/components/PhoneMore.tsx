"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";

/**
 * On phones, children marked `phone-extra` stay hidden until "Show more" is pressed, so the first screen
 * holds only what needs doing today. From the md breakpoint up everything shows.
 */
export default function PhoneMore({ className, children }: { className?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div data-more={open ? "open" : "closed"} className={`group/more ${className ?? ""}`}>{children}</div>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#0c2426]/20 bg-white text-sm font-medium md:hidden">
        {open ? "Show less" : "Show more: health, fees, schedule, calendar"}<ChevronDown size={16} aria-hidden className={`transition ${open ? "rotate-180" : ""}`} />
      </button>
    </>
  );
}
