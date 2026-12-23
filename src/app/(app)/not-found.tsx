import Link from "next/link";

// Fallback inside the app shell (sidebar stays) when a page calls notFound() after streaming has started.
export default function AppNotFound() {
  return (
    <div className="mx-auto mt-16 max-w-md text-center">
      <p className="text-sm font-medium text-brand-600">404</p>
      <h1 className="mt-2 text-2xl font-semibold">We couldn&apos;t find that</h1>
      <p className="mt-2 text-slate-500">It may have been removed, or the link may be mistyped. Cases are only visible to members of the firm that owns them.</p>
      <Link href="/cases" className="mt-6 inline-block rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-ink">Go to cases</Link>
    </div>
  );
}
