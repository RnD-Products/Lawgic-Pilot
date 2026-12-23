"use client"; // Error boundaries must be Client Components
import { useEffect } from "react";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";

// Shown inside the app shell (sidebar stays) when a page fails to load or render.
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div role="alert" className="mx-auto mt-16 max-w-md rounded-2xl bg-surface p-8 text-center">
      <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-xl bg-muted text-slate-700"><TriangleAlert size={22} aria-hidden /></span>
      <h1 className="text-lg font-semibold">This page didn&apos;t load</h1>
      <p className="mt-2 text-sm text-slate-500">Something went wrong on our side. Your data is safe. Try again, or go back to the dashboard.</p>
      <div className="mt-5 flex justify-center gap-3">
        <button onClick={() => retry()} className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-ink hover:bg-primary-hover">Try again</button>
        <Link href="/dashboard" className="rounded-full border border-line bg-surface px-4 py-2 text-sm hover:bg-muted">Dashboard</Link>
      </div>
    </div>
  );
}
