"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser, NOT_ALLOWED } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { clearFirmSampleData, seedFirmSampleData } from "@/lib/sample-seed";

/** Settings → Sample data. Only the firm owner can add or remove the sample practice. */
export async function loadSampleData(): Promise<{ ok: boolean; message: string }> {
  const user = await requireUser();
  if (!can(user.role, "settings.manage")) return { ok: false, message: NOT_ALLOWED };
  if (user.role !== "OWNER") return { ok: false, message: "Only the firm owner can do this." };
  const n = await seedFirmSampleData(db, user.firm.id, user.id);
  revalidatePath("/", "layout");
  return { ok: true, message: n ? `Added ${n} sample cases.` : "Sample data is already loaded." };
}

export async function clearSampleData(): Promise<{ ok: boolean; message: string }> {
  const user = await requireUser();
  if (!can(user.role, "settings.manage")) return { ok: false, message: NOT_ALLOWED };
  if (user.role !== "OWNER") return { ok: false, message: "Only the firm owner can do this." };
  const n = await clearFirmSampleData(db, user.firm.id);
  revalidatePath("/", "layout");
  return { ok: true, message: n ? `Removed ${n} sample cases. Your own records are unchanged.` : "There was no sample data to remove." };
}
