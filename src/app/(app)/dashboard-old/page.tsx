import { Suspense } from "react";
import { PageSkeleton } from "@/components/Skeleton";
import DashboardView from "../dashboard/DashboardView";

// Earlier dashboard layout, kept for comparison (not linked in the menu).
export default function Page() {
  return <Suspense fallback={<PageSkeleton />}><DashboardView /></Suspense>;
}
