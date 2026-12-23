"use client";
import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Scale } from "lucide-react";
import { NAV_SECTIONS, isActive } from "./nav";

function NavList({ path }: { path: string | null }) {
  return (
    <nav aria-label="Main" className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-3 [mask-image:linear-gradient(to_right,black_85%,transparent)] md:[mask-image:none] md:min-h-0 md:flex-1 md:flex-col md:gap-0 md:overflow-x-hidden md:overflow-y-auto md:px-4 md:pb-4">
      {NAV_SECTIONS.map((s, i) => (
        <div key={i} className="contents md:block">
          {s.title ? <p className="hidden px-3 pb-2 pt-6 text-[11px] font-medium uppercase tracking-[0.08em] text-slate-500 first:pt-2 md:block">{s.title}</p> : <div className="hidden md:block md:h-5" />}
          <div className="contents md:flex md:flex-col md:gap-1">
            {s.items.map((n) => {
              const active = path !== null && isActive(path, n.href);
              const Icon = n.icon;
              return (
                <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined}
                  className={`relative flex h-10 shrink-0 items-center gap-3 rounded-xl px-3.5 text-sm transition md:h-11 md:text-[14.5px] ${active ? "bg-accent-500 font-medium text-white" : "text-ink/80 hover:bg-field hover:text-ink"}`}>
                  
                  <Icon size={19} strokeWidth={1.75} aria-hidden className={`shrink-0 ${active ? "text-[#40ce82]" : ""}`} />{n.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

// The pathname is URL data, so the highlighted nav streams in behind Suspense; the plain nav is in the static shell.
function ActiveNav() { return <NavList path={usePathname()} />; }

export function Logo() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white"><Scale size={18} aria-hidden /></span>
      <span className="text-base font-semibold tracking-tight">Lawgic Pilot</span>
    </Link>
  );
}

export default function Sidebar({ footer }: { footer?: React.ReactNode }) {
  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-line bg-canvas md:sticky md:top-0 md:h-screen md:w-[264px] md:border-b-0 md:border-r">
      <div className="px-5 py-4 md:px-7 md:pb-4 md:pt-7"><Logo /></div>
      <Suspense fallback={<NavList path={null} />}><ActiveNav /></Suspense>
      <div className="hidden px-4 pb-5 pt-2 md:block">{footer}</div>
    </aside>
  );
}
