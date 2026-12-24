"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SlidersHorizontal, Users, UserRound, Globe, ShieldCheck, Plug } from "lucide-react";
import { can } from "@/lib/permissions";

const ITEMS = [
  { href: "/settings", label: "Firm", icon: SlidersHorizontal, admin: true },
  { href: "/settings/team", label: "Team & roles", icon: Users, admin: true },
  { href: "/settings/account", label: "My account", icon: UserRound, admin: false },
  { href: "/settings/jurisdiction", label: "Jurisdictions & language", icon: Globe, admin: true },
  { href: "/settings/developers", label: "Integrations & API", icon: Plug, admin: true },
  { href: "/settings/security", label: "Security & audit log", icon: ShieldCheck, admin: true },
];

/** Section tabs for Settings. Firm-wide sections show only to people who can manage settings. */
export default function SettingsNav({ active: given, role }: { active?: string; role?: string }) {
  const path = usePathname();
  const active = given ?? ITEMS.map((i) => i.href).filter((h) => path === h || path.startsWith(h + "/")).sort((a, b) => b.length - a.length)[0] ?? "/settings";
  const items = ITEMS.filter((i) => !i.admin || can(role, "settings.manage"));
  return (
    <nav aria-label="Settings sections" className="no-scrollbar scroll-fade mb-3 flex max-w-full gap-0.5 overflow-x-auto">
      {items.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={active === href ? "page" : undefined}
          className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-sm transition ${active === href ? "bg-brand-600 font-medium text-white" : "text-slate-500 hover:bg-muted hover:text-ink"}`}>
          <Icon size={16} strokeWidth={1.75} aria-hidden />{label}
        </Link>
      ))}
    </nav>
  );
}
