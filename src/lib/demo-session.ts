import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { isPostgres } from "./db-adapter";

// On Vercel without a Postgres database, every server instance has its own copy of the bundled demo
// SQLite database, so sessions stored in the database would only exist on one instance. In that mode
// the session is a signed cookie (user id + expiry, HMAC-SHA256) that any instance can check.
// With a real database (local SQLite or Postgres), sessions stay in the database.
export const usesTempDemoDb = () => Boolean(process.env.VERCEL) && !isPostgres(process.env.DATABASE_URL ?? "");

let secret: Buffer | undefined;
function signingKey() {
  if (secret) return secret;
  // AUTH_SECRET if set; otherwise the hash of the bundled demo database, which is unique to each build
  // (random ids, salted password hashes) and never served to the browser.
  const base = process.env.AUTH_SECRET || createHash("sha256").update(readFileSync(path.join(process.cwd(), "prisma", "demo.db"))).digest("hex");
  secret = createHash("sha256").update(`lawgic-session:${base}`).digest();
  return secret;
}

const sign = (payload: string) => createHmac("sha256", signingKey()).update(payload).digest("base64url");

export function createSignedSession(userId: string, expiresAt: Date) {
  const payload = Buffer.from(JSON.stringify({ u: userId, e: expiresAt.getTime() })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

/** The user id in a valid, unexpired signed session cookie, or null. */
export function readSignedSession(token: string): string | null {
  const [payload, mac] = token.split(".");
  if (!payload || !mac) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const { u, e } = JSON.parse(Buffer.from(payload, "base64url").toString()) as { u?: unknown; e?: unknown };
    return typeof u === "string" && typeof e === "number" && e > Date.now() ? u : null;
  } catch {
    return null;
  }
}
