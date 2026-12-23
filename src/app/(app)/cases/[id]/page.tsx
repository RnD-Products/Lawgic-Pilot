import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser, caseScope } from "@/lib/auth";
import { getCase, listShareLinks, listTeam } from "@/lib/queries";
import CaseTabs from "./CaseTabs";

// The case id is URL data, so it is read inside a Suspense boundary; the skeleton approximates the final layout.
async function CaseDetails({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, user] = await Promise.all([params, requireUser()]);
  const c = await getCase(caseScope(user), id);
  if (!c) notFound();
  const [links, team] = await Promise.all([listShareLinks(user.firm.id, c.id), listTeam(user.firm.id)]);
  return <CaseTabs c={c} links={links} team={team.map(({ id, name, role, title }) => ({ id, name, role, title }))} currentUserId={user.id} role={user.role} />;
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
