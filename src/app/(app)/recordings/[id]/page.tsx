import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requirePermission, caseScope } from "@/lib/auth";
import { db, strings } from "@/lib/db";
import { fmtDuration, isoDay } from "@/lib/format";
import { RecordingSkeleton } from "@/components/skeletons";
import RecordingView from "./RecordingView";
import PageName from "@/components/PageName";

async function Recording({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, user] = await Promise.all([params, requirePermission("recordings.view")]);
  const m = await db.meeting.findFirst({ where: { id, deletedAt: null, case: caseScope(user) }, include: { case: { select: { id: true, title: true, client: { select: { name: true } } } } } });
  if (!m) notFound();
  const transcript = Array.isArray(m.transcript) ? (m.transcript as { speaker?: string; start?: number; text?: string }[]).map((s) => ({ speaker: s.speaker ?? "Speaker", start: Number(s.start) || 0, text: s.text ?? "" })) : [];
  return (
    <><PageName name={m.title} /><RecordingView r={{
      id: m.id, title: m.title, date: isoDay(m.createdAt), duration: fmtDuration(m.durationSec), mode: m.mode, hasAudio: Boolean(m.audioKey),
      caseId: m.case.id, caseTitle: m.case.title, client: m.case.client.name, state: m.state,
      consentAt: m.consentAt?.toISOString(), consentNames: strings(m.consentNames),
      summary: m.summary ?? "", keyFacts: strings(m.keyFacts), actionItems: strings(m.actionItems), clientUpdateDraft: m.clientUpdateDraft ?? "",
      summarySource: m.summarySource ?? "", transcriptSource: m.transcriptSource ?? "", transcript,
    }} /></>
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<RecordingSkeleton />}><Recording params={params} /></Suspense>;
}
