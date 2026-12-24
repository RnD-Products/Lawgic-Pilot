import { Suspense } from "react";
import { PlugZap } from "lucide-react";
import { requirePermission } from "@/lib/auth";
import { PageSkeleton } from "@/components/Skeleton";
import { PageHeader, Card, Badge, SectionTitle } from "@/components/ui";
import { aiEnabled } from "@/lib/ai";
import { transcriptionEnabled } from "@/lib/transcribe";
import { paymentsEnabled } from "@/lib/payments";

function Service({ name, on, envVar }: { name: string; on: boolean; envVar: string }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2.5">
      <span>{name}</span>
      {on ? <Badge tone="green" dot>Connected</Badge> : <span title={`Set ${envVar} on the server to connect`}><Badge tone="slate" dot>Not connected · demo mode</Badge></span>}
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
        <SectionTitle icon={PlugZap} title="Connected services" subtitle="Each one runs in a labelled demo mode until your firm's IT connects it." />
        <ul className="divide-y divide-line border-t border-line text-sm">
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
