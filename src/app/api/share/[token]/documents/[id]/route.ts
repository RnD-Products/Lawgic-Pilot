import { db } from "@/lib/db";
import { audit } from "@/lib/auth";
import { storage } from "@/lib/storage";
import { loadShare } from "@/lib/share-server";

// A client downloads a document the lawyer marked as shared, through a valid share link (PIN checked by loadShare).
export async function GET(_req: Request, ctx: RouteContext<"/api/share/[token]/documents/[id]">) {
  const { token, id } = await ctx.params;
  const share = await loadShare(token);
  if (share.state !== "ok") return new Response("Not found", { status: 404 });
  // Shared documents need the Documents section on; a file the client uploaded themselves is always theirs to open.
  const own = await db.clientMessage.findFirst({ where: { caseId: share.caseId, kind: "upload", documentId: id } });
  if (!own && !share.sections.includes("documents")) return new Response("Not found", { status: 404 });
  const doc = await db.document.findFirst({ where: { id, caseId: share.caseId, deletedAt: null, ...(own ? {} : { sharedWithClient: true }) } });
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
