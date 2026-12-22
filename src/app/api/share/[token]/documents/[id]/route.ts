import { db } from "@/lib/db";
import { audit } from "@/lib/auth";
import { storage } from "@/lib/storage";
import { loadShare } from "@/lib/share-server";

// A client downloads a document the lawyer marked as shared, through a valid share link (PIN checked by loadShare).
export async function GET(_req: Request, ctx: RouteContext<"/api/share/[token]/documents/[id]">) {
  const { token, id } = await ctx.params;
  const share = await loadShare(token);
  if (share.state !== "ok" || !share.sections.includes("documents")) return new Response("Not found", { status: 404 });
  const doc = await db.document.findFirst({ where: { id, caseId: share.caseId, sharedWithClient: true } });
  if (!doc?.storageKey) return new Response("Not found", { status: 404 });
  const data = await storage.get(doc.storageKey);
  await audit(share.firmId, `share:${share.linkId}`, "view", "Document", doc.id);
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": doc.mimeType, "Content-Disposition": `attachment; filename="${encodeURIComponent(doc.name)}"`,
      "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    },
  });
}
