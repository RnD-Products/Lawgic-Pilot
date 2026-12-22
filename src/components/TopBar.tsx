import { Suspense } from "react";
import Link from "next/link";
import { Search, Mic, Settings } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { Avatar } from "./SidebarUser";
import TopBarTitle from "./TopBarTitle";
import { btn } from "./ui/styles";

async function TopAvatar() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <Link href="/settings" className="rounded-full" title={`${user.name} · settings`} aria-label="Your settings">
      <Avatar name={user.name} size={40} />
    </Link>
  );
}

/** Sticky top of the main area: page title + breadcrumb, search and quick actions. */
export default function TopBar() {
  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line bg-canvas/95 px-4 py-4 backdrop-blur supports-[backdrop-filter]:bg-canvas/85 md:px-8 md:py-5">
      <Suspense fallback={<span className="h-7 w-40 rounded-lg bg-muted" />}><TopBarTitle /></Suspense>
      <div className="ml-auto flex w-full items-center gap-2 sm:w-auto">
        <form action="/cases" role="search" aria-label="Search the workspace" className="relative flex-1 sm:w-[320px] sm:flex-none">
          <Search size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
          <label htmlFor="global-search" className="sr-only">Search cases and clients</label>
          <input id="global-search" name="q" type="search" placeholder="Search cases, clients, documents…"
            className="h-10 w-full rounded-full border border-transparent bg-field pl-11 pr-4 text-sm placeholder:text-slate-500 hover:border-line focus:border-accent-500 focus:bg-surface" />
        </form>
        <Link href="/recorder" className={btn.icon} aria-label="Record a meeting" title="Record a meeting"><Mic size={17} aria-hidden /></Link>
        <Link href="/settings" className={`${btn.icon} hidden sm:grid`} aria-label="Settings" title="Settings"><Settings size={17} aria-hidden /></Link>
        <Suspense fallback={<span className="h-10 w-10 rounded-full bg-muted" />}><TopAvatar /></Suspense>
      </div>
    </header>
  );
}
