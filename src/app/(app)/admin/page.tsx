import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { AdminSkeleton } from "@/components/skeletons";
import { PageHeader } from "@/components/ui";
import PlatformConsole, { type FirmRow, type RecentUser } from "./PlatformConsole";

async function Content() {
  const user = await requireUser();
  if (!user.platformAdmin) redirect("/no-access?from=admin");
  const firms = await db.firm.findMany({
    include: { users: { select: { active: true, passwordHash: true, lastActiveAt: true, role: true, name: true, email: true } }, _count: { select: { cases: true } } },
    orderBy: { createdAt: "desc" },
  });
  const rows: FirmRow[] = firms.map((f) => {
    const last = f.users.map((u) => u.lastActiveAt?.getTime() ?? 0).reduce((a, b) => Math.max(a, b), 0);
    const owner = f.users.find((u) => u.role === "OWNER");
    return {
      id: f.id, name: f.name, plan: f.plan, region: f.region ?? "", size: f.size ?? "", areas: Array.isArray(f.practiceAreas) ? (f.practiceAreas as string[]) : [],
      owner: owner ? `${owner.name} · ${owner.email}` : "—",
      members: f.users.filter((u) => u.active && u.passwordHash).length, invited: f.users.filter((u) => u.active && !u.passwordHash).length,
      cases: f._count.cases, createdAt: f.createdAt.toISOString(), lastActive: last ? new Date(last).toISOString() : null,
      suspended: Boolean(f.suspendedAt), onboarded: f.onboarded, mine: f.id === user.firm.id,
    };
  });
  const recent = await db.user.findMany({ where: { lastActiveAt: { not: null } }, orderBy: { lastActiveAt: "desc" }, take: 8, include: { firm: { select: { name: true } } } });
  const recentUsers: RecentUser[] = recent.map((u) => ({ id: u.id, name: u.name, email: u.email, firm: u.firm.name, role: u.role, lastActive: u.lastActiveAt!.toISOString() }));
  return (
    <>
      <PageHeader title="Platform admin" subtitle="Every firm using this Lawgic Pilot installation. Only Lawgic Pilot staff can see this page." />
      <PlatformConsole firms={rows} recent={recentUsers} />
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<AdminSkeleton />}><Content /></Suspense>;
}
