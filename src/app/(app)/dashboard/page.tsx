import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/skeletons";
import { Atlas } from "./AtlasView";

// Data is read at request time; the page streams in behind its own boundary so client navigations show a skeleton instantly.
export default function Page({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  return <Suspense fallback={<DashboardSkeleton />}><Atlas searchParams={searchParams} /></Suspense>;
}
