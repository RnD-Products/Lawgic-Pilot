"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, caseScope, createSession, hashPassword, requireUser, sha256 } from "@/lib/auth";
import { assignableRoles, can, ROLE_KEYS, roleLabel, type RoleKey } from "@/lib/permissions";

// Team management: invites, roles, deactivation and case assignment.
// Invites and password resets share one mechanism: a random token whose SHA-256 is stored on the user
// (inviteTokenHash, invitedAt). The link is valid for 7 days and works once.

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const INVITE_DAYS = 7;
const DENIED = "Your role doesn't allow this. Ask an owner or admin.";

async function origin() {
  const h = await headers();
  return process.env.APP_URL || `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
}

async function newLink(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await db.user.update({ where: { id: userId }, data: { inviteTokenHash: sha256(token), invitedAt: new Date() } });
  return `${await origin()}/invite/${token}`;
}

async function manager() {
  const me = await requireUser();
  if (!can(me.role, "team.manage")) throw new Error(DENIED);
  return me;
}

async function member(firmId: string, userId: string) {
  const u = await db.user.findFirst({ where: { id: userId, firmId } });
  if (!u) throw new Error("That person isn't on your team.");
  return u;
}

async function activeOwners(firmId: string) {
  return db.user.count({ where: { firmId, role: "OWNER", active: true, passwordHash: { not: null } } });
}

const fail = (e: unknown) => ({ ok: false as const, error: e instanceof Error ? e.message : "Something went wrong" });
const refresh = () => revalidatePath("/settings/team");

const Invite = z.object({
  name: z.string().trim().min(1, "Enter their name").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  role: z.enum(ROLE_KEYS),
  title: z.string().trim().max(80).optional(),
});

export async function inviteMember(input: { name: string; email: string; role: string; title?: string }): Promise<Result<{ link: string }>> {
  try {
    const me = await manager();
    const p = Invite.safeParse(input);
    if (!p.success) return { ok: false, error: p.error.issues[0].message };
    if (!assignableRoles(me.role).includes(p.data.role)) return { ok: false, error: "Only an owner can add another owner." };
    if (await db.user.findUnique({ where: { email: p.data.email } })) return { ok: false, error: "Someone with this email already has a Lawgic Pilot account." };
    const u = await db.user.create({ data: { firmId: me.firm.id, name: p.data.name, email: p.data.email, role: p.data.role, title: p.data.title || null } });
    const link = await newLink(u.id);
    await audit(me.firm.id, me.name, `invite as ${roleLabel(p.data.role)}`, "User", u.id);
    refresh();
    return { ok: true, link };
  } catch (e) { return fail(e); }
}

/** A fresh invite link (not accepted yet) or a password-reset link (active member). */
export async function memberLink(userId: string): Promise<Result<{ link: string }>> {
  try {
    const me = await manager();
    const u = await member(me.firm.id, userId);
    if (!u.active) return { ok: false, error: "Turn this account back on first." };
    if (u.role === "OWNER" && u.id !== me.id && !can(me.role, "owners.manage")) return { ok: false, error: "Only an owner can reset another owner's password." };
    const link = await newLink(u.id);
    await audit(me.firm.id, me.name, u.passwordHash ? "create password reset link" : "resend invite", "User", u.id);
    refresh();
    return { ok: true, link };
  } catch (e) { return fail(e); }
}

export async function cancelInvite(userId: string): Promise<Result> {
  try {
    const me = await manager();
    const u = await member(me.firm.id, userId);
    if (u.passwordHash) return { ok: false, error: "They've already joined. Turn their account off instead." };
    await db.$transaction([
      db.caseMember.deleteMany({ where: { userId } }),
      db.case.updateMany({ where: { leadId: userId }, data: { leadId: null } }),
      db.task.updateMany({ where: { ownerId: userId }, data: { ownerId: null } }),
      db.session.deleteMany({ where: { userId } }),
      db.user.delete({ where: { id: userId } }),
    ]);
    await audit(me.firm.id, me.name, "cancel invite", "User", userId);
    refresh();
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function changeRole(userId: string, role: string): Promise<Result> {
  try {
    const me = await manager();
    if (userId === me.id) return { ok: false, error: "You can't change your own role. Ask another owner." };
    if (!ROLE_KEYS.includes(role as RoleKey)) return { ok: false, error: "Unknown role." };
    const u = await member(me.firm.id, userId);
    const allowed = assignableRoles(me.role);
    if (!allowed.includes(role as RoleKey) || (u.role === "OWNER" && !can(me.role, "owners.manage"))) return { ok: false, error: "Only an owner can make or change an owner." };
    if (u.role === "OWNER" && role !== "OWNER" && (await activeOwners(me.firm.id)) <= 1) return { ok: false, error: "The firm needs at least one owner." };
    await db.user.update({ where: { id: userId }, data: { role: role as RoleKey } });
    await audit(me.firm.id, me.name, `change role to ${roleLabel(role)}`, "User", userId);
    refresh();
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function setMemberActive(userId: string, active: boolean): Promise<Result> {
  try {
    const me = await manager();
    if (userId === me.id) return { ok: false, error: "You can't turn off your own account." };
    const u = await member(me.firm.id, userId);
    if (u.role === "OWNER" && !can(me.role, "owners.manage")) return { ok: false, error: "Only an owner can turn off another owner." };
    if (!active && u.role === "OWNER" && (await activeOwners(me.firm.id)) <= 1) return { ok: false, error: "The firm needs at least one active owner." };
    await db.$transaction([
      db.user.update({ where: { id: userId }, data: { active, ...(active ? {} : { inviteTokenHash: null }) } }),
      ...(active ? [] : [db.session.deleteMany({ where: { userId } })]),
    ]);
    await audit(me.firm.id, me.name, active ? "turn account on" : "turn account off", "User", userId);
    refresh();
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function updateMember(userId: string, input: { name: string; title?: string }): Promise<Result> {
  try {
    const me = await requireUser();
    if (userId !== me.id && !can(me.role, "team.manage")) return { ok: false, error: DENIED };
    await member(me.firm.id, userId);
    const name = input.name.trim().slice(0, 120);
    if (!name) return { ok: false, error: "Enter a name." };
    await db.user.update({ where: { id: userId }, data: { name, title: input.title?.trim().slice(0, 80) || null } });
    refresh();
    return { ok: true };
  } catch (e) { return fail(e); }
}

export async function setRestrictCaseAccess(on: boolean): Promise<Result> {
  try {
    const me = await requireUser();
    if (!can(me.role, "settings.manage")) return { ok: false, error: DENIED };
    await db.firm.update({ where: { id: me.firm.id }, data: { restrictCaseAccess: on } });
    await audit(me.firm.id, me.name, on ? "restrict case access to assigned people" : "let everyone see every case", "Firm", me.firm.id);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) { return fail(e); }
}

/** Lead lawyer and team for one case. */
export async function setCaseTeam(caseId: string, leadId: string | null, memberIds: string[]): Promise<Result> {
  try {
    const me = await requireUser();
    if (!can(me.role, "cases.edit")) return { ok: false, error: DENIED };
    const c = await db.case.findFirst({ where: { id: caseId, ...caseScope(me) }, select: { id: true } });
    if (!c) return { ok: false, error: "Case not found." };
    const ids = [...new Set([...(leadId ? [leadId] : []), ...memberIds])];
    const valid = await db.user.findMany({ where: { firmId: me.firm.id, id: { in: ids }, active: true }, select: { id: true } });
    if (valid.length !== ids.length) return { ok: false, error: "Someone you picked isn't an active team member." };
    const members = memberIds.filter((id) => id !== leadId);
    await db.$transaction([
      db.case.update({ where: { id: caseId }, data: { leadId } }),
      db.caseMember.deleteMany({ where: { caseId } }),
      ...members.map((userId) => db.caseMember.create({ data: { caseId, userId } })),
    ]);
    await audit(me.firm.id, me.name, "update case team", "Case", caseId);
    revalidatePath(`/cases/${caseId}`);
    return { ok: true };
  } catch (e) { return fail(e); }
}

/* ---------- Accepting an invite or a reset link (signed out) ---------- */

export async function inviteFor(token: string) {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  const u = await db.user.findUnique({ where: { inviteTokenHash: sha256(token) }, include: { firm: { select: { name: true, suspendedAt: true } } } });
  if (!u || !u.active || u.firm.suspendedAt || !u.invitedAt || u.invitedAt.getTime() < Date.now() - INVITE_DAYS * 864e5) return null;
  return { name: u.name, email: u.email, firm: u.firm.name, role: roleLabel(u.role), joining: !u.passwordHash };
}

export async function acceptInvite(token: string, input: { name: string; password: string }): Promise<{ ok: false; error: string } | { ok: true }> {
  const info = await inviteFor(token);
  if (!info) return { ok: false, error: "This link has expired or was already used. Ask your firm for a new one." };
  if (input.password.length < 10) return { ok: false, error: "Use 10 or more characters." };
  const name = input.name.trim().slice(0, 120) || info.name;
  const u = await db.user.update({
    where: { inviteTokenHash: sha256(token) },
    data: { name, passwordHash: await hashPassword(input.password), inviteTokenHash: null, failedLogins: 0, lockedUntil: null, lastActiveAt: new Date() },
  });
  await db.session.deleteMany({ where: { userId: u.id } }); // a reset signs out every other device
  await audit(u.firmId, name, info.joining ? "join firm" : "reset password", "User", u.id);
  await createSession(u.id);
  return { ok: true };
}
