import { Suspense } from "react";
import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import { inviteFor } from "@/app/actions/team";
import InviteForm from "./InviteForm";

export const metadata = { title: "Join your firm — Lawgic Pilot", robots: { index: false, follow: false } };

async function Invite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const info = await inviteFor(token);
  if (!info) {
    return (
      <div className="text-center">
        <h1 className="text-[26px] font-medium tracking-tight">This link has expired</h1>
        <p className="mt-2 text-sm text-[#5f6268]">Links work once and last 7 days. Ask your firm&apos;s owner or admin to send you a new one.</p>
        <Link href="/login" className="mt-6 inline-flex h-11 items-center rounded-full border border-[#0c2426]/20 bg-white px-5 text-sm font-medium">Go to sign in</Link>
      </div>
    );
  }
  return <InviteForm token={token} info={info} />;
}

export default function Page(props: { params: Promise<{ token: string }> }) {
  return (
    <AuthShell>
      <Suspense fallback={<p className="text-center text-sm text-[#5f6268]">Checking your link…</p>}><Invite {...props} /></Suspense>
    </AuthShell>
  );
}
