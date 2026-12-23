import "server-only";
import { db } from "./db";
import { isoDay, today, daysFromToday, fmtDate } from "./format";

export type Note = { id: string; kind: "hearing" | "task" | "review" | "invoice" | "update" | "paid" | "message"; title: string; detail: string; href: string; date: string; urgent?: boolean };

/** What needs attention now, computed from the firm's data: nothing is stored, so it is always current. */
export async function notificationsFor(firmId: string): Promise<Note[]> {
  const t0 = today(), soon = daysFromToday(2), weekAgo = new Date(Date.now() - 7 * 864e5);
  const [events, tasks, drafts, invoices, updates, paid, msgs] = await Promise.all([
    db.calendarEvent.findMany({ where: { kind: "hearing", case: { firmId }, startAt: { gte: new Date(t0 + "T00:00:00"), lte: new Date(soon + "T23:59:59") } }, include: { case: { select: { id: true, title: true } } }, orderBy: { startAt: "asc" } }),
    db.task.findMany({ where: { done: false, case: { firmId }, dueAt: { lt: new Date(t0 + "T00:00:00") } }, include: { case: { select: { id: true, title: true } } }, orderBy: { dueAt: "asc" }, take: 20 }),
    db.meeting.findMany({ where: { state: "DRAFT", case: { firmId } }, include: { case: { select: { title: true } } }, orderBy: { createdAt: "desc" }, take: 10 }),
    db.invoice.findMany({ where: { firmId, status: { in: ["SENT", "OVERDUE"] }, dueAt: { lt: new Date(t0 + "T00:00:00") } }, include: { client: true }, take: 10 }),
    db.clientUpdate.findMany({ where: { state: "DRAFT", case: { firmId } }, include: { case: { select: { id: true, title: true } } }, take: 10 }),
    db.invoice.findMany({ where: { firmId, status: "PAID", paidAt: { gte: weekAgo } }, include: { client: true }, orderBy: { paidAt: "desc" }, take: 5 }),
    db.clientMessage.findMany({ where: { author: "client", readAt: null, case: { firmId } }, include: { case: { select: { id: true, title: true, client: { select: { name: true } } } } }, orderBy: { createdAt: "desc" }, take: 10 }),
  ]);
  const money = (c: number) => (c / 100).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  return [
    ...msgs.map((m) => ({ id: `c-${m.id}`, kind: "message" as const, title: m.kind === "upload" ? `${m.case.client.name} sent ${m.text}` : `${m.case.client.name}: “${m.text.slice(0, 60)}${m.text.length > 60 ? "…" : ""}”`, detail: m.case.title, href: `/cases/${m.case.id}?tab=client-portal`, date: isoDay(m.createdAt), urgent: true })),
    ...events.map((e) => ({ id: `h-${e.id}`, kind: "hearing" as const, title: `${isoDay(e.startAt) === t0 ? "Today" : isoDay(e.startAt) === daysFromToday(1) ? "Tomorrow" : fmtDate(isoDay(e.startAt))}: ${e.title}`, detail: e.case.title, href: `/cases/${e.case.id}?tab=hearings`, date: isoDay(e.startAt), urgent: true })),
    ...invoices.map((i) => ({ id: `i-${i.id}`, kind: "invoice" as const, title: `${i.number} is overdue`, detail: `${i.client.name} · ${money(i.amountCents)}`, href: "/billing?view=Overdue", date: i.dueAt ? isoDay(i.dueAt) : t0, urgent: true })),
    ...tasks.map((t) => ({ id: `t-${t.id}`, kind: "task" as const, title: `Overdue: ${t.text}`, detail: t.case.title, href: `/cases/${t.case.id}?tab=tasks`, date: t.dueAt ? isoDay(t.dueAt) : t0 })),
    ...drafts.map((m) => ({ id: `m-${m.id}`, kind: "review" as const, title: `Review the summary of “${m.title}”`, detail: m.case.title, href: `/recordings/${m.id}`, date: isoDay(m.createdAt) })),
    ...updates.map((u) => ({ id: `u-${u.id}`, kind: "update" as const, title: "Client update waiting for approval", detail: u.case.title, href: `/cases/${u.case.id}`, date: isoDay(u.createdAt) })),
    ...paid.map((i) => ({ id: `p-${i.id}`, kind: "paid" as const, title: `${i.client.name} paid ${i.number}`, detail: money(i.amountCents), href: "/billing?view=Paid", date: i.paidAt ? isoDay(i.paidAt) : t0 })),
  ];
}
