import { Suspense } from "react";
import { requireUser, caseScope, requirePreview } from "@/lib/auth";
import { listCases } from "@/lib/queries";
import { today } from "@/lib/format";
import { DocketsSkeleton } from "@/components/skeletons";
import DocketsClient from "./DocketsClient";

async function Content() {
  const user = await requireUser(); // reads the session, so the request time below is per-request
  requirePreview(user);
  const cases = (await listCases(caseScope(user))).filter((c) => c.status !== "Closed");
  return <DocketsClient cases={cases} todayIso={today()} />;
}

// Phase 3 front end: docket entries, court connections and e-filing are simulated demo data.
export default function Page() {
  return <Suspense fallback={<DocketsSkeleton />}><Content /></Suspense>;
}
