import Link from "next/link";
import { btn } from "@/components/ui";

// Fallback inside the app shell (sidebar stays) when a page calls notFound() after streaming has started.
export default function AppNotFound() {
  return (
    <div className="mx-auto mt-10 max-w-md rounded-3xl bg-white px-8 py-10 text-center">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Error 404</p>
      <h1 className="mt-1 font-title text-3xl">We couldn&apos;t find that</h1>
      <p className="mt-2 text-slate-500">It may have been removed, or the link may be mistyped. Cases are only visible to members of the firm that owns them.</p>
      <Link href="/cases" className={`mt-6 ${btn.primary}`}>Go to cases</Link>
    </div>
  );
}
