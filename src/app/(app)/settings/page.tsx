import { Suspense } from "react";
import { PageSkeleton } from "@/components/Skeleton";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listTeam } from "@/lib/queries";
import { aiEnabled } from "@/lib/ai";
import { transcriptionEnabled } from "@/lib/transcribe";
import { paymentsEnabled } from "@/lib/payments";
import { Card, PageHeader, Badge } from "@/components/ui";
import TeamRoles from "./TeamRoles";
import SettingsNav from "./SettingsNav";
import SampleData from "./SampleData";
import { db } from "@/lib/db";
import { hasSampleData } from "@/lib/sample-seed";


function Service({ name, on, envVar }: { name: string; on: boolean; envVar: string }) {
  return (
    <li className="flex items-center justify-between gap-2">
      <span>{name}</span>
      {on ? <Badge tone="green">Connected</Badge> : <span className="flex items-center gap-2 text-xs text-slate-500"><Badge tone="amber">Demo</Badge>add {envVar}</span>}
    </li>
  );
}

async function SettingsPage() {
  const user = await requireUser();
  const [team, sample] = await Promise.all([listTeam(user.firm.id), hasSampleData(db, user.firm.id)]);
  return (
    <>
      <PageHeader title="Settings" subtitle={user.firm.name} />
      <SettingsNav active="/settings" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Practice areas</h2>
          <p className="mt-1 text-sm text-slate-500">These set your case types, stages, templates and statistics.</p>
          <div className="mt-3 flex flex-wrap gap-2">{user.firm.practiceAreas.map((a) => <Badge key={a} tone="violet">{a}</Badge>)}</div>
          <Link href="/onboarding" className="mt-4 inline-block text-sm font-medium text-ink hover:underline">Edit firm & practice areas →</Link>
        </Card>
        <Card>
          <h2 className="font-semibold">Services</h2>
          <p className="mt-1 text-sm text-slate-500">Each service runs in clearly labeled demo mode until its key is added to <code>.env.local</code>.</p>
          <ul className="mt-3 space-y-2 text-sm">
            <Service name="AI summaries & hearing extraction (Claude)" on={aiEnabled()} envVar="ANTHROPIC_API_KEY" />
            <Service name="Speech-to-text (Deepgram)" on={transcriptionEnabled()} envVar="DEEPGRAM_API_KEY" />
            <Service name="Online payments (Stripe)" on={paymentsEnabled()} envVar="STRIPE_SECRET_KEY" />
            <Service name="Cloud file storage (S3)" on={false} envVar="STORAGE_BUCKET (local ./uploads for now)" />
          </ul>
        </Card>
        <TeamRoles team={team} currentUserId={user.id} />
        <SampleData loaded={sample} isOwner={user.role === "OWNER"} />
        <Card>
          <h2 className="font-semibold">Security</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>✓ Passwords hashed (scrypt); sessions stored server-side</li>
            <li>✓ Every record scoped to your firm</li>
            <li>✓ Audit log of share-link views, downloads and changes</li>
            <li>✓ Client data never used to train AI</li>
            <li className="text-slate-500">○ Two-factor sign-in and encryption at rest: production hardening step</li>
          </ul>
          <Link href="/settings/security" className="mt-4 inline-block text-sm font-medium text-ink hover:underline">Open security & compliance center →</Link>
        </Card>
      </div>
    </>
  );
}

// Data is read at request time; the page streams in behind its own boundary so client navigations show a skeleton instantly.
export default function Page() {
  return <Suspense fallback={<PageSkeleton />}><SettingsPage /></Suspense>;
}
