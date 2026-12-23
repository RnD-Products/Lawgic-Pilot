import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { db, strings } from "./db";
import { createSignedSession, readSignedSession, usesTempDemoDb } from "./demo-session";
import { can, type Permission } from "./permissions";
export { hashPassword, verifyPassword } from "./password";

// Email + password auth with server-side sessions.
// Sessions: a random 32-byte token in an httpOnly cookie; only its SHA-256 is stored,
// so a database leak does not expose live sessions.

export const SESSION_COOKIE = "cd_session";
const SESSION_DAYS = 30;

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** remember=false keeps the session for 12 hours and drops the cookie when the browser closes. */
export async function createSession(userId: string, remember = true) {
  const expiresAt = new Date(Date.now() + (remember ? SESSION_DAYS * 864e5 : 12 * 36e5));
  let token: string;
  if (usesTempDemoDb()) {
    token = createSignedSession(userId, expiresAt); // see ./demo-session.ts
  } else {
    token = randomBytes(32).toString("base64url");
    await db.session.create({ data: { tokenHash: sha256(token), userId, expiresAt } });
  }
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", ...(remember ? { expires: expiresAt } : {}),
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
  /** Can open the platform console (/admin): every firm on this installation. */
  platformAdmin: boolean;
  firm: {
    id: string; name: string; onboarded: boolean; practiceAreas: string[]; region: string | null; country: string; size: string | null;
    plan: string; restrictCaseAccess: boolean; previewFeatures: boolean; hourlyRate: number;
  };
};

/**
 * Platform admins run the Lawgic Pilot service itself (not a law firm). Set PLATFORM_ADMIN_EMAILS
 * (comma-separated) in production. Outside production the demo owner is a platform admin so the console can be reviewed.
 */
export function platformAdminEmail(email: string) {
  const list = (process.env.PLATFORM_ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (list.length) return list.includes(email.toLowerCase());
  return process.env.NODE_ENV !== "production" && email.toLowerCase() === "demo@lawgicpilot.test";
}

/** Needs both: the email on the list AND the account flagged by scripts/create-admin.mjs (so nobody can sign up or be invited as admin). */
export function isPlatformAdmin(user: { email: string; platformAdmin: boolean }) {
  return user.platformAdmin && platformAdminEmail(user.email);
}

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
  // Deactivated people and suspended firms are signed out everywhere at once.
  if (!user || !user.active || user.firm.suspendedAt) return null;
  return {
    id: user.id, name: user.name, email: user.email, role: user.role, title: user.title,
    platformAdmin: isPlatformAdmin(user),
    firm: {
      id: user.firm.id, name: user.firm.name, onboarded: user.firm.onboarded, practiceAreas: strings(user.firm.practiceAreas),
      region: user.firm.region, country: user.firm.country, size: user.firm.size,
      plan: user.firm.plan, restrictCaseAccess: user.firm.restrictCaseAccess, previewFeatures: user.firm.previewFeatures, hourlyRate: user.firm.hourlyRateCents / 100,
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

/** Like requireUser, but also needs a permission. People without it see the "no access" page. */
export async function requirePermission(perm: Permission, opts: { allowUnonboarded?: boolean } = {}) {
  const user = await requireUser(opts);
  if (!can(user.role, perm)) redirect("/no-access");
  return user;
}

export const NOT_ALLOWED = "Your role doesn't allow this. Ask an owner or admin.";

/** For server actions inside try/catch: throws a friendly error the action returns to the screen. */
export async function requireCan(perm: Permission) {
  const user = await requireUser();
  if (!can(user.role, perm)) throw new Error(NOT_ALLOWED);
  return user;
}

/** Pages that still run on sample data or need an outside service: only for firms that turned on Preview features. */
export function requirePreview(user: CurrentUser) {
  if (!user.firm.previewFeatures) redirect("/dashboard");
}

/** For server actions: returns an error result instead of redirecting. */
export async function permissionError(perm: Permission): Promise<{ ok: false; error: string } | null> {
  const user = await requireUser();
  return can(user.role, perm) ? null : { ok: false, error: "Your role doesn't allow this. Ask an owner or admin." };
}

/**
 * Which cases this person may see. Owners and admins see every case in the firm. When the firm restricts
 * case access, everyone else sees only cases they lead or are assigned to. Use it wherever cases are read.
 */
export function caseScope(user: CurrentUser) {
  if (!user.firm.restrictCaseAccess || can(user.role, "cases.viewAll")) return { firmId: user.firm.id };
  return { firmId: user.firm.id, OR: [{ leadId: user.id }, { members: { some: { userId: user.id } } }] };
}

export async function audit(firmId: string, actor: string, action: string, entity: string, entityId: string) {
  await db.auditLog.create({ data: { firmId, actor, action, entity, entityId } });
}
