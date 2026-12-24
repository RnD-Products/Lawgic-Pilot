import { Suspense } from "react";
import Link from "next/link";
import { Search, Scale } from "lucide-react";
import { notificationsFor } from "@/lib/notifications";
import Notifications from "./Notifications";
import { RoleNewMenu } from "./RoleNav";
import { getCurrentUser } from "@/lib/auth";
import { Avatar } from "./SidebarUser";
import TopBarTitle from "./TopBarTitle";
import SearchShortcut from "./SearchShortcut";

async function TopAvatar() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <Link href="/settings/account" className="rounded-full" title={`${user.name} · my account`} aria-label="My account">
      <Avatar name={user.name} size={40} />
    </Link>
  );
}

async function Bell() {
  const user = await getCurrentUser();
  if (!user) return null;
  return <Notifications notes={await notificationsFor(user)} />;
}

/** Top of the main area: page title + breadcrumb, search and quick actions. Stays in view on desktop, scrolls away on phones. */
export default function TopBar() {
  return (
    <header className="relative z-30 flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line bg-canvas/95 px-4 py-4 backdrop-blur supports-[backdrop-filter]:bg-canvas/85 md:sticky md:top-0 md:px-8 md:py-5">
      <Link href="/dashboard" className="flex items-center gap-2 md:hidden" aria-label="Lawgic Pilot home"><Scale size={22} strokeWidth={2} aria-hidden className="text-[#40ce82]" /></Link>
      <Suspense fallback={<span className="h-7 w-40 rounded-lg bg-muted" />}><TopBarTitle /></Suspense>
      <div className="ml-auto flex w-full items-center gap-2 sm:w-auto">
        <form action="/search" role="search" aria-label="Search the workspace" className="relative flex-1 sm:w-[320px] sm:flex-none">
          <Search size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
          <label htmlFor="global-search" className="sr-only">Search everything</label>
          <input id="global-search" name="q" type="search" placeholder="Search cases, clients, documents, transcripts…" aria-keyshortcuts="Meta+K Control+K"
            className="h-10 w-full rounded-full border border-transparent bg-field pl-11 pr-14 text-sm placeholder:text-slate-500 hover:border-line focus:border-accent-500 focus:bg-surface" />
          <kbd aria-hidden className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md bg-surface px-1.5 py-0.5 text-[11px] font-medium text-slate-500 sm:block">⌘K</kbd>
          <SearchShortcut />
        </form>
        <Suspense fallback={<span className="hidden h-10 w-[92px] rounded-full bg-muted sm:inline-block" />}><RoleNewMenu /></Suspense>
        <Suspense fallback={<span className="h-10 w-10 rounded-full bg-muted" />}><Bell /></Suspense>
        <Suspense fallback={<span className="h-10 w-10 rounded-full bg-muted" />}><TopAvatar /></Suspense>
      </div>
    </header>
  );
}
