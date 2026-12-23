"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireUser, NOT_ALLOWED, requireCan, caseScope } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { MAX_UPLOAD_BYTES, storage, storageKey } from "@/lib/storage";
import { transcribe } from "@/lib/transcribe";
import { summarizeMeeting } from "@/lib/ai";

export type MeetingDraft = {
  id: string; summary: string; keyFacts: string[]; actionItems: string[]; clientUpdateDraft: string;
  summarySource: string; transcriptSource: string; transcript: { speaker: string; start: number; text: string }[]; consentAt: string;
};
export type MeetingResult = { ok: true; draft: MeetingDraft } | { ok: false; error: string };

/** Stores the recording, transcribes it, drafts a summary and saves a DRAFT meeting. Consent is required. */
export async function processMeeting(form: FormData): Promise<MeetingResult> {
  try {
    const user = await requireCan("recordings.manage");
    const caseId = String(form.get("caseId") ?? "");
    const c = await db.case.findFirst({ where: { id: caseId, ...caseScope(user) } });
    if (!c) return { ok: false, error: "Case not found" };
    if (form.get("consent") !== "true") return { ok: false, error: "Recording consent must be confirmed before a meeting is saved." };

    const mode = ["in-person", "online", "upload"].includes(String(form.get("mode"))) ? String(form.get("mode")) : "in-person";
    const consentNames = String(form.get("consentNames") ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 20);
    const durationSec = Math.max(0, Math.min(6 * 3600, Number(form.get("durationSec")) || 0)) || null;
    const audio = form.get("audio");
    let audioKey: string | null = null;
    let bytes = Buffer.alloc(0);
    let mime = "audio/webm";
    if (audio instanceof File && audio.size > 0) {
      if (audio.size > MAX_UPLOAD_BYTES) return { ok: false, error: "Recording is larger than 50 MB" };
      bytes = Buffer.from(await audio.arrayBuffer());
      mime = audio.type || mime;
      audioKey = storageKey(user.firm.id, "audio", audio.name || "meeting.webm");
      await storage.put(audioKey, bytes, mime);
    }

    const transcript = await transcribe(bytes, mime);
    const summary = await summarizeMeeting({ caseTitle: c.title, practiceArea: c.practiceArea, transcript: transcript.text });
    const consentAt = new Date();
    const meeting = await db.meeting.create({
      data: {
        caseId, title: String(form.get("title") ?? "").trim().slice(0, 150) || "Client meeting", mode, audioKey, durationSec,
        consentGiven: true, consentAt, consentNames, transcript: transcript.segments, transcriptSource: transcript.source,
        summary: summary.summary, keyFacts: summary.keyFacts, actionItems: summary.actionItems, clientUpdateDraft: summary.clientUpdateDraft,
        summarySource: summary.source, state: "DRAFT",
      },
    });
    await audit(user.firm.id, user.id, "create", "Meeting", meeting.id);
    return {
      ok: true,
      draft: {
        id: meeting.id, summary: summary.summary, keyFacts: summary.keyFacts, actionItems: summary.actionItems, clientUpdateDraft: summary.clientUpdateDraft,
        summarySource: summary.source, transcriptSource: transcript.source, consentAt: consentAt.toISOString(),
        transcript: transcript.segments.map((s) => ({ speaker: s.speaker, start: s.start, text: s.text })),
      },
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not process the recording" };
  }
}

const Approve = z.object({
  summary: z.string().trim().max(10_000),
  keyFacts: z.array(z.string().trim().max(500)).max(50),
  actionItems: z.array(z.string().trim().max(500)).max(50),
  clientUpdateDraft: z.string().trim().max(4000),
});

/** Lawyer approves the (edited) summary: action items become tasks and a client update is drafted. */
export async function approveMeeting(meetingId: string, input: z.input<typeof Approve>): Promise<{ ok: boolean; error?: string; tasks?: number }> {
  const user = await requireUser();
  if (!can(user.role, "recordings.manage")) return { ok: false, error: NOT_ALLOWED };
  const m = await db.meeting.findFirst({ where: { id: meetingId, deletedAt: null, case: caseScope(user) } });
  if (!m) return { ok: false, error: "Meeting not found" };
  if (m.state === "APPROVED") return { ok: false, error: "This meeting was already approved" };
  const parsed = Approve.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const items = v.actionItems.filter(Boolean);
  await db.$transaction([
    db.meeting.update({
      where: { id: m.id },
      data: { summary: v.summary, keyFacts: v.keyFacts.filter(Boolean), actionItems: items, clientUpdateDraft: v.clientUpdateDraft, state: "APPROVED", approvedById: user.id },
    }),
    ...items.map((text) => db.task.create({ data: { caseId: m.caseId, text, ownerId: user.id, source: "meeting", dueAt: new Date(Date.now() + 7 * 864e5) } })),
    ...(v.clientUpdateDraft ? [db.clientUpdate.create({ data: { caseId: m.caseId, text: v.clientUpdateDraft, state: "DRAFT", shared: false } })] : []),
  ]);
  await audit(user.firm.id, user.id, "approve", "Meeting", m.id);
  revalidatePath("/", "layout");
  return { ok: true, tasks: items.length };
}

export async function meetingTranscript(meetingId: string) {
  const user = await requireUser();
  if (!can(user.role, "recordings.view")) return null;
  const m = await db.meeting.findFirst({ where: { id: meetingId, case: caseScope(user) }, select: { transcript: true } });
  return Array.isArray(m?.transcript) ? (m.transcript as { speaker: string; start: number; text: string }[]) : [];
}

/** Moves a meeting to Recently deleted (restorable for 30 days). Used by "Discard" and by the Recordings page. */
export async function deleteMeeting(meetingId: string): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser();
  if (!can(user.role, "recordings.manage")) return { ok: false, error: NOT_ALLOWED };
  const m = await db.meeting.findFirst({ where: { id: meetingId, deletedAt: null, case: caseScope(user) } });
  if (!m) return { ok: false, error: "Recording not found" };
  await db.meeting.update({ where: { id: m.id }, data: { deletedAt: new Date() } });
  await audit(user.firm.id, user.id, "delete", "Meeting", m.id);
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Renames a recording. */
export async function renameMeeting(meetingId: string, title: string): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser();
  if (!can(user.role, "recordings.manage")) return { ok: false, error: NOT_ALLOWED };
  const t = title.trim().slice(0, 150);
  if (!t) return { ok: false, error: "Give the recording a name" };
  const m = await db.meeting.findFirst({ where: { id: meetingId, case: caseScope(user) } });
  if (!m) return { ok: false, error: "Recording not found" };
  await db.meeting.update({ where: { id: m.id }, data: { title: t } });
  await audit(user.firm.id, user.id, "update", "Meeting", m.id);
  revalidatePath("/", "layout");
  return { ok: true };
}
