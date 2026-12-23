"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { audit, requireUser } from "@/lib/auth";

// Suggested time entries are computed, not stored. Billing or dismissing one is recorded in the audit log
// (entity "TimeEntry"), so a billed entry is never offered again, even after a reload or on another device.

/** Ids of suggested entries already billed or dismissed, with what happened to each. */
export async function handledTimeEntries(): Promise<Record<string, "billed" | "dismissed">> {
  const user = await requireUser();
  const rows = await db.auditLog.findMany({ where: { firmId: user.firm.id, entity: "TimeEntry", action: { in: ["bill", "dismiss", "restore"] } }, orderBy: { at: "asc" } });
  const out: Record<string, "billed" | "dismissed"> = {};
  for (const r of rows) {
    if (r.action === "restore") delete out[r.entityId];
    else out[r.entityId] = r.action === "bill" ? "billed" : "dismissed";
  }
  return out;
}

export async function markTimeEntries(ids: string[], action: "bill" | "dismiss" | "restore") {
  const user = await requireUser();
  const handled = await handledTimeEntries();
  for (const id of ids.slice(0, 200)) {
    if (action === "bill" && handled[id] === "billed") throw new Error("Some of these entries were already billed. Reload to see the latest.");
    await audit(user.firm.id, user.id, action, "TimeEntry", id);
  }
  revalidatePath("/time");
}
