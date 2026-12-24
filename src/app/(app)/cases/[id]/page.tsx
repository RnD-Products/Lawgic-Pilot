import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser, caseScope } from "@/lib/auth";
import { getCase, listShareLinks, listTeam } from "@/lib/queries";
import { can } from "@/lib/permissions";
import CaseTabs from "./CaseTabs";
import PageName from "@/components/PageName";

// The case id is URL data, so it is read inside a Suspense boundary; the skeleton approximates the final layout.
async function CaseDetails({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, user] = await Promise.all([params, requireUser()]);
  const full = await getCase(caseScope(user), id);
  if (!full) notFound();
  // Only send the browser what this role may see: no meeting content without recordings access, no money without billing access.
  const c = {
    ...full,
    meetings: can(user.role, "recordings.view") ? full.meetings : [],
    invoices: can(user.role, "billing.view") ? full.invoices : [],
    ...(can(user.role, "billing.view") ? {} : { billed: 0, paid: 0 }),
  };
  const [links, team] = await Promise.all([can(user.role, "share.manage") ? listShareLinks(user.firm.id, c.id) : Promise.resolve([]), listTeam(user.firm.id)]);
  return <><PageName name={c.title} /><CaseTabs c={c} links={links} team={team.map(({ id, name, role, title }) => ({ id, name, role, title }))} currentUserId={user.id} role={user.role} preview={user.firm.previewFeatures} /></>;
}

function CaseSkeleton() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading case">
      <div className="mb-6">
        <div className="h-4 w-16 rounded bg-slate-200" />
        <div className="mt-3 h-7 w-72 rounded bg-slate-200" />
        <div className="mt-2 h-4 w-96 max-w-full rounded bg-slate-100" />
      </div>
      <div className="mb-6 h-32 rounded-xl bg-muted" /><div className="mb-6 h-11 w-[36rem] max-w-full rounded-xl bg-muted" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="h-28 rounded-xl bg-muted" />
        <div className="h-28 rounded-xl bg-muted" />
        <div className="h-28 rounded-xl bg-muted" />
      </div>
    </div>
  );
}

export default function CasePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<CaseSkeleton />}>
      <CaseDetails params={params} />
    </Suspense>
  );
}
