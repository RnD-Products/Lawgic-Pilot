"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { audit, requireUser, NOT_ALLOWED, caseScope } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { loadShare } from "@/lib/share-server";
import { MAX_UPLOAD_BYTES, storage, storageKey } from "@/lib/storage";
import { extensionOf, isAllowedUpload } from "@/lib/uploads";

export type MessageView = { id: string; author: "client" | "firm"; kind: "message" | "request" | "upload"; text: string; documentId?: string; done: boolean; read: boolean; at: string };
type Result = { ok: true } | { ok: false; error: string };

const view = (m: { id: string; author: string; kind: string; text: string; documentId: string | null; done: boolean; readAt: Date | null; createdAt: Date }): MessageView => ({
  id: m.id, author: m.author === "client" ? "client" : "firm", kind: (["request", "upload"].includes(m.kind) ? m.kind : "message") as MessageView["kind"],
  text: m.text, documentId: m.documentId ?? undefined, done: m.done, read: Boolean(m.readAt), at: m.createdAt.toISOString(),
});
const clean = (s: string) => s.trim().slice(0, 2000);

// ---------- Firm side (signed in) ----------

export async function firmMessages(caseId: string): Promise<MessageView[]> {
  const user = await requireUser();
  if (!can(user.role, "share.manage")) return [];
  const rows = await db.clientMessage.findMany({ where: { caseId, case: caseScope(user) }, orderBy: { createdAt: "asc" } });
  // Opening the thread marks the client's messages as read.
  await db.clientMessage.updateMany({ where: { caseId, case: caseScope(user), author: "client", readAt: null }, data: { readAt: new Date() } });
  return rows.map(view);
}

export async function firmSend(caseId: string, text: string, kind: "message" | "request" = "message"): Promise<Result> {
  const user = await requireUser();
  if (!can(user.role, "share.manage")) return { ok: false, error: NOT_ALLOWED };
  const t = clean(text);
  if (!t) return { ok: false, error: kind === "request" ? "Say which document you need" : "Write a message first" };
  const c = await db.case.findFirst({ where: { id: caseId, ...caseScope(user) }, select: { id: true } });
  if (!c) return { ok: false, error: "Case not found" };
  const m = await db.clientMessage.create({ data: { caseId, author: "firm", kind, text: t } });
  await audit(user.firm.id, user.id, "create", "ClientMessage", m.id);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function firmCancelRequest(id: string): Promise<Result> {
  const user = await requireUser();
  if (!can(user.role, "share.manage")) return { ok: false, error: NOT_ALLOWED };
  const m = await db.clientMessage.findFirst({ where: { id, kind: "request", case: caseScope(user) } });
  if (!m) return { ok: false, error: "Request not found" };
  await db.clientMessage.delete({ where: { id } });
  revalidatePath("/", "layout");
  return { ok: true };
}

// ---------- Client side (share link) ----------

export async function clientMessages(token: string): Promise<MessageView[]> {
  const share = await loadShare(token);
  if (share.state !== "ok") return [];
  const rows = await db.clientMessage.findMany({ where: { caseId: share.caseId }, orderBy: { createdAt: "asc" } });
  await db.clientMessage.updateMany({ where: { caseId: share.caseId, author: "firm", readAt: null }, data: { readAt: new Date() } });
  return rows.map(view);
}

export async function clientSend(token: string, text: string): Promise<Result> {
  const share = await loadShare(token);
  if (share.state !== "ok") return { ok: false, error: "This link is no longer valid." };
  const t = clean(text);
  if (!t) return { ok: false, error: "Write a message first" };
  const m = await db.clientMessage.create({ data: { caseId: share.caseId, author: "client", kind: "message", text: t } });
  await audit(share.firmId, `share:${share.linkId}`, "create", "ClientMessage", m.id);
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Client uploads a file, optionally answering a request. The file is filed to the case as a private document for the lawyer to review. */
export async function clientUpload(token: string, form: FormData): Promise<Result> {
  const share = await loadShare(token);
  if (share.state !== "ok") return { ok: false, error: "This link is no longer valid." };
  const f = form.get("file");
  if (!(f instanceof File) || !f.size) return { ok: false, error: "Choose a file" };
  if (!isAllowedUpload(f.name)) return { ok: false, error: "This file type isn't supported. Use PDF, Word, images or text." };
  if (f.size > MAX_UPLOAD_BYTES) return { ok: false, error: "The file is larger than 50 MB" };
  const requestId = String(form.get("requestId") ?? "");
  const key = storageKey(share.firmId, "documents", f.name);
  await storage.put(key, Buffer.from(await f.arrayBuffer()), f.type);
  const ext = extensionOf(f.name);
  const doc = await db.document.create({ data: {
    caseId: share.caseId, name: f.name, storageKey: key, mimeType: f.type || "application/octet-stream", sizeBytes: f.size,
    docType: ext === "pdf" ? "PDF" : ["doc", "docx"].includes(ext) ? "Word" : f.type.startsWith("image/") ? "Image" : "Document", tags: ["From client"],
  } });
  await db.clientMessage.create({ data: { caseId: share.caseId, author: "client", kind: "upload", text: f.name, documentId: doc.id } });
  if (requestId) await db.clientMessage.updateMany({ where: { id: requestId, caseId: share.caseId, kind: "request" }, data: { done: true } });
  await audit(share.firmId, `share:${share.linkId}`, "create", "Document", doc.id);
  revalidatePath("/", "layout");
  return { ok: true };
}
