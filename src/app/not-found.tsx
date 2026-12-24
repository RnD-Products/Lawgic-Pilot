import Link from "next/link";
import { btn } from "@/components/ui";

export const metadata = { title: "Not found — Lawgic Pilot" };

// Shown for unknown URLs and for cases that don't exist in your firm (status 404).
export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="max-w-md text-center">
        <p className="text-sm font-medium text-brand-600">404</p>
        <h1 className="mt-2 text-2xl font-semibold">We couldn&apos;t find that page</h1>
        <p className="mt-2 text-slate-500">The case or page may have been removed, or the link may be mistyped. Cases are only visible to members of the firm that owns them.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/cases" className={btn.primary}>Go to cases</Link>
          <Link href="/dashboard" className={btn.secondary}>Dashboard</Link>
        </div>
      </div>
    </main>
  );
}
