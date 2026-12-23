import { NextResponse, type NextRequest } from "next/server";
import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { readSignedSession, usesTempDemoDb } from "@/lib/demo-session";

// Runs before rendering (Node.js runtime).
// 1. Optimistic auth: every app route except the public ones needs a session cookie; the real check
//    (valid, unexpired session) still runs in requireUser() on every page, action and route.
// 2. Real 404s for case pages: pages stream with a 200 once the shell is sent, so a missing or
//    other-firm case is detected here and rewritten to an unmatched path, which renders not-found with status 404.
const PUBLIC = ["/", "/login", "/signup", "/forgot-password"];
const PUBLIC_PREFIX = ["/invite/"];
const CASE_PAGE = /^\/cases\/([^/]+)\/?$/;

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get("cd_session")?.value;
  if (!PUBLIC.includes(pathname) && !PUBLIC_PREFIX.some((p) => pathname.startsWith(p)) && !token) return NextResponse.redirect(new URL("/login", req.url));

  const id = pathname.match(CASE_PAGE)?.[1];
  if (id && token) {
    let firmId: string | undefined;
    if (usesTempDemoDb()) {
      const userId = readSignedSession(token);
      firmId = userId ? (await db.user.findUnique({ where: { id: userId }, select: { firmId: true } }))?.firmId : undefined;
    } else {
      const session = await db.session.findUnique({
        where: { tokenHash: createHash("sha256").update(token).digest("hex") },
        select: { expiresAt: true, user: { select: { firmId: true } } },
      });
      if (session && session.expiresAt > new Date()) firmId = session.user.firmId;
    }
    // Expired/invalid sessions fall through: the page's requireUser() sends them to /login.
    if (firmId) {
      const found = await db.case.count({ where: { id: decodeURIComponent(id), firmId } });
      if (!found) return NextResponse.rewrite(new URL("/_not-found-case", req.url), { status: 404 });
    }
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!api|_next/static|_next/image|favicon.ico|share|.*\\.(?:webp|png|jpg|jpeg|svg|ico)$).*)"] };
