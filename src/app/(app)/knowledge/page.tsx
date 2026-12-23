import { Suspense } from "react";
import { requireUser, caseScope } from "@/lib/auth";
import { activeCaseOptions } from "@/lib/queries";
import { PageSkeleton } from "@/components/Skeleton";
import KnowledgeClient from "./KnowledgeClient";

async function Content() {
  const user = await requireUser();
  return <KnowledgeClient cases={await activeCaseOptions(caseScope(user))} />;
}

// Phase 3 front end: the library is sample content; "Use in case" saves a real copy into the case.
export default function Page() {
  return <Suspense fallback={<PageSkeleton />}><Content /></Suspense>;
}
