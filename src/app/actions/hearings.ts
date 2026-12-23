"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireUser, NOT_ALLOWED, caseScope } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { extractHearing, type HearingResult } from "@/lib/ai";
import { MAX_UPLOAD_BYTES, storage, storageKey } from "@/lib/storage";
import { fmtDate } from "@/lib/format";

export type HearingPreview = { ok: true; result: HearingResult } | { ok: false; error: string };

export async function previewHearing(text: string, hearingDate: string): Promise<HearingPreview> {
  await requireUser();
  const t = text.trim().slice(0, 100_000);
  if (!t) return { ok: false, error: "Paste the order, transcript or your notes first" };
  try {
    return { ok: true, result: await extractHearing(t, hearingDate) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not read the hearing text" };
  }
}

const Save = z.object({
  caseId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  title: z.string().trim().max(200),
  text: z.string().max(100_000),
  outcome: z.string().trim().max(200),
  summary: z.string().trim().max(5000),
  nextDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  courtAsks: z.array(z.string().trim().max(1000)).max(30),
  source: z.enum(["claude", "rules"]),
});

/** Saves the checked hearing result: Hearing row, next court date on the calendar, court instructions as tasks, draft client update. */
export async function saveHearing(input: z.input<typeof Save>, form?: FormData): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser();
  if (!can(user.role, "cases.edit")) return { ok: false, error: NOT_ALLOWED };
  const parsed = Save.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const c = await db.case.findFirst({ where: { id: v.caseId, ...caseScope(user) } });
  if (!c) return { ok: false, error: "Case not found" };

  let sourceKey: string | null = null;
  const file = form?.get("file");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: "File is larger than 50 MB" };
    sourceKey = storageKey(user.firm.id, "hearings", file.name);
    await storage.put(sourceKey, Buffer.from(await file.arrayBuffer()), file.type);
  }
  const day = (s: string) => new Date(s + "T12:00:00Z");
  const asks = v.courtAsks.filter(Boolean);
  const hearing = await db.$transaction(async (tx) => {
    const h = await tx.hearing.create({
      data: {
        caseId: c.id, date: day(v.date), title: v.title || "Hearing", sourceText: v.text || null, sourceKey, outcome: v.outcome,
        summary: v.summary || null, courtAsks: asks, nextDate: v.nextDate ? day(v.nextDate) : null, source: v.source, state: "APPROVED",
      },
    });
    if (v.nextDate) await tx.calendarEvent.create({ data: { caseId: c.id, title: `Next hearing (${v.title || "continued"})`, startAt: day(v.nextDate), kind: "hearing" } });
    for (const a of asks) await tx.task.create({ data: { caseId: c.id, text: a.slice(0, 300), ownerId: user.id, source: "hearing", dueAt: v.nextDate ? day(v.nextDate) : null } });
    await tx.clientUpdate.create({
      data: {
        caseId: c.id, state: "DRAFT", shared: false,
        text: `Update from your hearing on ${fmtDate(v.date)}: ${v.outcome}.` + (v.nextDate ? ` The next court date is ${fmtDate(v.nextDate)}.` : "") + " We'll keep you posted on next steps.",
      },
    });
    return h;
  });
  await audit(user.firm.id, user.id, "create", "Hearing", hearing.id);
  revalidatePath("/", "layout");
  return { ok: true };
}

type Result = { ok: true } | { ok: false; error: string };
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const at = (s: string) => new Date(s + "T12:00:00Z");
async function editor() {
  const user = await requireUser();
  if (!can(user.role, "cases.edit")) throw new Error(NOT_ALLOWED);
  return user;
}
const failed = (e: unknown): Result => ({ ok: false, error: e instanceof Error ? e.message : "Something went wrong" });

const EditHearing = z.object({
  title: z.string().trim().min(1, "Enter a title").max(200),
  date: z.string().refine(isDay, "Enter the hearing date"),
  outcome: z.string().trim().max(200).optional(),
  summary: z.string().trim().max(5000).optional(),
});

/** Correct a logged hearing (title, date, outcome, notes). The next court date is edited under Court dates. */
export async function updateHearing(id: string, form: FormData): Promise<Result> {
  try {
    const user = await editor();
    const h = await db.hearing.findFirst({ where: { id, case: caseScope(user) } });
    if (!h) return { ok: false, error: "Hearing not found" };
    const p = EditHearing.safeParse(Object.fromEntries(form));
    if (!p.success) return { ok: false, error: p.error.issues[0].message };
    await db.hearing.update({ where: { id }, data: { title: p.data.title, date: at(p.data.date), outcome: p.data.outcome || null, summary: p.data.summary || null } });
    await audit(user.firm.id, user.id, "update", "Hearing", id);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) { return failed(e); }
}

export async function deleteHearing(id: string): Promise<Result> {
  try {
    const user = await editor();
    const h = await db.hearing.findFirst({ where: { id, case: caseScope(user) } });
    if (!h) return { ok: false, error: "Hearing not found" };
    await db.hearing.delete({ where: { id } });
    await audit(user.firm.id, user.id, "delete", "Hearing", id);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) { return failed(e); }
}

const Event = z.object({
  title: z.string().trim().min(1, "Enter a title").max(200),
  date: z.string().refine(isDay, "Enter a date"),
  kind: z.enum(["hearing", "deadline", "meeting"]).default("hearing"),
});

/** Court dates, deadlines and meetings on a case's calendar. */
export async function addEvent(caseId: string, form: FormData): Promise<Result> {
  try {
    const user = await editor();
    const c = await db.case.findFirst({ where: { id: caseId, ...caseScope(user) } });
    if (!c) return { ok: false, error: "Case not found" };
    const p = Event.safeParse(Object.fromEntries(form));
    if (!p.success) return { ok: false, error: p.error.issues[0].message };
    const e = await db.calendarEvent.create({ data: { caseId, title: p.data.title, startAt: at(p.data.date), kind: p.data.kind } });
    await audit(user.firm.id, user.id, "create", "CalendarEvent", e.id);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) { return failed(e); }
}

export async function updateEvent(id: string, form: FormData): Promise<Result> {
  try {
    const user = await editor();
    const ev = await db.calendarEvent.findFirst({ where: { id, case: caseScope(user) } });
    if (!ev) return { ok: false, error: "Date not found" };
    const p = Event.safeParse(Object.fromEntries(form));
    if (!p.success) return { ok: false, error: p.error.issues[0].message };
    await db.calendarEvent.update({ where: { id }, data: { title: p.data.title, startAt: at(p.data.date), kind: p.data.kind } });
    await audit(user.firm.id, user.id, "update", "CalendarEvent", id);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) { return failed(e); }
}

export async function deleteEvent(id: string): Promise<Result> {
  try {
    const user = await editor();
    const ev = await db.calendarEvent.findFirst({ where: { id, case: caseScope(user) } });
    if (!ev) return { ok: false, error: "Date not found" };
    await db.calendarEvent.delete({ where: { id } });
    await audit(user.firm.id, user.id, "delete", "CalendarEvent", id);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) { return failed(e); }
}
