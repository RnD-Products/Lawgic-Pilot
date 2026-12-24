import Link from "next/link";
import { Scale, SearchX } from "lucide-react";
import { btn } from "@/components/ui";

export const metadata = { title: "Not found — Lawgic Pilot" };

// Shown for unknown URLs and for cases that don't exist in your firm (status 404).
export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col px-6 py-6 md:px-10">
      <Link href="/dashboard" className="flex w-fit items-center gap-2.5">
        <Scale size={26} strokeWidth={2} aria-hidden className="shrink-0 text-[#40ce82]" />
        <span className="text-base font-semibold tracking-tight">Lawgic Pilot</span>
      </Link>
      <div className="grid flex-1 place-items-center">
        <div className="w-full max-w-md rounded-3xl bg-white px-8 py-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted text-slate-600"><SearchX size={22} aria-hidden /></span>
          <p className="mt-4 text-xs font-medium uppercase tracking-wide text-slate-500">Error 404</p>
          <h1 className="mt-1 font-title text-3xl">We couldn&apos;t find that page</h1>
          <p className="mt-3 text-sm text-slate-600">The case or page may have been removed, or the link may be mistyped. Cases are only visible to members of the firm that owns them.</p>
          <div className="mt-7 flex justify-center gap-3">
            <Link href="/cases" className={btn.primary}>Go to cases</Link>
            <Link href="/dashboard" className={btn.secondary}>Dashboard</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
