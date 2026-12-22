import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { PageSkeleton } from "@/components/Skeleton";
import { PageHeader } from "@/components/ui";
import SettingsNav from "../SettingsNav";
import Developers from "./Developers";

async function Content() {
  const user = await requireUser();
  return (
    <>
      <PageHeader title="Settings" subtitle={user.firm.name} />
      <SettingsNav active="/settings/developers" />
      <Developers />
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<PageSkeleton />}><Content /></Suspense>;
}
