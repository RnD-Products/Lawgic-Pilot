import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import OnboardingForm from "./OnboardingForm";

async function Loader() {
  const user = await requireUser({ allowUnonboarded: true });
  const f = user.firm;
  return (
    <OnboardingForm
      initial={{ name: f.onboarded ? f.name : "", size: f.size ?? "Solo", country: f.country, state: f.region ?? "" }}
      initialAreas={f.practiceAreas} editing={f.onboarded}
    />
  );
}

export default function Page() {
  return <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-12 text-sm text-slate-500">Loading…</div>}><Loader /></Suspense>;
}
