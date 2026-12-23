import { Suspense } from "react";
import { requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageSkeleton } from "@/components/Skeleton";
import { PageHeader } from "@/components/ui";
import { assignableRoles } from "@/lib/permissions";
import SettingsNav from "../SettingsNav";
import TeamManager, { type TeamMember } from "./TeamManager";

async function Content() {
  const user = await requirePermission("team.manage");
  const rows = await db.user.findMany({
    where: { firmId: user.firm.id },
    select: { id: true, name: true, email: true, role: true, title: true, active: true, passwordHash: true, invitedAt: true, lastActiveAt: true, createdAt: true, _count: { select: { leadCases: true, caseMemberships: true } } },
    orderBy: [{ active: "desc" }, { createdAt: "asc" }],
  });
  const members: TeamMember[] = rows.map((r) => ({
    id: r.id, name: r.name, email: r.email, role: r.role, title: r.title,
    status: !r.active ? "off" : r.passwordHash ? "active" : "invited",
    invitedAt: r.invitedAt?.toISOString() ?? null, lastActiveAt: r.lastActiveAt?.toISOString() ?? null,
    cases: r._count.leadCases + r._count.caseMemberships,
  }));
  return (
    <>
      <PageHeader title="Settings" subtitle={user.firm.name} />
      <SettingsNav active="/settings/team" role={user.role} />
      <TeamManager members={members} me={user.id} myRole={user.role} assignable={assignableRoles(user.role)} restricted={user.firm.restrictCaseAccess} />
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<PageSkeleton />}><Content /></Suspense>;
}
