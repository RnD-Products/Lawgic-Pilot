import { Suspense } from "react";
import { requirePermission } from "@/lib/auth";
import { JurisdictionSettingsSkeleton } from "@/components/skeletons";
import JurisdictionForm from "./JurisdictionForm";

async function Content() {
  await requirePermission("settings.manage");
  return (
    <>
      <JurisdictionForm />
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<JurisdictionSettingsSkeleton />}><Content /></Suspense>;
}
