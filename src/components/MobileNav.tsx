"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Briefcase, Mic, Gavel, Menu, X } from "lucide-react";
import { navFor, isActive } from "./nav";
import { can } from "@/lib/permissions";
import { Modal } from "./ui/Modal";

const TABS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/cases", label: "Cases", icon: Briefcase },
  { href: "/recorder", label: "Record", icon: Mic, primary: true },
  { href: "/hearings", label: "Hearings", icon: Gavel },
] as const;

/** Phone navigation: four main places and a raised Record button, plus "More" for everything else. */
export default function MobileNav({ role, platformAdmin = false, preview = false }: { role: string | null; platformAdmin?: boolean; preview?: boolean }) {
  const path = usePathname() ?? "";
  const { sections, actions } = navFor(role, platformAdmin, preview);
  const tabs = TABS.filter((t) => t.href !== "/recorder" || !role || can(role, "recordings.manage"));
  const [open, setOpen] = useState(false);
  return (
    <>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <ul className={`grid ${tabs.length === 4 ? "grid-cols-5" : "grid-cols-4"}`}>
          {tabs.map((t) => {
            const active = isActive(path, t.href);
            const Icon = t.icon;
            if ("primary" in t) return (
              <li key={t.href} className="grid place-items-center">
                <Link href={t.href} aria-label="Record a meeting" className="-mt-5 grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-ink shadow-lg ring-4 ring-white transition active:scale-95"><Icon size={22} aria-hidden /></Link>
              </li>
            );
            return (
              <li key={t.href}>
                <Link href={t.href} aria-current={active ? "page" : undefined} className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] ${active ? "font-semibold text-[#0c2426]" : "text-slate-500"}`}>
                  <span className={`grid h-7 w-12 place-items-center rounded-full ${active ? "bg-[#40ce82]/25" : ""}`}><Icon size={19} aria-hidden /></span>{t.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className="flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] text-slate-500">
              <span className="grid h-7 w-12 place-items-center rounded-full"><Menu size={19} aria-hidden /></span>More
            </button>
          </li>
        </ul>
      </nav>
      {open && (
        <Modal onClose={() => setOpen(false)} label="All pages" className="fixed inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-base font-semibold">All pages</p>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full hover:bg-muted"><X size={18} aria-hidden /></button>
          </div>
          {actions.length > 0 && <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.08em] text-slate-500">Create</p>}
          <div className="mt-2 grid grid-cols-2 gap-2">
            {actions.map((a) => <Link key={a.href} href={a.href} onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2.5 text-sm font-medium"><a.icon size={16} aria-hidden />{a.label}</Link>)}
          </div>
          {sections.map((s, i) => (
            <div key={i}>
              {s.title && <p className="mt-5 text-[11px] font-medium uppercase tracking-[0.08em] text-slate-500">{s.title}</p>}
              <div className="mt-2 grid grid-cols-2 gap-1">
                {s.items.map((n) => (
                  <Link key={n.href} href={n.href} onClick={() => setOpen(false)} aria-current={isActive(path, n.href) ? "page" : undefined}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm ${isActive(path, n.href) ? "bg-[#40ce82] font-medium text-[#0c2426]" : "text-ink/80 hover:bg-muted"}`}>
                    <n.icon size={17} aria-hidden />{n.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </Modal>
      )}
    </>
  );
}
