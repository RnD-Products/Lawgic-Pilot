"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { audit, requireUser } from "@/lib/auth";

// Platform console actions: only for people who run the Lawgic Pilot service (PLATFORM_ADMIN_EMAILS).
const PLANS = ["Trial", "Solo", "Firm", "Enterprise"] as const;
type Result = { ok: true } | { ok: false; error: string };

async function platformAdmin() {
  const me = await requireUser();
  if (!me.platformAdmin) throw new Error("Only Lawgic Pilot staff can do this.");
  return me;
}

export async function setFirmPlan(firmId: string, plan: string): Promise<Result> {
  try {
    const me = await platformAdmin();
    if (!PLANS.includes(plan as (typeof PLANS)[number])) return { ok: false, error: "Unknown plan." };
    await db.firm.update({ where: { id: firmId }, data: { plan } });
    await audit(firmId, `Lawgic Pilot support (${me.email})`, `change plan to ${plan}`, "Firm", firmId);
    revalidatePath("/admin");
    return { ok: true };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Something went wrong" }; }
}

export async function setFirmSuspended(firmId: string, suspended: boolean): Promise<Result> {
  try {
    const me = await platformAdmin();
    if (firmId === me.firm.id) return { ok: false, error: "You can't pause your own firm." };
    await db.firm.update({ where: { id: firmId }, data: { suspendedAt: suspended ? new Date() : null } });
    if (suspended) await db.session.deleteMany({ where: { user: { firmId } } });
    await audit(firmId, `Lawgic Pilot support (${me.email})`, suspended ? "pause firm account" : "restore firm account", "Firm", firmId);
    revalidatePath("/admin");
    return { ok: true };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Something went wrong" }; }
}
