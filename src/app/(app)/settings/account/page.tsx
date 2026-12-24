import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { AccountSettingsSkeleton } from "@/components/skeletons";
import { ROLE_INFO, type RoleKey } from "@/lib/permissions";
import AccountForms from "./AccountForms";

async function Content() {
  const user = await requireUser();
  return (
    <>
      <AccountForms me={{ id: user.id, name: user.name, email: user.email, title: user.title, role: ROLE_INFO[user.role as RoleKey]?.label ?? user.role, roleInfo: ROLE_INFO[user.role as RoleKey]?.description ?? "", firm: user.firm.name }} />
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<AccountSettingsSkeleton />}><Content /></Suspense>;
}
