import { Suspense } from "react";
import { db } from "@/lib/db";
import { audit } from "@/lib/auth";
import { loadShare } from "@/lib/share-server";
import { getCase } from "@/lib/queries";
import { paymentsEnabled } from "@/lib/payments";
import ClientView, { type ClientCase } from "./ClientView";
import PinForm from "./PinForm";

export const metadata = { title: "Your case — Lawgic Pilot", robots: { index: false, follow: false } };

function Message({ title, text }: { title: string; text: string }) {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-slate-500">{text}</p>
    </div>
  );
}

async function Share({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ token }, sp] = await Promise.all([params, searchParams]);
  const share = await loadShare(token);
  if (share.state === "invalid") return <Message title="Link not found" text="Check the link your lawyer sent you, or ask them for a new one." />;
  if (share.state === "expired") return <Message title="This link has expired" text="Ask your lawyer to send you a new link." />;
  if (share.state === "revoked") return <Message title="This link is no longer active" text="Your lawyer turned this link off. Ask them for a new one if you still need access." />;
  if (share.state === "pin") return <PinForm token={token} />;
  if (share.state !== "ok") return null;

  const c = await getCase(share.firmId, share.caseId);
  if (!c) return <Message title="Link not found" text="Ask your lawyer for a new link." />;
  const firm = await db.firm.findUnique({ where: { id: share.firmId }, select: { name: true } });
  await audit(share.firmId, `share:${share.linkId}`, "view", "Case", c.id);

  // Only the sections the lawyer switched on ever leave the server.
  const on = new Set(share.sections);
  const data: ClientCase = {
    title: c.title, firm: firm?.name ?? "", area: c.area, stage: on.has("status") ? c.stage : undefined,
    nextDate: on.has("nextDate") ? c.nextDate : undefined, nextEvent: on.has("nextDate") ? c.nextEvent : undefined, court: on.has("nextDate") ? c.court : undefined,
    updates: on.has("updates") ? c.updates.filter((u) => u.shared && u.approved).map((u) => ({ id: u.id, date: u.date, text: u.text })) : undefined,
    stats: on.has("stats") ? { daysOpen: c.opened, hearings: c.hearings.length, documents: c.docs.filter((d) => d.sharedWithClient).length } : undefined,
    documents: on.has("documents") ? c.docs.filter((d) => d.sharedWithClient).map((d) => ({ id: d.id, name: d.name })) : undefined,
    invoices: on.has("invoices") ? c.invoices.filter((i) => i.status !== "Draft" && i.status !== "Void").map((i) => ({ id: i.id, number: i.number, amount: i.amount, due: i.due, status: i.status })) : undefined,
  };
  return <ClientView token={token} c={data} paid={sp.paid === "1"} demoPayments={!paymentsEnabled()} />;
}

export default function SharePage(props: { params: Promise<{ token: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-10 text-sm text-slate-500">Loading your case…</div>}>
      <Share {...props} />
    </Suspense>
  );
}
