import { Suspense } from "react";
import { Lock } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { roleLabel } from "@/lib/permissions";
import { Card, ButtonLink } from "@/components/ui";

async function Content({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const user = await requireUser();
  const { from } = await searchParams;
  const admin = from === "admin";
  return (
    <Card className="mx-auto mt-10 max-w-md text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted text-slate-600"><Lock size={20} aria-hidden /></span>
      <h1 className="mt-4 font-title text-2xl">{admin ? "This page is for the Lawgic Pilot team" : "You don\u2019t have access to this page"}</h1>
      {admin ? <p className="mt-2 text-sm text-slate-600">The platform console manages every firm that uses Lawgic Pilot, so only our own staff can open it. Everything for {user.firm.name} is in Settings.</p> : <p className="mt-2 text-sm text-slate-600">Your role is {roleLabel(user.role)}, which doesn&apos;t include it. If you need it for your work, ask an owner or admin at {user.firm.name} to change your role.</p>}
      <div className="mt-6 flex justify-center gap-2">{admin && <ButtonLink href="/settings" variant="secondary">Open Settings</ButtonLink>}<ButtonLink href="/dashboard">Back to dashboard</ButtonLink></div>
    </Card>
  );
}

export default function Page({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  return <Suspense fallback={null}><Content searchParams={searchParams} /></Suspense>;
}
