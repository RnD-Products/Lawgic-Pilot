import { Suspense } from "react";
import { requireUser, caseScope } from "@/lib/auth";
import { listCases } from "@/lib/queries";
import { PRACTICE_AREAS } from "@/lib/format";
import { PageSkeleton } from "@/components/Skeleton";
import IntakeClient from "./IntakeClient";

async function Content() {
  const user = await requireUser();
  const cases = await listCases(caseScope(user));
  return (
    <IntakeClient
      cases={cases.map((c) => ({ id: c.id, title: c.title, client: c.client }))}
      areas={user.firm.practiceAreas.length ? user.firm.practiceAreas : [...PRACTICE_AREAS]}
      firm={user.firm.name} lawyer={user.name}
    />
  );
}

// Phase 2 front end: intake submissions and e-signature are demo data; "Convert to case" creates a real case.
export default function Page() {
  return <Suspense fallback={<PageSkeleton />}><Content /></Suspense>;
}
