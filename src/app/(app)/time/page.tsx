import { Suspense } from "react";
import { requirePermission, caseScope } from "@/lib/auth";
import { listCases } from "@/lib/queries";
import { suggestTime } from "@/lib/demo/time";
import { TimeSkeleton } from "@/components/skeletons";
import { ListPlus, Clock, Briefcase } from "lucide-react";
import { Card, PageHeader, Stat } from "@/components/ui";
import TimeSuggestions from "@/components/TimeSuggestions";

async function Content() {
  const user = await requirePermission("billing.view");
  const cases = (await listCases(caseScope(user))).filter((c) => c.status !== "Closed");
  const suggestions = cases.flatMap(suggestTime).sort((a, b) => b.date.localeCompare(a.date));
  const hours = suggestions.reduce((s, x) => s + x.hours, 0);
  return (
    <>
      <PageHeader title="Time capture" subtitle="Time entries suggested from your meetings, hearings and documents. Review, then bill." />
      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3">
        <Stat icon={ListPlus} label="Suggested entries" value={String(suggestions.length)} />
        <Stat icon={Clock} label="Suggested hours" value={hours.toFixed(1)} />
        <Stat icon={Briefcase} label="Open cases" value={String(cases.length)} />
      </div>
      <Card><TimeSuggestions suggestions={suggestions} showCase defaultRate={user.firm.hourlyRate} /></Card>
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<TimeSkeleton />}><Content /></Suspense>;
}
