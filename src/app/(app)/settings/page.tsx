import { Suspense } from "react";
import { PageSkeleton } from "@/components/Skeleton";
import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { Card, PageHeader, Badge, SectionTitle } from "@/components/ui";
import { Layers, CreditCard, ShieldCheck } from "lucide-react";
import SettingsNav from "./SettingsNav";
import SampleData from "./SampleData";
import { FirmProfile, PreviewFeatures } from "./FirmProfile";
import { db } from "@/lib/db";
import { hasSampleData } from "@/lib/sample-seed";


async function SettingsPage() {
  const user = await requirePermission("settings.manage");
  const [sample, members, firm] = await Promise.all([
    hasSampleData(db, user.firm.id), db.user.count({ where: { firmId: user.firm.id, active: true } }),
    db.firm.findUniqueOrThrow({ where: { id: user.firm.id } }),
  ]);
  return (
    <>
      <PageHeader title="Settings" subtitle={user.firm.name} />
      <SettingsNav active="/settings" role={user.role} />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="lg:row-span-3 [&>*]:h-full"><FirmProfile firm={{ name: firm.name, address: firm.address ?? "", phone: firm.phone ?? "", website: firm.website ?? "", hourlyRate: firm.hourlyRateCents / 100, invoiceDueDays: firm.invoiceDueDays, invoiceNote: firm.invoiceNote ?? "" }} /></div>
        <Card>
          <SectionTitle icon={Layers} title="Practice areas" subtitle="These set your case types, stages, templates and statistics." />
          <div className="flex flex-wrap gap-2">{user.firm.practiceAreas.map((a) => <Badge key={a} tone="violet">{a}</Badge>)}</div>
          <Link href="/onboarding" className="mt-4 inline-block text-sm font-medium text-ink hover:underline">Change practice areas →</Link>
        </Card>
        <Card>
          <SectionTitle icon={CreditCard} title="Plan" subtitle="Your subscription and seats." />
          <div className="flex items-baseline gap-3"><span className="font-title text-3xl">{user.firm.plan}</span><Badge tone="blue">{members} active {members === 1 ? "seat" : "seats"}</Badge></div>
          <p className="mt-2 text-sm text-slate-600">Billing for the subscription itself isn&apos;t connected yet. Plans and seat counts are managed by Lawgic Pilot.</p>
          <Link href="/settings/team" className="mt-4 inline-block text-sm font-medium text-ink hover:underline">Manage team →</Link>
        </Card>
        <PreviewFeatures on={firm.previewFeatures} />
        <SampleData loaded={sample} isOwner={user.role === "OWNER" || user.role === "ADMIN"} />
        <Card>
          <SectionTitle icon={ShieldCheck} title="Security" subtitle="How your firm's data is protected" />
          <ul className="space-y-2 text-sm text-slate-600">
            <li>✓ Passwords hashed (scrypt); sessions stored server-side</li>
            <li>✓ Every record scoped to your firm</li>
            <li>✓ Audit log of share-link views, downloads and changes</li>
            <li>✓ Client data never used to train AI</li>
            <li>✓ Sign-in paused for 15 minutes after 5 wrong passwords</li>
          </ul>
          <Link href="/settings/security" className="mt-4 inline-block text-sm font-medium text-ink hover:underline">Open the audit log →</Link>
        </Card>
      </div>
    </>
  );
}

// Data is read at request time; the page streams in behind its own boundary so client navigations show a skeleton instantly.
export default function Page() {
  return <Suspense fallback={<PageSkeleton />}><SettingsPage /></Suspense>;
}
