import { Suspense } from "react";
import { Lock } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { roleLabel } from "@/lib/permissions";
import { Card, ButtonLink } from "@/components/ui";

async function Content() {
  const user = await requireUser();
  return (
    <Card className="mx-auto mt-10 max-w-md text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted text-slate-600"><Lock size={20} aria-hidden /></span>
      <h1 className="mt-4 font-title text-2xl">You don&apos;t have access to this page</h1>
      <p className="mt-2 text-sm text-slate-600">Your role is {roleLabel(user.role)}, which doesn&apos;t include it. If you need it for your work, ask an owner or admin at {user.firm.name} to change your role.</p>
      <div className="mt-6 flex justify-center"><ButtonLink href="/dashboard">Back to dashboard</ButtonLink></div>
    </Card>
  );
}

export default function Page() {
  return <Suspense fallback={null}><Content /></Suspense>;
}
