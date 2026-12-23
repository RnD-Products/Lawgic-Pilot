import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard, Briefcase, Mic, Gavel, Inbox, FileStack, Clock, Receipt, Users, FolderOpen, ListChecks,
  BookOpen, Scale, ArrowLeftRight, Library, Headset, BarChart3, Settings, Building2,
} from "lucide-react";
import { can, pagePermission, type Permission } from "@/lib/permissions";

export type NavItem = { href: string; label: string; icon: LucideIcon };

/** Features that still run on sample data or need an outside service. Hidden unless the firm turns on Preview features in Settings. */
export const PREVIEW_PAGES = ["/research", "/knowledge", "/analytics", "/dockets", "/receptionist"];

/** The app's places (never one-off actions: those live in the top bar's New menu). Used by the sidebar, the phone menu and the top bar title. */
export const NAV_SECTIONS: { title?: string; items: NavItem[] }[] = [
  { title: "Workspace", items: [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/cases", label: "Cases", icon: Briefcase },
    { href: "/clients", label: "Clients", icon: Users },
    { href: "/hearings", label: "Hearings", icon: Gavel },
    { href: "/recordings", label: "Recordings", icon: Mic },
    { href: "/documents", label: "Documents", icon: FolderOpen },
    { href: "/tasks", label: "Tasks", icon: ListChecks },
  ] },
  { title: "Money", items: [
    { href: "/billing", label: "Billing", icon: Receipt },
    { href: "/time", label: "Time", icon: Clock },
  ] },
  { title: "Practice", items: [
    { href: "/intake", label: "Intake", icon: Inbox },
    { href: "/templates", label: "Templates", icon: FileStack },
    { href: "/research", label: "Research", icon: BookOpen },
    { href: "/knowledge", label: "Knowledge base", icon: Library },
  ] },
  { title: "Insights", items: [
    { href: "/stats", label: "Statistics", icon: BarChart3 },
    { href: "/analytics", label: "Judge analytics", icon: Scale },
    { href: "/dockets", label: "Dockets & e-filing", icon: ArrowLeftRight },
    { href: "/receptionist", label: "AI receptionist", icon: Headset },
  ] },
  { items: [{ href: "/settings", label: "Settings", icon: Settings }] },
];

/** One-off actions, offered from the top bar's New menu and the phone's Record button. */
export const NEW_ACTIONS: { href: string; label: string; hint: string; icon: LucideIcon; perm: Permission }[] = [
  { href: "/recorder", label: "Record a meeting", hint: "In person, online or upload", icon: Mic, perm: "recordings.manage" },
  { href: "/hearings/new", label: "Log a hearing", hint: "Paste or upload the court record", icon: Gavel, perm: "cases.edit" },
  { href: "/cases?new=1", label: "New case", hint: "Open a matter for a client", icon: Briefcase, perm: "cases.create" },
  { href: "/intake?new=1", label: "New intake", hint: "Capture a lead and check conflicts", icon: Inbox, perm: "intake.edit" },
];

/**
 * The places and actions this person can use. `role` null (still loading) shows everything except the platform console.
 * Settings points at "My account" for people who can't manage firm settings.
 */
export function navFor(role: string | null | undefined, platformAdmin = false, preview = false) {
  const ok = (href: string) => { const p = pagePermission(href); return (preview || !PREVIEW_PAGES.includes(href)) && (!role || !p || can(role, p)); };
  const sections = NAV_SECTIONS.map((s) => ({
    ...s,
    items: s.items
      .map((n) => (n.href === "/settings" && role && !can(role, "settings.manage") ? { ...n, href: "/settings/account" } : n))
      .filter((n) => ok(n.href)),
  })).filter((s) => s.items.length);
  if (platformAdmin) sections[sections.length - 1].items.push({ href: "/admin", label: "Platform admin", icon: Building2 });
  const actions = NEW_ACTIONS.filter((a) => !role || can(role, a.perm));
  return { sections, actions };
}

const ALL = NAV_SECTIONS.flatMap((s) => s.items);
export const isActive = (path: string, href: string) => path === href || (href !== "/dashboard" && path.startsWith(href + "/") && !(href === "/hearings" && path === "/hearings/new"));

/** Title and breadcrumb for the top bar, from the URL. */
export function pageTitle(path: string): { title: string; crumbs: { label: string; href?: string }[] } {
  if (/^\/cases\/[^/]+/.test(path)) return { title: "Case details", crumbs: [{ label: "Cases", href: "/cases" }, { label: "Case details" }] };
  if (path.startsWith("/settings/")) {
    const sub = { "/settings/jurisdiction": "Jurisdictions & language", "/settings/security": "Security & audit log", "/settings/developers": "Integrations & API", "/settings/team": "Team & roles", "/settings/account": "My account" }[path] ?? "Settings";
    return { title: sub, crumbs: [{ label: "Settings", href: "/settings" }, { label: sub }] };
  }
  if (path === "/admin" || path.startsWith("/admin/")) return { title: "Platform admin", crumbs: [{ label: "Platform admin" }] };
  if (path === "/deleted") return { title: "Recently deleted", crumbs: [{ label: "Documents", href: "/documents" }, { label: "Recently deleted" }] };
  if (path === "/no-access") return { title: "No access", crumbs: [{ label: "No access" }] };
  if (/^\/recordings\/[^/]+/.test(path)) return { title: "Recording", crumbs: [{ label: "Recordings", href: "/recordings" }, { label: "Recording" }] };
  if (/^\/clients\/[^/]+/.test(path)) return { title: "Client", crumbs: [{ label: "Clients", href: "/clients" }, { label: "Client" }] };
  if (path === "/recorder") return { title: "Record a meeting", crumbs: [{ label: "Recordings", href: "/recordings" }, { label: "Record" }] };
  if (path === "/hearings/new") return { title: "Log a hearing", crumbs: [{ label: "Hearings", href: "/hearings" }, { label: "Log a hearing" }] };
  if (path === "/search") return { title: "Search", crumbs: [{ label: "Workspace" }, { label: "Search" }] };
  if (path === "/notifications") return { title: "Notifications", crumbs: [{ label: "Workspace" }, { label: "Notifications" }] };
  if (path === "/onboarding") return { title: "Set up your firm", crumbs: [{ label: "Workspace" }, { label: "Set up" }] };
  const item = ALL.find((n) => isActive(path, n.href));
  const section = NAV_SECTIONS.find((s) => item && s.items.includes(item))?.title ?? "Workspace";
  return item ? { title: item.label, crumbs: [{ label: section }, { label: item.label }] } : { title: "Lawgic Pilot", crumbs: [] };
}
