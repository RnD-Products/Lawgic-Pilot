import { Suspense } from "react";
import { requireUser, caseScope } from "@/lib/auth";
import { listCases } from "@/lib/queries";
import { TemplatesSkeleton } from "@/components/skeletons";
import TemplatesClient from "./TemplatesClient";

async function Content() {
  const user = await requireUser();
  const cases = (await listCases(caseScope(user))).filter((c) => c.status !== "Closed");
  return (
    <TemplatesClient
      firm={user.firm.name} lawyer={user.name} areas={user.firm.practiceAreas}
      cases={cases.map((c) => ({ id: c.id, title: c.title, number: c.number, court: c.court, judge: c.judge, client: c.client, area: c.area, nextDate: c.nextDate ?? "" }))}
    />
  );
}

export default function Page() {
  return <Suspense fallback={<TemplatesSkeleton />}><Content /></Suspense>;
}
