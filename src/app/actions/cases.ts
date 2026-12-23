"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { money } from "@/lib/format";
import { db } from "@/lib/db";
import { audit, caseScope, requireCan, requireUser, NOT_ALLOWED, type CurrentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { MAX_UPLOAD_BYTES, storage, storageKey } from "@/lib/storage";
import { MAX_FILES_PER_UPLOAD, extensionOf, isAllowedUpload } from "@/lib/uploads";
import { stagesFor } from "@/lib/format";
import type { ActionResult } from "@/lib/types";

// Every action re-checks the session and scopes writes to the signed-in user's firm.

async function ownCase(user: CurrentUser, caseId: string) {
  const c = await db.case.findFirst({ where: { id: caseId, ...caseScope(user) }, select: { id: true, clientId: true, title: true, practiceArea: true, status: true } });
  if (!c) throw new Error("Case not found");
  return c;
}
const fail = (e: unknown): ActionResult => ({ ok: false, error: e instanceof Error ? e.message : "Something went wrong" });
const refreshAll = () => revalidatePath("/", "layout");
const dateOrNull = (s: FormDataEntryValue | null) => (s && String(s) ? new Date(String(s) + "T12:00:00Z") : null);

const NewCase = z.object({
  title: z.string().trim().min(1, "Enter a case title").max(200),
  number: z.string().trim().max(60).optional(),
  practiceArea: z.string().trim().min(1, "Choose a practice area").max(60),
  court: z.string().trim().max(200).optional(),
  judge: z.string().trim().max(100).optional(),
  clientId: z.string().max(40).optional(), // an existing client
  clientName: z.string().trim().max(150).optional(),
  clientEmail: z.union([z.literal(""), z.string().trim().toLowerCase().email("Enter a valid client email")]).optional(),
  leadId: z.string().max(40).optional(), // the intake lead this case comes from
});

export async function createCase(_: ActionResult | undefined, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  if (!can(user.role, "cases.create")) return { ok: false, error: NOT_ALLOWED };
  const parsed = NewCase.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  // Reuse the client when one was picked, or when a client with the same email already exists, so nobody is listed twice.
  let client = v.clientId ? await db.client.findFirst({ where: { id: v.clientId, firmId: user.firm.id } }) : null;
  if (v.clientId && !client) return { ok: false, error: "That client wasn't found" };
  if (!client && v.clientEmail) client = await db.client.findFirst({ where: { firmId: user.firm.id, email: v.clientEmail } });
  if (!client && !v.clientName) return { ok: false, error: "Enter the client's name" };
  const c = await db.case.create({
    data: {
      firm: { connect: { id: user.firm.id } }, lead: { connect: { id: user.id } }, title: v.title, number: v.number || null, practiceArea: v.practiceArea,
      court: v.court || null, judge: v.judge || null, stage: stagesFor(v.practiceArea)[0],
      client: client ? { connect: { id: client.id } } : { create: { firmId: user.firm.id, name: v.clientName!, email: v.clientEmail || null } },
    },
  });
  if (v.leadId) await db.intakeLead.updateMany({ where: { id: v.leadId, firmId: user.firm.id }, data: { status: "Converted", caseId: c.id } });
  await audit(user.firm.id, user.id, "create", "Case", c.id);
  refreshAll();
  redirect(`/cases/${c.id}`);
}

export async function updateStage(caseId: string, stage: string): Promise<ActionResult> {
  try {
    const user = await requireCan("cases.edit");
    const c = await ownCase(user, caseId);
    if (!(stagesFor(c.practiceArea) as readonly string[]).includes(stage)) return { ok: false, error: "That stage doesn't apply to this case" };
    // A case on hold stays on hold when its stage changes; only Resume makes it active again.
    const status = stage === "Closed" ? "CLOSED" : c.status === "ON_HOLD" ? "ON_HOLD" : "ACTIVE";
    await db.case.update({ where: { id: caseId }, data: { stage, status, closedAt: stage === "Closed" ? new Date() : null } });
    await audit(user.firm.id, user.id, "update", "Case", caseId);
    refreshAll();
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function uploadDocuments(caseId: string, form: FormData): Promise<ActionResult> {
  try {
    const user = await requireCan("cases.edit");
    await ownCase(user, caseId);
    const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
    if (!files.length) return { ok: false, error: "Choose a file to upload" };
    if (files.length > MAX_FILES_PER_UPLOAD) return { ok: false, error: `Upload up to ${MAX_FILES_PER_UPLOAD} files at a time` };
    // Check every file before storing any, so a bad file doesn't leave a half-finished upload.
    const bad = files.find((f) => !isAllowedUpload(f.name));
    if (bad) return { ok: false, error: `${bad.name}: this file type isn't supported. Use PDF, Word, Excel, images, audio, text or email files.` };
    const big = files.find((f) => f.size > MAX_UPLOAD_BYTES);
    if (big) return { ok: false, error: `${big.name} is larger than 50 MB` };
    for (const f of files) {
      const key = storageKey(user.firm.id, "documents", f.name);
      await storage.put(key, Buffer.from(await f.arrayBuffer()), f.type);
      const ext = extensionOf(f.name);
      const doc = await db.document.create({
        data: {
          caseId, name: f.name, storageKey: key, mimeType: f.type || "application/octet-stream", sizeBytes: f.size, uploadedById: user.id,
          docType: ext === "pdf" ? "PDF" : ["doc", "docx"].includes(ext) ? "Word" : f.type.startsWith("image/") ? "Image" : "Document",
          // Text files are searchable right away; OCR for PDFs/images is a later step.
          ocrText: f.type.startsWith("text/") ? (await f.text()).slice(0, 200_000) : null,
        },
      });
      await audit(user.firm.id, user.id, "create", "Document", doc.id);
    }
    refreshAll();
    return { ok: true, message: `${files.length} file${files.length > 1 ? "s" : ""} uploaded` };
  } catch (e) { return fail(e); }
}

export async function setDocumentShared(docId: string, shared: boolean): Promise<ActionResult> {
  try {
    const user = await requireCan("share.manage");
    const doc = await db.document.findFirst({ where: { id: docId, case: caseScope(user) } });
    if (!doc) return { ok: false, error: "Document not found" };
    await db.document.update({ where: { id: docId }, data: { sharedWithClient: shared } });
    await audit(user.firm.id, user.id, shared ? "share" : "update", "Document", docId);
    refreshAll();
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function addTask(caseId: string, form: FormData): Promise<ActionResult> {
  try {
    const user = await requireCan("cases.edit");
    await ownCase(user, caseId);
    const text = String(form.get("text") ?? "").trim().slice(0, 300);
    if (!text) return { ok: false, error: "Describe the task" };
    const ownerId = String(form.get("ownerId") ?? "") || user.id;
    const owner = await db.user.findFirst({ where: { id: ownerId, firmId: user.firm.id } });
    await db.task.create({ data: { caseId, text, dueAt: dateOrNull(form.get("due")), ownerId: owner?.id ?? user.id, source: "manual" } });
    refreshAll();
    return { ok: true };
  } catch (e) { return fail(e); }
}

/** Change a task's text, due date or owner. */
export async function updateTask(taskId: string, form: FormData): Promise<ActionResult> {
  try {
    const user = await requireCan("cases.edit");
    const t = await db.task.findFirst({ where: { id: taskId, case: caseScope(user) } });
    if (!t) return { ok: false, error: "Task not found" };
    const text = String(form.get("text") ?? "").trim().slice(0, 300);
    if (!text) return { ok: false, error: "Describe the task" };
    const ownerId = String(form.get("ownerId") ?? "");
    const owner = ownerId ? await db.user.findFirst({ where: { id: ownerId, firmId: user.firm.id } }) : null;
    await db.task.update({ where: { id: taskId }, data: { text, dueAt: dateOrNull(form.get("due")), ownerId: owner?.id ?? t.ownerId } });
    refreshAll();
    return { ok: true, message: "Task updated" };
  } catch (e) { return fail(e); }
}

export async function deleteTask(taskId: string): Promise<ActionResult> {
  try {
    const user = await requireCan("cases.edit");
    const t = await db.task.findFirst({ where: { id: taskId, case: caseScope(user) } });
    if (!t) return { ok: false, error: "Task not found" };
    await db.task.delete({ where: { id: taskId } });
    await audit(user.firm.id, user.id, "delete", "Task", taskId);
    refreshAll();
    return { ok: true, message: "Task deleted" };
  } catch (e) { return fail(e); }
}

export async function toggleTask(taskId: string, done: boolean): Promise<ActionResult> {
  try {
    const user = await requireCan("cases.edit");
    const t = await db.task.findFirst({ where: { id: taskId, case: caseScope(user) } });
    if (!t) return { ok: false, error: "Task not found" };
    await db.task.update({ where: { id: taskId }, data: { done } });
    refreshAll();
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function approveClientUpdate(updateId: string, text: string, share: boolean): Promise<ActionResult> {
  try {
    const user = await requireCan("share.manage");
    const u = await db.clientUpdate.findFirst({ where: { id: updateId, case: caseScope(user) } });
    if (!u) return { ok: false, error: "Update not found" };
    await db.clientUpdate.update({ where: { id: updateId }, data: { text: text.trim().slice(0, 4000) || u.text, state: "APPROVED", shared: share } });
    await audit(user.firm.id, user.id, "approve", "ClientUpdate", updateId);
    refreshAll();
    return { ok: true };
  } catch (e) { return fail(e); }
}

const NewInvoice = z.object({
  amount: z.coerce.number().positive("Enter an amount").max(10_000_000),
  description: z.string().trim().max(300).optional(),
  account: z.enum(["OPERATING", "TRUST"]),
  due: z.string().optional(),
});

export async function createInvoice(caseId: string, form: FormData): Promise<ActionResult> {
  try {
    const user = await requireCan("billing.edit");
    const c = await ownCase(user, caseId);
    const parsed = NewInvoice.safeParse(Object.fromEntries(form));
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
    const v = parsed.data;
    const last = await db.invoice.findMany({ where: { firmId: user.firm.id }, select: { number: true } });
    const count = Math.max(last.length, ...last.map((i) => Number(i.number.replace(/\D/g, "")) - 1100 + 1).filter(Number.isFinite));
    const inv = await db.invoice.create({
      data: {
        firmId: user.firm.id, number: `INV-${1100 + count}`, caseId, clientId: c.clientId, amountCents: Math.round(v.amount * 100),
        description: v.description || "Legal services", account: v.account, status: "DRAFT", dueAt: v.due ? new Date(v.due + "T12:00:00Z") : null,
      },
    });
    await audit(user.firm.id, user.id, "create", "Invoice", inv.id);
    refreshAll();
    return { ok: true, message: `Draft ${inv.number} created` };
  } catch (e) { return fail(e); }
}

export async function markInvoicePaid(invoiceId: string): Promise<ActionResult> {
  try {
    const user = await requireCan("billing.edit");
    const inv = await db.invoice.findFirst({ where: { id: invoiceId, firmId: user.firm.id, case: caseScope(user) } });
    if (!inv) return { ok: false, error: "Invoice not found" };
    await db.invoice.update({ where: { id: invoiceId }, data: { status: "PAID", paidAt: new Date(), provider: inv.provider ?? "manual" } });
    await audit(user.firm.id, user.id, "pay", "Invoice", invoiceId);
    refreshAll();
    return { ok: true };
  } catch (e) { return fail(e); }
}

/** Draft → sent. In demo mode nothing is emailed; the client sees it on their shared link. */
export async function sendInvoice(invoiceId: string): Promise<ActionResult> {
  try {
    const user = await requireCan("billing.edit");
    const inv = await db.invoice.findFirst({ where: { id: invoiceId, firmId: user.firm.id, case: caseScope(user) }, include: { client: true } });
    if (!inv) return { ok: false, error: "Invoice not found" };
    if (inv.status !== "DRAFT") return { ok: false, error: "Only draft invoices can be sent" };
    const firm = await db.firm.findUnique({ where: { id: user.firm.id }, select: { invoiceDueDays: true } });
    await db.invoice.update({ where: { id: invoiceId }, data: { status: "SENT", dueAt: inv.dueAt ?? new Date(Date.now() + (firm?.invoiceDueDays ?? 30) * 864e5) } });
    await audit(user.firm.id, user.id, "send", "Invoice", invoiceId);
    refreshAll();
    return { ok: true, message: `${inv.number} sent${inv.client.email ? ` to ${inv.client.email}` : ""}` };
  } catch (e) { return fail(e); }
}

/** Reminds the client about an unpaid invoice: a message on their case page (and email once connected). */
export async function remindInvoice(invoiceId: string): Promise<ActionResult> {
  try {
    const user = await requireCan("billing.edit");
    const inv = await db.invoice.findFirst({ where: { id: invoiceId, firmId: user.firm.id, case: caseScope(user) } });
    if (!inv) return { ok: false, error: "Invoice not found" };
    if (inv.status !== "SENT" && inv.status !== "OVERDUE") return { ok: false, error: "Only unpaid invoices can be reminded" };
    const late = inv.dueAt && inv.dueAt < new Date();
    const amount = money(inv.amountCents / 100);
    await db.clientMessage.create({ data: { caseId: inv.caseId, author: "firm", kind: "message", text: `A friendly reminder: invoice ${inv.number} for ${amount} ${late ? "is past due" : "is due soon"}. You can pay it securely from the Invoices screen of this page. Reply here if you have any questions.` } });
    await audit(user.firm.id, user.id, "remind", "Invoice", invoiceId);
    refreshAll();
    return { ok: true, message: `Reminder for ${inv.number} posted to the client's case page` };
  } catch (e) { return fail(e); }
}

/** Cancels an invoice. Drafts are deleted; sent invoices are kept and marked void for the record. */
export async function voidInvoice(invoiceId: string): Promise<ActionResult> {
  try {
    const user = await requireCan("billing.edit");
    const inv = await db.invoice.findFirst({ where: { id: invoiceId, firmId: user.firm.id, case: caseScope(user) } });
    if (!inv) return { ok: false, error: "Invoice not found" };
    if (inv.status === "PAID") return { ok: false, error: "Paid invoices can't be voided. Record a refund instead." };
    if (inv.status === "DRAFT") await db.invoice.delete({ where: { id: invoiceId } });
    else await db.invoice.update({ where: { id: invoiceId }, data: { status: "VOID" } });
    await audit(user.firm.id, user.id, inv.status === "DRAFT" ? "delete" : "void", "Invoice", invoiceId);
    refreshAll();
    return { ok: true, message: inv.status === "DRAFT" ? `Draft ${inv.number} deleted` : `${inv.number} voided` };
  } catch (e) { return fail(e); }
}

const EditCase = z.object({
  title: z.string().trim().min(1, "Enter a case title").max(200),
  number: z.string().trim().max(60).optional(),
  court: z.string().trim().max(200).optional(),
  judge: z.string().trim().max(100).optional(),
  clientName: z.string().trim().min(1, "Enter the client's name").max(150),
  clientEmail: z.union([z.literal(""), z.string().trim().email("Enter a valid client email")]).optional(),
  clientPhone: z.string().trim().max(40).optional(),
});

export async function updateCase(caseId: string, form: FormData): Promise<ActionResult> {
  try {
    const user = await requireCan("cases.edit");
    const c = await ownCase(user, caseId);
    const parsed = EditCase.safeParse(Object.fromEntries(form));
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
    const v = parsed.data;
    await db.$transaction([
      db.case.update({ where: { id: caseId }, data: { title: v.title, number: v.number || null, court: v.court || null, judge: v.judge || null } }),
      db.client.update({ where: { id: c.clientId }, data: { name: v.clientName, email: v.clientEmail || null, phone: v.clientPhone || null } }),
    ]);
    await audit(user.firm.id, user.id, "update", "Case", caseId);
    refreshAll();
    return { ok: true, message: "Case details saved" };
  } catch (e) { return fail(e); }
}

/** Put on hold, archive (close) or reopen a case. Nothing is deleted. */
export async function setCaseStatus(caseId: string, status: "ACTIVE" | "ON_HOLD" | "CLOSED", outcome?: "WON" | "SETTLED" | "LOST" | "DISMISSED" | "OTHER"): Promise<ActionResult> {
  try {
    const user = await requireCan("cases.archive");
    await ownCase(user, caseId);
    await db.case.update({ where: { id: caseId }, data: { status, closedAt: status === "CLOSED" ? new Date() : null, ...(status === "CLOSED" ? { outcome: outcome ?? null } : {}) } });
    await audit(user.firm.id, user.id, status === "CLOSED" ? "archive" : "update", "Case", caseId);
    refreshAll();
    return { ok: true, message: status === "CLOSED" ? "Case archived" : status === "ON_HOLD" ? "Case put on hold" : "Case reopened" };
  } catch (e) { return fail(e); }
}

/** Removes a document and its file. */
export async function deleteDocument(docId: string): Promise<ActionResult> {
  try {
    const user = await requireCan("cases.edit");
    const d = await db.document.findFirst({ where: { id: docId, deletedAt: null, case: caseScope(user) } });
    if (!d) return { ok: false, error: "Document not found" };
    // Kept in Recently deleted for 30 days so a mistake can be undone.
    await db.document.update({ where: { id: docId }, data: { deletedAt: new Date(), sharedWithClient: false } });
    await audit(user.firm.id, user.id, "delete", "Document", docId);
    refreshAll();
    return { ok: true, message: `${d.name} moved to Recently deleted` };
  } catch (e) { return fail(e); }
}

/** Bring a document or recording back from Recently deleted. */
export async function restoreDeleted(kind: "document" | "meeting", id: string): Promise<ActionResult> {
  try {
    const user = await requireCan(kind === "document" ? "cases.edit" : "recordings.manage");
    const where = { id, deletedAt: { not: null }, case: caseScope(user) };
    const found = kind === "document" ? await db.document.findFirst({ where }) : await db.meeting.findFirst({ where });
    if (!found) return { ok: false, error: "It's no longer in Recently deleted" };
    if (kind === "document") await db.document.update({ where: { id }, data: { deletedAt: null } });
    else await db.meeting.update({ where: { id }, data: { deletedAt: null } });
    await audit(user.firm.id, user.id, "restore", kind === "document" ? "Document" : "Meeting", id);
    refreshAll();
    return { ok: true, message: "Restored" };
  } catch (e) { return fail(e); }
}

/** Delete for good, now (owners and admins only). Files are removed from storage too. */
export async function purgeDeleted(kind: "document" | "meeting", id: string): Promise<ActionResult> {
  try {
    const user = await requireCan("settings.manage");
    const where = { id, deletedAt: { not: null }, case: caseScope(user) };
    if (kind === "document") {
      const d = await db.document.findFirst({ where });
      if (!d) return { ok: false, error: "Not found" };
      await storage.remove(d.storageKey).catch(() => {});
      await db.document.delete({ where: { id } });
    } else {
      const m = await db.meeting.findFirst({ where });
      if (!m) return { ok: false, error: "Not found" };
      if (m.audioKey) await storage.remove(m.audioKey).catch(() => {});
      await db.meeting.delete({ where: { id } });
    }
    await audit(user.firm.id, user.id, "delete forever", kind === "document" ? "Document" : "Meeting", id);
    refreshAll();
    return { ok: true, message: "Deleted for good" };
  } catch (e) { return fail(e); }
}
