import { Suspense } from "react";
import { CaseSkeleton } from "@/components/skeletons";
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

export default function CasePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<CaseSkeleton />}>
      <CaseDetails params={params} />
    </Suspense>
  );
}
