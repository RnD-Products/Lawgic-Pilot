import { Suspense } from "react";
import { PageSkeleton } from "@/components/Skeleton";
import { Atlas } from "../dashboard/AtlasView";

// Data is read at request time; the page streams in behind its own boundary so client navigations show a skeleton instantly.
export default function Page({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  return <Suspense fallback={<PageSkeleton />}><Atlas searchParams={searchParams} /></Suspense>;
}
