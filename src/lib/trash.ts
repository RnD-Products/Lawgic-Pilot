import "server-only";
import { db } from "./db";
import { storage } from "./storage";

export const KEEP_DAYS = 30;

/** Items past the 30-day window are removed for good. Called when Recently deleted is opened. */
export async function purgeExpired(firmId: string) {
  const cutoff = new Date(Date.now() - KEEP_DAYS * 864e5);
  const [docs, meetings] = await Promise.all([
    db.document.findMany({ where: { deletedAt: { lt: cutoff }, case: { firmId } }, select: { id: true, storageKey: true } }),
    db.meeting.findMany({ where: { deletedAt: { lt: cutoff }, case: { firmId } }, select: { id: true, audioKey: true } }),
  ]);
  for (const d of docs) await storage.remove(d.storageKey).catch(() => {});
  for (const m of meetings) if (m.audioKey) await storage.remove(m.audioKey).catch(() => {});
  if (docs.length) await db.document.deleteMany({ where: { id: { in: docs.map((d) => d.id) } } });
  if (meetings.length) await db.meeting.deleteMany({ where: { id: { in: meetings.map((m) => m.id) } } });
}
