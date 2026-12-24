import { Suspense } from "react";
import { requirePermission } from "@/lib/auth";
import { PageSkeleton } from "@/components/Skeleton";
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
  return <Suspense fallback={<PageSkeleton />}><Content /></Suspense>;
}
