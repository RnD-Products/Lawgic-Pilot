import { copyFileSync, existsSync } from "node:fs";
import path from "node:path";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaPg } from "@prisma/adapter-pg";

// Picks the database for the current environment. Shared by the app (src/lib/db.ts) and the seed.
// - DATABASE_URL = postgres://… → Postgres (Vercel + Neon). The Prisma client must be generated from
//   prisma/postgres/schema.prisma for this (npm run vercel-build does that).
// - DATABASE_URL = file:… or unset → SQLite (local dev: ./dev.db).
// - On Vercel with no DATABASE_URL → a demo SQLite file seeded at build time and copied to /tmp
//   (the only writable folder). Changes there are temporary and reset when the server restarts.
export function databaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  if (!process.env.VERCEL) return "file:./dev.db";
  // One copy per deployment, so a redeploy always starts from its own freshly seeded database.
  const deployment = (process.env.VERCEL_DEPLOYMENT_ID ?? process.env.VERCEL_URL ?? "local").replace(/[^a-zA-Z0-9_-]/g, "");
  const target = `/tmp/lawgic-demo-${deployment}.db`;
  if (!existsSync(target)) copyFileSync(path.join(process.cwd(), "prisma", "demo.db"), target);
  return `file:${target}`;
}

export const isPostgres = (url: string) => /^postgres(ql)?:\/\//.test(url);

export function createAdapter(url = databaseUrl()) {
  return isPostgres(url) ? new PrismaPg({ connectionString: url }) : new PrismaBetterSqlite3({ url });
}
