import { Suspense } from "react";
import { HearingNewSkeleton } from "@/components/skeletons";
import { requireUser, caseScope } from "@/lib/auth";
import { activeCaseOptions } from "@/lib/queries";
import { aiEnabled } from "@/lib/ai";
import HearingForm from "./HearingForm";

async function Content() {
  const user = await requireUser();
  const cases = await activeCaseOptions(caseScope(user));
  return <HearingForm cases={cases} ai={aiEnabled()} />;
}

// Data is read at request time; the page streams in behind its own boundary so client navigations show a skeleton instantly.
export default function Page() {
  return <Suspense fallback={<HearingNewSkeleton />}><Content /></Suspense>;
}
