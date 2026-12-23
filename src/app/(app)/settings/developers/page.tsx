import { Suspense } from "react";
import { requirePermission } from "@/lib/auth";
import { PageSkeleton } from "@/components/Skeleton";
import { PageHeader, Card, Badge } from "@/components/ui";
import { aiEnabled } from "@/lib/ai";
import { transcriptionEnabled } from "@/lib/transcribe";
import { paymentsEnabled } from "@/lib/payments";

function Service({ name, on, envVar }: { name: string; on: boolean; envVar: string }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2.5">
      <span>{name}</span>
      {on ? <Badge tone="green" dot>Connected</Badge> : <span className="flex items-center gap-2 text-xs text-slate-500"><Badge tone="amber" dot>Demo</Badge>needs <code>{envVar}</code></span>}
    </li>
  );
}
import SettingsNav from "../SettingsNav";
import Developers from "./Developers";

async function Content() {
  const user = await requirePermission("settings.manage");
  return (
    <>
      <PageHeader title="Settings" subtitle={user.firm.name} />
      <SettingsNav active="/settings/developers" role={user.role} />
      <Card className="mb-6">
        <h2 className="font-semibold">Connected services</h2>
        <p className="mt-1 text-sm text-slate-500">Each service runs in a clearly labelled demo mode until its key is added to the server&apos;s environment.</p>
        <ul className="mt-2 divide-y divide-line text-sm">
          <Service name="AI summaries and hearing extraction (Claude)" on={aiEnabled()} envVar="ANTHROPIC_API_KEY" />
          <Service name="Speech-to-text (Deepgram)" on={transcriptionEnabled()} envVar="DEEPGRAM_API_KEY" />
          <Service name="Online payments (Stripe)" on={paymentsEnabled()} envVar="STRIPE_SECRET_KEY" />
          <Service name="Permanent file storage (Vercel Blob or S3)" on={false} envVar="BLOB_READ_WRITE_TOKEN" />
          <Service name="Email (invites, resets, client alerts)" on={false} envVar="RESEND_API_KEY" />
        </ul>
      </Card>
      <Developers />
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<PageSkeleton />}><Content /></Suspense>;
}
