"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireCan } from "@/lib/auth";
import { money } from "@/lib/format";

type Result = { ok: true; message: string } | { ok: false; error: string };
const fail = (e: unknown): Result => ({ ok: false, error: e instanceof Error ? e.message : "Something went wrong" });
const cents = z.coerce.number().positive("Enter an amount above zero").max(10_000_000, "That amount looks too high").transform((n) => Math.round(n * 100));

async function balance(firmId: string, clientId: string) {
  const r = await db.trustEntry.aggregate({ where: { firmId, clientId }, _sum: { amountCents: true } });
  return r._sum.amountCents ?? 0;
}

async function client(firmId: string, clientId: string) {
  const c = await db.client.findFirst({ where: { id: clientId, firmId } });
  if (!c) throw new Error("Client not found");
  return c;
}

/** Money received into the client's trust (IOLTA) account, such as a retainer. */
export async function recordTrustDeposit(clientId: string, form: FormData): Promise<Result> {
  try {
    const user = await requireCan("billing.edit");
    await client(user.firm.id, clientId);
    const p = z.object({ amount: cents, memo: z.string().trim().max(200).optional() }).safeParse(Object.fromEntries(form));
    if (!p.success) return { ok: false, error: p.error.issues[0].message };
    const e = await db.trustEntry.create({ data: { firmId: user.firm.id, clientId, amountCents: p.data.amount, kind: "deposit", memo: p.data.memo || "Deposit", createdById: user.id } });
    await audit(user.firm.id, user.id, "trust deposit", "TrustEntry", e.id);
    revalidatePath("/", "layout");
    return { ok: true, message: `${money(p.data.amount / 100)} recorded in trust` };
  } catch (e) { return fail(e); }
}

/** Pays a sent invoice from the client's trust balance. Never more than the balance, never more than the invoice. */
export async function payInvoiceFromTrust(invoiceId: string): Promise<Result> {
  try {
    const user = await requireCan("billing.edit");
    const inv = await db.invoice.findFirst({ where: { id: invoiceId, firmId: user.firm.id } });
    if (!inv) return { ok: false, error: "Invoice not found" };
    if (inv.status !== "SENT") return { ok: false, error: inv.status === "DRAFT" ? "Send the invoice to the client first" : "This invoice is already settled" };
    const held = await balance(user.firm.id, inv.clientId);
    if (held < inv.amountCents) return { ok: false, error: `Trust holds ${money(held / 100)}, which doesn't cover ${money(inv.amountCents / 100)}` };
    await db.$transaction([
      db.trustEntry.create({ data: { firmId: user.firm.id, clientId: inv.clientId, caseId: inv.caseId, amountCents: -inv.amountCents, kind: "applied", memo: `Applied to ${inv.number}`, invoiceId: inv.id, createdById: user.id } }),
      db.invoice.update({ where: { id: inv.id }, data: { status: "PAID", paidAt: new Date(), provider: "trust", account: "TRUST" } }),
    ]);
    await audit(user.firm.id, user.id, "paid from trust", "Invoice", inv.id);
    revalidatePath("/", "layout");
    return { ok: true, message: `${inv.number} paid from trust` };
  } catch (e) { return fail(e); }
}

/** Unused trust money returned to the client. */
export async function refundTrust(clientId: string, form: FormData): Promise<Result> {
  try {
    const user = await requireCan("billing.edit");
    await client(user.firm.id, clientId);
    const p = z.object({ amount: cents, memo: z.string().trim().max(200).optional() }).safeParse(Object.fromEntries(form));
    if (!p.success) return { ok: false, error: p.error.issues[0].message };
    const held = await balance(user.firm.id, clientId);
    if (p.data.amount > held) return { ok: false, error: `Trust only holds ${money(held / 100)}` };
    const e = await db.trustEntry.create({ data: { firmId: user.firm.id, clientId, amountCents: -p.data.amount, kind: "refund", memo: p.data.memo || "Refund to client", createdById: user.id } });
    await audit(user.firm.id, user.id, "trust refund", "TrustEntry", e.id);
    revalidatePath("/", "layout");
    return { ok: true, message: `${money(p.data.amount / 100)} refunded from trust` };
  } catch (e) { return fail(e); }
}
