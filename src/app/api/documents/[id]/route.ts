import { db } from "@/lib/db";
import { audit, caseScope, getCurrentUser } from "@/lib/auth";
import { storage } from "@/lib/storage";
import { isInlineSafe } from "@/lib/uploads";

// Downloads a case document for a signed-in member of the owning firm. Every download is audit-logged.
export async function GET(_req: Request, ctx: RouteContext<"/api/documents/[id]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await ctx.params;
  const doc = await db.document.findFirst({ where: { id, case: caseScope(user) } });
  if (!doc || !doc.storageKey) return new Response("Not found", { status: 404 });
  const data = await storage.get(doc.storageKey);
  await audit(user.firm.id, user.id, "view", "Document", doc.id);
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": doc.mimeType, "Content-Length": String(data.length),
      // Uploaded files never run as pages in the app: only PDFs, images and plain text open inline, everything else downloads,
      // and a sandbox CSP blocks scripts even if a file is mislabelled (not on PDFs: it would break the browser's PDF viewer).
      "Content-Disposition": `${isInlineSafe(doc.mimeType) ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(doc.name)}`,
      "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
      ...(doc.mimeType === "application/pdf" ? {} : { "Content-Security-Policy": "sandbox; default-src 'none'; img-src 'self'; style-src 'unsafe-inline'" }),
    },
  });
}
