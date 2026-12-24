import { Suspense } from "react";
import { RecorderSkeleton } from "@/components/skeletons";
import { requirePermission, caseScope } from "@/lib/auth";
import { activeCaseOptions } from "@/lib/queries";
import { aiEnabled } from "@/lib/ai";
import { transcriptionEnabled } from "@/lib/transcribe";
import Recorder from "./Recorder";

async function Content() {
  const user = await requirePermission("recordings.manage");
  const cases = await activeCaseOptions(caseScope(user));
  return <Recorder cases={cases} region={user.firm.region} lawyer={user.name} firm={user.firm.name} demo={{ ai: !aiEnabled(), stt: !transcriptionEnabled() }} preview={user.firm.previewFeatures} />;
}

// Data is read at request time; the page streams in behind its own boundary so client navigations show a skeleton instantly.
export default function Page() {
  return <Suspense fallback={<RecorderSkeleton />}><Content /></Suspense>;
}
