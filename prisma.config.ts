import { defineConfig } from "prisma/config";

// Prisma CLI config. DATABASE_URL defaults to a local SQLite file so `npm run db:setup` works with no .env.
// Next.js loads .env.local for the app; the CLI reads it here too.
import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());

export default defineConfig({
  // PRISMA_SCHEMA=prisma/postgres/schema.prisma switches the CLI to Postgres (used by scripts/vercel-build.mjs).
  schema: process.env.PRISMA_SCHEMA ?? "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // Neon gives a pooled DATABASE_URL and a direct DATABASE_URL_UNPOOLED; schema changes use the direct one.
  datasource: { url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "file:./dev.db" },
});
