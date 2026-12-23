import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { storage } from "@/lib/storage";

// Streams a meeting recording to a signed-in member of the owning firm.
export async function GET(req: Request, ctx: RouteContext<"/api/meetings/[id]/audio">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await ctx.params;
  const m = await db.meeting.findFirst({ where: { id, case: { firmId: user.firm.id } } });
  if (!m?.audioKey) return new Response("Not found", { status: 404 });
  const data = await storage.get(m.audioKey);
  const download = new URL(req.url).searchParams.has("download");
  const name = `${m.title.replace(/[^\w\- ]+/g, "").trim() || "recording"}.webm`;
  return new Response(new Uint8Array(data), { headers: {
    "Content-Type": "audio/webm", "Cache-Control": "private, no-store",
    ...(download ? { "Content-Disposition": `attachment; filename="${name}"` } : {}),
  } });
}
