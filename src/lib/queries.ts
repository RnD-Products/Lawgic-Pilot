import "server-only";
import { db, strings } from "./db";
import { fmtDuration, fmtSize, isoDay, today } from "./format";
import type { CaseOption, CaseView, InvoiceStatusLabel, InvoiceView, ShareLinkView } from "./types";
import type { Prisma } from "@/generated/prisma/client";

// Firm-scoped reads. Every function takes firmId from requireUser(); never from the client.

const day = (d?: Date | null) => (d ? isoDay(d) : undefined);
const STATUS = { ACTIVE: "Active", ON_HOLD: "On hold", CLOSED: "Closed" } as const;
const OUTCOME: Record<string, string> = { WON: "Won", SETTLED: "Settled", LOST: "Lost", DISMISSED: "Dismissed", OTHER: "Other" };

export function invoiceStatus(i: { status: string; dueAt: Date | null }): InvoiceStatusLabel {
  if (i.status === "PAID") return "Paid";
  if (i.status === "VOID") return "Void";
  if (i.status === "DRAFT") return "Draft";
  if (i.dueAt && isoDay(i.dueAt) < today()) return "Overdue";
  return "Due";
}

type InvoiceRow = Prisma.InvoiceGetPayload<{ include: { client: true; case: { select: { title: true } } } }>;
export const toInvoiceView = (i: InvoiceRow): InvoiceView => ({
  id: i.id, number: i.number, caseId: i.caseId, caseTitle: i.case.title, client: i.client.name, description: i.description ?? undefined,
  amount: i.amountCents / 100, status: invoiceStatus(i), due: day(i.dueAt), account: i.account === "TRUST" ? "Trust" : "Operating",
  provider: i.provider ?? undefined, issued: day(i.createdAt), paidOn: day(i.paidAt),
});

const caseInclude = {
  client: true, lead: true, members: { select: { userId: true } },
  documents: { where: { deletedAt: null }, orderBy: { createdAt: "desc" } },
  meetings: { where: { deletedAt: null }, orderBy: { createdAt: "desc" } },
  hearings: { orderBy: { date: "desc" } },
  tasks: { include: { owner: true }, orderBy: [{ done: "asc" }, { dueAt: "asc" }] },
  updates: { orderBy: { createdAt: "desc" } },
  invoices: { include: { client: true, case: { select: { title: true } } }, orderBy: { createdAt: "desc" } },
  events: { orderBy: { startAt: "asc" } },
} satisfies Prisma.CaseInclude;
type CaseRow = Prisma.CaseGetPayload<{ include: typeof caseInclude }>;

function toCaseView(c: CaseRow): CaseView {
  const now = today();
  const next = c.events.find((e) => isoDay(e.startAt) >= now);
  const invoices = c.invoices.map(toInvoiceView);
  return {
    id: c.id, title: c.title, number: c.number ?? "", area: c.practiceArea, client: c.client.name, clientEmail: c.client.email ?? "",
    court: c.court ?? "", judge: c.judge ?? "", stage: c.stage, opened: isoDay(c.openedAt),
    nextDate: day(next?.startAt), nextEvent: next?.title, lead: c.lead?.name ?? "—", leadId: c.leadId, memberIds: c.members.map((m) => m.userId),
    status: STATUS[c.status], outcome: c.outcome ? OUTCOME[c.outcome] : undefined,
    billed: invoices.filter((i) => i.status !== "Void").reduce((s, i) => s + i.amount, 0),
    paid: invoices.filter((i) => i.status === "Paid").reduce((s, i) => s + i.amount, 0),
    hours: c.hours,
    docs: c.documents.map((d) => ({
      id: d.id, name: d.name, type: d.docType ?? "Document", uploaded: isoDay(d.createdAt), size: fmtSize(d.sizeBytes), tags: strings(d.tags), sharedWithClient: d.sharedWithClient,
    })),
    meetings: c.meetings.map((m) => ({
      id: m.id, date: isoDay(m.createdAt), title: m.title, duration: fmtDuration(m.durationSec), consent: m.consentGiven, consentNames: strings(m.consentNames),
      summary: m.summary ?? "", keyFacts: strings(m.keyFacts), actionItems: strings(m.actionItems), clientUpdateDraft: m.clientUpdateDraft ?? "",
      state: m.state, summarySource: m.summarySource ?? "", transcriptSource: m.transcriptSource ?? "", hasAudio: Boolean(m.audioKey),
    })),
    hearings: c.hearings.map((h) => ({
      id: h.id, date: isoDay(h.date), title: h.title, court: c.court ?? "", outcome: h.outcome ?? undefined, summary: h.summary ?? undefined,
      nextDate: day(h.nextDate), courtAsks: strings(h.courtAsks), source: h.source ?? undefined,
    })),
    events: c.events.map((e) => ({ id: e.id, title: e.title, date: isoDay(e.startAt), kind: e.kind })),
    updates: c.updates.map((u) => ({ id: u.id, date: isoDay(u.createdAt), text: u.text, shared: u.shared, approved: u.state === "APPROVED" })),
    tasks: c.tasks.map((t) => ({ id: t.id, text: t.text, due: day(t.dueAt), done: t.done, owner: t.owner?.name ?? "—", ownerId: t.ownerId ?? undefined, source: t.source ?? undefined })),
    invoices,
  };
}

/** A firm id, or a case scope from caseScope(user) so restricted people only see their own cases. */
type Scope = string | { firmId: string; OR?: object[] };
const where = (s: Scope) => (typeof s === "string" ? { firmId: s } : s);

export async function getCase(scope: Scope, id: string) {
  const c = await db.case.findFirst({ where: { id, ...where(scope) }, include: caseInclude });
  return c ? toCaseView(c) : null;
}

export async function listCases(scope: Scope) {
  const rows = await db.case.findMany({ where: where(scope), include: caseInclude, orderBy: [{ status: "asc" }, { openedAt: "desc" }] });
  return rows.map(toCaseView);
}

export async function activeCaseOptions(scope: Scope): Promise<CaseOption[]> {
  return db.case.findMany({ where: { ...where(scope), status: "ACTIVE" }, select: { id: true, title: true }, orderBy: { title: "asc" } });
}

export async function listInvoices(scope: Scope) {
  const w = where(scope);
  const rows = await db.invoice.findMany({ where: { firmId: w.firmId, ...(w.OR ? { case: w } : {}) }, include: { client: true, case: { select: { title: true } } }, orderBy: { createdAt: "desc" } });
  return rows.map(toInvoiceView);
}

export async function listTeam(firmId: string) {
  return db.user.findMany({ where: { firmId, active: true }, select: { id: true, name: true, role: true, title: true }, orderBy: { createdAt: "asc" } });
}

export async function listShareLinks(firmId: string, caseId: string): Promise<ShareLinkView[]> {
  const rows = await db.shareLink.findMany({ where: { caseId, case: { firmId } }, orderBy: { createdAt: "desc" } });
  const now = new Date();
  return rows.map((l) => ({
    id: l.id, token: l.token, sections: strings(l.sections), hasPin: Boolean(l.pinHash), expiresAt: isoDay(l.expiresAt),
    revoked: Boolean(l.revokedAt), expired: l.expiresAt < now, createdAt: l.createdAt.toISOString(),
  }));
}
