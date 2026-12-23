"use client";
import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Scale } from "lucide-react";
import { navFor, isActive } from "./nav";

export function NavList({ path, role = null, platformAdmin = false, preview = false }: { path: string | null; role?: string | null; platformAdmin?: boolean; preview?: boolean }) {
  const { sections } = navFor(role, platformAdmin, preview);
  return (
    <nav aria-label="Main" className="no-scrollbar hidden min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-4 md:flex">
      {sections.map((s, i) => (
        <div key={i}>
          {s.title ? <p className="px-3 pb-2 pt-5 text-[11px] font-medium uppercase tracking-[0.08em] text-slate-500">{s.title}</p> : <div className="h-4" />}
          <div className="flex flex-col gap-0.5">
            {s.items.map((n) => {
              const active = path !== null && isActive(path, n.href);
              const Icon = n.icon;
              return (
                <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined}
                  className={`relative flex h-10 shrink-0 items-center gap-3 rounded-xl px-3.5 text-[14px] transition focus-visible:ring-2 focus-visible:ring-[#0c2426]/30 ${active ? "bg-[#40ce82] font-medium text-[#0c2426]" : "text-ink/80 hover:bg-field hover:text-ink"}`}>
                  <Icon size={19} strokeWidth={1.75} aria-hidden className="shrink-0" />{n.label}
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
export function ActiveNav({ role, platformAdmin, preview }: { role: string | null; platformAdmin: boolean; preview: boolean }) { return <NavList path={usePathname()} role={role} platformAdmin={platformAdmin} preview={preview} />; }

export function Logo() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5">
      <Scale size={26} strokeWidth={2} aria-hidden className="shrink-0 text-[#40ce82]" />
      <span className="text-base font-semibold tracking-tight">Lawgic Pilot</span>
    </Link>
  );
}

/** `nav` is the role-aware nav, streamed in by the layout; until then the full list shows. */
export default function Sidebar({ footer, nav }: { footer?: React.ReactNode; nav?: React.ReactNode }) {
  return (
    <aside className="hidden w-full shrink-0 flex-col border-line bg-canvas md:sticky md:top-0 md:flex md:h-screen md:w-[256px] md:border-r">
      <div className="px-7 pb-2 pt-7"><Logo /></div>
      <Suspense fallback={<NavList path={null} />}>{nav}</Suspense>
      <div className="hidden px-4 pb-5 pt-2 md:block">{footer}</div>
    </aside>
  );
}
