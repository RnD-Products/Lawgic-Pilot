import { Suspense } from "react";
import { requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageSkeleton } from "@/components/Skeleton";
import { PageHeader } from "@/components/ui";
import SettingsNav from "../SettingsNav";
import SecurityCenter from "./SecurityCenter";

async function Content() {
  const user = await requirePermission("settings.manage");
  // Real, firm-scoped audit log (read-only). Everything else on this page is a demo control.
  const [rows, users] = await Promise.all([
    db.auditLog.findMany({ where: { firmId: user.firm.id }, orderBy: { at: "desc" }, take: 100 }),
    db.user.findMany({ where: { firmId: user.firm.id }, select: { id: true, name: true } }),
  ]);
  const names = new Map(users.map((u) => [u.id, u.name]));
  const log = rows.map((r) => ({
    id: r.id, at: r.at.toISOString(), action: r.action, entity: r.entity,
    actor: r.actor.startsWith("share:") ? "Client (share link)" : names.get(r.actor) ?? (r.actor === "system" ? "System" : "Former member"),
  }));
  return (
    <>
      <PageHeader title="Settings" subtitle={user.firm.name} />
      <SettingsNav active="/settings/security" role={user.role} />
      <SecurityCenter log={log} preview={user.firm.previewFeatures} />
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<PageSkeleton />}><Content /></Suspense>;
}
