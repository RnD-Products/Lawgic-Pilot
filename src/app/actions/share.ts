"use server";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { randomBytes, randomInt } from "node:crypto";
import { db } from "@/lib/db";
import { audit, requireUser, sha256, NOT_ALLOWED } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { SHARE_SECTIONS } from "@/lib/share";
import { paymentsEnabled, createCheckout } from "@/lib/payments";
import { loadShare, pinCookieName } from "@/lib/share-server";

const KEYS = new Set<string>(SHARE_SECTIONS.map((s) => s.key));

export type CreateShareResult = { ok: true; token: string; pin?: string } | { ok: false; error: string };

/** Creates a share link: 32 random bytes, chosen sections, expiry and optional 6-digit PIN (shown once to the lawyer). */
export async function createShareLink(caseId: string, input: { sections: string[]; expiresDays: number; pin: boolean }): Promise<CreateShareResult> {
  const user = await requireUser();
  if (!can(user.role, "share.manage")) return { ok: false, error: NOT_ALLOWED };
  const c = await db.case.findFirst({ where: { id: caseId, firmId: user.firm.id } });
  if (!c) return { ok: false, error: "Case not found" };
  const sections = input.sections.filter((s) => KEYS.has(s));
  if (!sections.length) return { ok: false, error: "Turn on at least one section" };
  const days = [7, 30, 90, 365].includes(input.expiresDays) ? input.expiresDays : 30;
  const token = randomBytes(32).toString("base64url");
  const pin = input.pin ? String(randomInt(0, 1_000_000)).padStart(6, "0") : undefined;
  const link = await db.shareLink.create({
    data: { caseId, token, sections, pinHash: pin ? sha256(`${token}:${pin}`) : null, expiresAt: new Date(Date.now() + days * 864e5) },
  });
  await audit(user.firm.id, user.id, "share", "ShareLink", link.id);
  revalidatePath("/", "layout");
  return { ok: true, token, pin };
}

export async function revokeShareLink(linkId: string): Promise<{ ok: boolean }> {
  const user = await requireUser();
  if (!can(user.role, "share.manage")) return { ok: false };
  const link = await db.shareLink.findFirst({ where: { id: linkId, case: { firmId: user.firm.id } } });
  if (!link) return { ok: false };
  await db.shareLink.update({ where: { id: linkId }, data: { revokedAt: new Date() } });
  await audit(user.firm.id, user.id, "revoke", "ShareLink", linkId);
  revalidatePath("/", "layout");
  return { ok: true };
}

// ---- Client side (no login): everything below is authorized by the share token (+ PIN cookie) ----

const attempts = new Map<string, { n: number; until: number }>();

export async function verifySharePin(token: string, _: { error?: string } | undefined, form: FormData): Promise<{ error?: string }> {
  const link = await db.shareLink.findUnique({ where: { token } });
  if (!link || link.revokedAt || link.expiresAt < new Date() || !link.pinHash) return { error: "This link is no longer valid." };
  const a = attempts.get(link.id);
  if (a && a.n >= 5 && a.until > Date.now()) return { error: "Too many attempts. Try again in 15 minutes." };
  const pin = String(form.get("pin") ?? "").replace(/\D/g, "");
  if (sha256(`${token}:${pin}`) !== link.pinHash) {
    const n = (a && a.until > Date.now() ? a.n : 0) + 1;
    attempts.set(link.id, { n, until: Date.now() + 15 * 60_000 });
    return { error: "That PIN is not correct." };
  }
  attempts.delete(link.id);
  (await cookies()).set(pinCookieName(link.id), link.pinHash, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" /* also needed by /api/share/<token>/documents; the cookie name is per link */, maxAge: 12 * 3600,
  });
  revalidatePath(`/share/${token}`);
  return {};
}

export type PayResult = { ok: true; url?: string; demo?: boolean } | { ok: false; error: string };

/** Client pays an invoice from the share page. Stripe Checkout when configured, otherwise a labeled demo payment. */
export async function payInvoice(token: string, invoiceId: string): Promise<PayResult> {
  const share = await loadShare(token);
  if (share.state !== "ok" || !share.sections.includes("invoices")) return { ok: false, error: "This link is no longer valid." };
  const inv = await db.invoice.findFirst({ where: { id: invoiceId, caseId: share.caseId }, include: { client: true } });
  if (!inv || inv.status === "PAID" || inv.status === "VOID") return { ok: false, error: "This invoice can't be paid." };

  if (!paymentsEnabled()) {
    await db.invoice.update({ where: { id: inv.id }, data: { status: "PAID", paidAt: new Date(), provider: "demo" } });
    await audit(inv.firmId, `share:${share.linkId}`, "pay", "Invoice", inv.id);
    revalidatePath("/", "layout");
    return { ok: true, demo: true };
  }
  try {
    const h = await headers();
    const origin = process.env.APP_URL || `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
    const back = `${origin}/share/${token}`;
    const session = await createCheckout({
      invoiceId: inv.id, number: inv.number, amountCents: inv.amountCents, description: inv.description ?? "Legal services",
      account: inv.account, customerEmail: inv.client.email, successUrl: `${back}?paid=1`, cancelUrl: back,
    });
    await db.invoice.update({ where: { id: inv.id }, data: { provider: "stripe", providerRef: session.id } });
    return { ok: true, url: session.url ?? undefined };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Payment could not be started" };
  }
}
