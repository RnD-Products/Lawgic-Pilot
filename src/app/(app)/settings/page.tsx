import { Suspense } from "react";
import { PageSkeleton } from "@/components/Skeleton";
import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { Card, PageHeader, Badge } from "@/components/ui";
import SettingsNav from "./SettingsNav";
import SampleData from "./SampleData";
import { db } from "@/lib/db";
import { hasSampleData } from "@/lib/sample-seed";


async function SettingsPage() {
  const user = await requirePermission("settings.manage");
  const [sample, members] = await Promise.all([hasSampleData(db, user.firm.id), db.user.count({ where: { firmId: user.firm.id, active: true } })]);
  return (
    <>
      <PageHeader title="Settings" subtitle={user.firm.name} />
      <SettingsNav active="/settings" role={user.role} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Practice areas</h2>
          <p className="mt-1 text-sm text-slate-500">These set your case types, stages, templates and statistics.</p>
          <div className="mt-3 flex flex-wrap gap-2">{user.firm.practiceAreas.map((a) => <Badge key={a} tone="violet">{a}</Badge>)}</div>
          <Link href="/onboarding" className="mt-4 inline-block text-sm font-medium text-ink hover:underline">Edit firm & practice areas →</Link>
        </Card>
        <Card>
          <h2 className="font-semibold">Plan</h2>
          <p className="mt-1 text-sm text-slate-500">Your subscription and seats.</p>
          <div className="mt-3 flex items-baseline gap-3"><span className="font-title text-3xl">{user.firm.plan}</span><Badge tone="blue">{members} active {members === 1 ? "seat" : "seats"}</Badge></div>
          <p className="mt-2 text-sm text-slate-600">Billing for the subscription itself isn&apos;t connected yet. Plans and seat counts are managed by Lawgic Pilot.</p>
          <Link href="/settings/team" className="mt-4 inline-block text-sm font-medium text-ink hover:underline">Manage team →</Link>
        </Card>
        <SampleData loaded={sample} isOwner={user.role === "OWNER" || user.role === "ADMIN"} />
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
