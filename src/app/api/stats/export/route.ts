import { getCurrentUser, caseScope } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { listCases } from "@/lib/queries";
import { STAT_RANGES, inRange, type StatRange } from "@/lib/stat-range";

const cell = (v: unknown) => { const s = String(v ?? ""); return /[",\n]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? "'" : "") + s.replace(/"/g, '""')}"` : s; };

/** Statistics export: one row per case in the chosen range, as CSV for spreadsheets. */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Sign in first", { status: 401 });
  if (!can(user.role, "reports.view")) return new Response("Not allowed", { status: 403 });
  const r = new URL(req.url).searchParams.get("range") ?? "all";
  const range: StatRange = r in STAT_RANGES ? (r as StatRange) : "all";
  const cases = (await listCases(caseScope(user))).filter((c) => inRange(c.opened, range));
  const head = ["Case", "Number", "Client", "Practice area", "Stage", "Status", "Outcome", "Lead lawyer", "Opened", "Hours", "Billed (USD)", "Collected (USD)"];
  const rows = cases.map((c) => [c.title, c.number, c.client, c.area, c.stage, c.status, c.outcome ?? "", c.lead, c.opened, c.hours, c.billed.toFixed(2), c.paid.toFixed(2)]);
  const csv = [head, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
  const name = `lawgic-statistics-${range}-${new Date().toISOString().slice(0, 10)}.csv`;
  return new Response("\uFEFF" + csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" } });
}
