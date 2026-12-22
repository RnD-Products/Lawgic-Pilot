import { Suspense } from "react";
import { PageSkeleton } from "@/components/Skeleton";
import DashboardView from "../dashboard/DashboardView";

// Colour variant of the dashboard for review: same page, cool blue palette (see the theme block in globals.css).
export default function Page() {
  return (
    <>
      <span data-palette="cool" hidden />
      <Suspense fallback={<PageSkeleton />}><DashboardView /></Suspense>
    </>
  );
}
