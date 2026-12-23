import "server-only";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { db, strings } from "./db";

export const pinCookieName = (linkId: string) => `cd_share_${linkId}`;

export type ShareState =
  | { state: "ok"; linkId: string; caseId: string; firmId: string; sections: string[] }
  | { state: "pin"; linkId: string }
  | { state: "invalid" | "expired" | "revoked" };

/** Validates a share token: exists, not revoked, not expired, and PIN verified (via httpOnly cookie) when required. */
export async function loadShare(token: string): Promise<ShareState> {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return { state: "invalid" };
  await io(); // synchronous SQLite driver + clock check: request-time work
  const link = await db.shareLink.findUnique({ where: { token }, include: { case: { select: { firmId: true, firm: { select: { suspendedAt: true } } } } } });
  if (!link || link.case.firm.suspendedAt) return { state: "invalid" };
  if (link.revokedAt) return { state: "revoked" };
  if (link.expiresAt < new Date()) return { state: "expired" };
  if (link.pinHash && (await cookies()).get(pinCookieName(link.id))?.value !== link.pinHash) return { state: "pin", linkId: link.id };
  return { state: "ok", linkId: link.id, caseId: link.caseId, firmId: link.case.firmId, sections: strings(link.sections) };
}
