import { Suspense } from "react";
import { requireUser, caseScope, requirePreview } from "@/lib/auth";
import { listCases } from "@/lib/queries";
import { ReceptionistSkeleton } from "@/components/skeletons";
import ReceptionistClient from "./ReceptionistClient";

async function Content() {
  const user = await requireUser();
  requirePreview(user);
  const cases = await listCases(caseScope(user));
  return <ReceptionistClient firm={user.firm.name} areas={user.firm.practiceAreas} cases={cases.map((c) => ({ id: c.id, title: c.title, client: c.client }))} />;
}

// Phase 3 front end: calls, chats and bookings are demo data; no phone line is connected.
export default function Page() {
  return <Suspense fallback={<ReceptionistSkeleton />}><Content /></Suspense>;
}
