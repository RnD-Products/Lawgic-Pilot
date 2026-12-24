import { Suspense } from "react";
import { requirePermission, caseScope, requirePreview } from "@/lib/auth";
import { activeCaseOptions, listCases } from "@/lib/queries";
import { PRACTICE_AREAS } from "@/lib/format";
import { ResearchSkeleton } from "@/components/skeletons";
import ResearchClient from "./ResearchClient";

async function Content() {
  const user = await requirePermission("ai.use");
  requirePreview(user);
  const [options, cases] = await Promise.all([activeCaseOptions(caseScope(user)), listCases(caseScope(user))]);
  const past = cases.filter((c) => c.status === "Closed").map((c) => ({ id: c.id, title: c.title, area: c.area, outcome: c.outcome ?? "Closed", court: c.court, lead: c.lead }));
  return <ResearchClient cases={options} pastMatters={past} areas={user.firm.practiceAreas.length ? user.firm.practiceAreas : [...PRACTICE_AREAS]} />;
}

// Phase 2 front end: research runs on fictional sample data until a research provider is connected.
export default function Page() {
  return <Suspense fallback={<ResearchSkeleton />}><Content /></Suspense>;
}
