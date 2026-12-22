import { Suspense } from "react";
import { PageSkeleton } from "@/components/Skeleton";
import DashboardView from "../dashboard/DashboardView";

// Colour variant of the dashboard for review: same page, grey and green palette (see the theme block in globals.css).
export default function Page() {
  return (
    <>
      <span data-palette="green" hidden />
      <Suspense fallback={<PageSkeleton />}><DashboardView /></Suspense>
    </>
  );
}
