import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { PageSkeleton } from "@/components/Skeleton";
import { PageHeader } from "@/components/ui";
import { ROLE_INFO, type RoleKey } from "@/lib/permissions";
import SettingsNav from "../SettingsNav";
import AccountForms from "./AccountForms";

async function Content() {
  const user = await requireUser();
  return (
    <>
      <PageHeader title="Settings" subtitle={user.firm.name} />
      <SettingsNav active="/settings/account" role={user.role} />
      <AccountForms me={{ id: user.id, name: user.name, email: user.email, title: user.title, role: ROLE_INFO[user.role as RoleKey]?.label ?? user.role, roleInfo: ROLE_INFO[user.role as RoleKey]?.description ?? "", firm: user.firm.name }} />
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<PageSkeleton />}><Content /></Suspense>;
}
