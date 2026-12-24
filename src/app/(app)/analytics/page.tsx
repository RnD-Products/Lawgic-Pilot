import { Suspense } from "react";
import { requirePermission, caseScope, requirePreview } from "@/lib/auth";
import { listCases } from "@/lib/queries";
import { AnalyticsSkeleton } from "@/components/skeletons";
import AnalyticsClient from "./AnalyticsClient";

async function Content() {
  const user = await requirePermission("ai.use");
  requirePreview(user);
  const cases = await listCases(caseScope(user));
  return <AnalyticsClient firmCases={cases.map((c) => ({ id: c.id, title: c.title, judge: c.judge, court: c.court, area: c.area, outcome: c.outcome ?? c.status }))} />;
}

// Phase 3 front end: all analytics are made-up demo numbers until a court-data provider is connected.
export default function Page() {
  return <Suspense fallback={<AnalyticsSkeleton />}><Content /></Suspense>;
}
