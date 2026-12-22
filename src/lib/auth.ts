import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { db, strings } from "./db";
import { createSignedSession, readSignedSession, usesTempDemoDb } from "./demo-session";
export { hashPassword, verifyPassword } from "./password";

// Email + password auth with server-side sessions.
// Sessions: a random 32-byte token in an httpOnly cookie; only its SHA-256 is stored,
// so a database leak does not expose live sessions.

export const SESSION_COOKIE = "cd_session";
const SESSION_DAYS = 30;

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export async function createSession(userId: string) {
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5);
  let token: string;
  if (usesTempDemoDb()) {
    token = createSignedSession(userId, expiresAt); // see ./demo-session.ts
  } else {
    token = randomBytes(32).toString("base64url");
    await db.session.create({ data: { tokenHash: sha256(token), userId, expiresAt } });
  }
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token && !usesTempDemoDb()) await db.session.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete(SESSION_COOKIE);
}

export type CurrentUser = {
  id: string; name: string; email: string; role: string; title: string | null;
  firm: { id: string; name: string; onboarded: boolean; practiceAreas: string[]; region: string | null; country: string; size: string | null };
};

/** The signed-in user, or null. Deduplicated per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  await io(); // the SQLite driver is synchronous: tell Next.js the reads below (and the clock check) happen at request time
  let user;
  if (usesTempDemoDb()) {
    const userId = readSignedSession(token);
    user = userId ? await db.user.findUnique({ where: { id: userId }, include: { firm: true } }) : null;
  } else {
    const session = await db.session.findUnique({ where: { tokenHash: sha256(token) }, include: { user: { include: { firm: true } } } });
    user = session && session.expiresAt >= new Date() ? session.user : null;
  }
  if (!user) return null;
  return {
    id: user.id, name: user.name, email: user.email, role: user.role, title: user.title,
    firm: {
      id: user.firm.id, name: user.firm.name, onboarded: user.firm.onboarded, practiceAreas: strings(user.firm.practiceAreas),
      region: user.firm.region, country: user.firm.country, size: user.firm.size,
    },
  };
});

/** Use in every page, action and route that touches firm data. Redirects when signed out or not onboarded. */
export async function requireUser(opts: { allowUnonboarded?: boolean } = {}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.firm.onboarded && !opts.allowUnonboarded) redirect("/onboarding");
  return user;
}

export async function audit(firmId: string, actor: string, action: string, entity: string, entityId: string) {
  await db.auditLog.create({ data: { firmId, actor, action, entity, entityId } });
}
