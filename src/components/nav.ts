import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard, Briefcase, Mic, Gavel, Inbox, FileStack, Clock, Receipt,
  BookOpen, Scale, ArrowLeftRight, Library, Headset, BarChart3, Settings,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

/** The app's sections: used by the sidebar and for the page title in the top bar. */
export const NAV_SECTIONS: { title?: string; items: NavItem[] }[] = [
  { title: "Workspace", items: [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/cases", label: "Cases", icon: Briefcase },
    { href: "/recorder", label: "Record meeting", icon: Mic },
    { href: "/hearings/new", label: "Hearing update", icon: Gavel },
    { href: "/intake", label: "Intake", icon: Inbox },
    { href: "/templates", label: "Templates", icon: FileStack },
    { href: "/time", label: "Time", icon: Clock },
    { href: "/billing", label: "Billing", icon: Receipt },
  ] },
  { title: "Intelligence", items: [
    { href: "/research", label: "Research", icon: BookOpen },
    { href: "/analytics", label: "Judge analytics", icon: Scale },
    { href: "/dockets", label: "Dockets & e-filing", icon: ArrowLeftRight },
    { href: "/knowledge", label: "Knowledge base", icon: Library },
    { href: "/receptionist", label: "AI receptionist", icon: Headset },
    { href: "/stats", label: "Statistics", icon: BarChart3 },
  ] },
  { items: [{ href: "/settings", label: "Settings", icon: Settings }] },
];

const ALL = NAV_SECTIONS.flatMap((s) => s.items);
export const isActive = (path: string, href: string) => path === href || (["/dashboard-old", "/dashboard-blue", "/dashboard-green", "/dashboard-atlas"].includes(path) && href === "/dashboard") || (href !== "/dashboard" && path.startsWith(href + "/")) || (href !== "/dashboard" && path === href);

/** Title and breadcrumb for the top bar, from the URL. */
export function pageTitle(path: string): { title: string; crumbs: { label: string; href?: string }[] } {
  if (/^\/cases\/[^/]+/.test(path)) return { title: "Case details", crumbs: [{ label: "Cases", href: "/cases" }, { label: "Case details" }] };
  if (path.startsWith("/settings/")) {
    const sub = { "/settings/jurisdiction": "Jurisdictions & language", "/settings/security": "Security & compliance", "/settings/developers": "Developers" }[path] ?? "Settings";
    return { title: sub, crumbs: [{ label: "Settings", href: "/settings" }, { label: sub }] };
  }
  if (path === "/onboarding") return { title: "Set up your firm", crumbs: [{ label: "Workspace" }, { label: "Set up" }] };
  const item = ALL.find((n) => isActive(path, n.href));
  const section = NAV_SECTIONS.find((s) => item && s.items.includes(item))?.title ?? "Workspace";
  return item ? { title: item.label, crumbs: [{ label: section }, { label: item.label }] } : { title: "Lawgic Pilot", crumbs: [] };
}
