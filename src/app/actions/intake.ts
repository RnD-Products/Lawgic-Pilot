"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireCan } from "@/lib/auth";

type Result = { ok: true; id?: string } | { ok: false; error: string };
const STATUSES = ["New", "Conflict check", "Engagement sent", "Signed", "Converted", "Declined"] as const;

const Lead = z.object({
  name: z.string().trim().min(1, "Enter the person's name").max(150),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email("Enter a valid email")]).optional(),
  phone: z.string().trim().max(40).optional(),
  practiceArea: z.string().trim().max(80).optional(),
  otherParty: z.string().trim().max(150).optional(),
  matter: z.string().trim().max(2000).optional(),
  source: z.enum(["Phone", "Walk-in", "Referral", "Email", "Website form", "Manual"]).default("Phone"),
});

/** A lead added by hand (phone call, walk-in, referral). Website form leads would arrive through the same table. */
export async function addLead(form: FormData): Promise<Result> {
  try {
    const user = await requireCan("intake.edit");
    const p = Lead.safeParse(Object.fromEntries(form));
    if (!p.success) return { ok: false, error: p.error.issues[0].message };
    const v = p.data;
    const lead = await db.intakeLead.create({
      data: { firmId: user.firm.id, name: v.name, email: v.email || null, phone: v.phone || null, practiceArea: v.practiceArea || null, otherParty: v.otherParty || null, matter: v.matter || "Added by phone.", source: v.source },
    });
    await audit(user.firm.id, user.id, "create", "IntakeLead", lead.id);
    revalidatePath("/intake");
    return { ok: true, id: lead.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not add the lead" };
  }
}

const Patch = z.object({
  status: z.enum(STATUSES).optional(),
  followUpAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  notes: z.string().max(4000).optional(),
});

/** Move a lead along the pipeline, set or clear its follow-up date, or save notes. */
export async function updateLead(id: string, input: z.input<typeof Patch>): Promise<Result> {
  try {
    const user = await requireCan("intake.edit");
    const lead = await db.intakeLead.findFirst({ where: { id, firmId: user.firm.id } });
    if (!lead) return { ok: false, error: "Lead not found" };
    const p = Patch.safeParse(input);
    if (!p.success) return { ok: false, error: "That change isn't valid" };
    const v = p.data;
    await db.intakeLead.update({
      where: { id },
      data: {
        ...(v.status ? { status: v.status } : {}),
        ...(v.followUpAt !== undefined ? { followUpAt: v.followUpAt ? new Date(`${v.followUpAt}T09:00:00`) : null } : {}),
        ...(v.notes !== undefined ? { notes: v.notes } : {}),
      },
    });
    if (v.status) await audit(user.firm.id, user.id, `status: ${v.status}`, "IntakeLead", id);
    revalidatePath("/intake");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not save" };
  }
}

/** Removes a lead added by mistake. Converted leads stay as a record of where the case came from. */
export async function deleteLead(id: string): Promise<Result> {
  try {
    const user = await requireCan("intake.edit");
    const lead = await db.intakeLead.findFirst({ where: { id, firmId: user.firm.id } });
    if (!lead) return { ok: false, error: "Lead not found" };
    if (lead.status === "Converted") return { ok: false, error: "This lead became a case, so it's kept." };
    await db.intakeLead.delete({ where: { id } });
    await audit(user.firm.id, user.id, "delete", "IntakeLead", id);
    revalidatePath("/intake");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not delete" };
  }
}
