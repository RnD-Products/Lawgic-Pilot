import { Suspense } from "react";
import { requireUser, caseScope, requirePreview } from "@/lib/auth";
import { activeCaseOptions } from "@/lib/queries";
import { KnowledgeSkeleton } from "@/components/skeletons";
import KnowledgeClient from "./KnowledgeClient";

async function Content() {
  const user = await requireUser();
  requirePreview(user);
  return <KnowledgeClient cases={await activeCaseOptions(caseScope(user))} />;
}

// Phase 3 front end: the library is sample content; "Use in case" saves a real copy into the case.
export default function Page() {
  return <Suspense fallback={<KnowledgeSkeleton />}><Content /></Suspense>;
}
