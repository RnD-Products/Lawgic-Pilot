"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireCan } from "@/lib/auth";

type Result = { ok: true } | { ok: false; error: string };

const Profile = z.object({
  name: z.string().trim().min(1, "Enter your firm's name").max(150),
  address: z.string().trim().max(400).optional(),
  phone: z.string().trim().max(40).optional(),
  website: z.union([z.literal(""), z.string().trim().max(200).regex(/^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(\/\S*)?$/i, "Enter a website like example.com")]).optional(),
  hourlyRate: z.coerce.number().min(0, "Rate can't be negative").max(10000, "That rate looks too high"),
  invoiceDueDays: z.coerce.number().int().min(0).max(180, "Use 180 days or fewer"),
  invoiceNote: z.string().trim().max(1000).optional(),
});

/** Firm details printed on invoices and statements, and the default billing rate. */
export async function updateFirmProfile(_: Result | undefined, form: FormData): Promise<Result> {
  try {
    const user = await requireCan("settings.manage");
    const p = Profile.safeParse(Object.fromEntries(form));
    if (!p.success) return { ok: false, error: p.error.issues[0].message };
    const v = p.data;
    await db.firm.update({
      where: { id: user.firm.id },
      data: {
        name: v.name, address: v.address || null, phone: v.phone || null, website: v.website || null,
        hourlyRateCents: Math.round(v.hourlyRate * 100), invoiceDueDays: v.invoiceDueDays, invoiceNote: v.invoiceNote || null,
      },
    });
    await audit(user.firm.id, user.id, "update", "Firm", user.firm.id);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save" };
  }
}

/** Turns on pages that still run on sample data (research, dockets, judge analytics, ...). */
export async function setPreviewFeatures(on: boolean): Promise<Result> {
  try {
    const user = await requireCan("settings.manage");
    await db.firm.update({ where: { id: user.firm.id }, data: { previewFeatures: on } });
    await audit(user.firm.id, user.id, on ? "preview features on" : "preview features off", "Firm", user.firm.id);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save" };
  }
}
