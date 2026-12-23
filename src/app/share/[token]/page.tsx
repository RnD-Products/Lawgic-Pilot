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
  const [firm, link, kase, events, requests, unread] = await Promise.all([
    db.firm.findUnique({ where: { id: share.firmId }, select: { name: true, invoiceNote: true } }),
    db.shareLink.findUnique({ where: { id: share.linkId }, select: { expiresAt: true } }),
    db.case.findUnique({ where: { id: c.id }, select: { client: { select: { name: true } }, lead: { select: { name: true, email: true, title: true } } } }),
    db.calendarEvent.findMany({ where: { caseId: c.id, startAt: { gte: new Date() }, kind: { in: ["hearing", "meeting", "deadline"] } }, orderBy: { startAt: "asc" }, take: 5 }),
    db.clientMessage.findMany({ where: { caseId: c.id, kind: "request", done: false }, orderBy: { createdAt: "asc" } }),
    db.clientMessage.count({ where: { caseId: c.id, author: "firm" } }),
  ]);
  await audit(share.firmId, `share:${share.linkId}`, "view", "Case", c.id);

  // Only the sections the lawyer switched on ever leave the server.
  const on = new Set(share.sections);
  const data: ClientCase = {
    title: c.title, firm: firm?.name ?? "", area: c.area, stage: on.has("status") ? c.stage : undefined,
    nextDate: on.has("nextDate") ? c.nextDate : undefined, nextEvent: on.has("nextDate") ? c.nextEvent : undefined, court: on.has("nextDate") ? c.court : undefined,
    updates: on.has("updates") ? c.updates.filter((u) => u.shared && u.approved).map((u) => ({ id: u.id, date: u.date, text: u.text })) : undefined,
    stats: on.has("stats") ? { daysOpen: c.opened, hearings: c.hearings.length, documents: c.docs.filter((d) => d.sharedWithClient).length } : undefined,
    documents: on.has("documents") ? c.docs.filter((d) => d.sharedWithClient).map((d) => ({ id: d.id, name: d.name })) : undefined,
    invoices: on.has("invoices") ? c.invoices.filter((i) => i.status !== "Draft" && i.status !== "Void").map((i) => ({ id: i.id, number: i.number, amount: i.amount, due: i.due, status: i.status, description: i.description })) : undefined,
    dates: on.has("nextDate") ? events.map((e) => ({ id: e.id, date: e.startAt.toISOString(), title: e.title, kind: e.kind })) : undefined,
    requests: requests.map((r) => ({ id: r.id, text: r.text, date: r.createdAt.toISOString() })),
    clientName: kase?.client.name ?? "",
    lawyer: kase?.lead ? { name: kase.lead.name, email: kase.lead.email, title: kase.lead.title ?? "Your lawyer" } : undefined,
    expires: link?.expiresAt.toISOString() ?? "",
    hasMessages: unread > 0,
  };
  const tab = typeof sp.tab === "string" ? sp.tab : "overview";
  return <ClientView token={token} c={data} tab={tab} paid={sp.paid === "1"} demoPayments={!paymentsEnabled()} payNote={firm?.invoiceNote ?? undefined} />;
}

export default function SharePage(props: { params: Promise<{ token: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-10 text-sm text-slate-500">Loading your case…</div>}>
      <Share {...props} />
    </Suspense>
  );
}
