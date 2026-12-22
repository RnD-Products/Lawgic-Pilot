import "server-only";
import { PrismaClient } from "@/generated/prisma/client";
import { createAdapter } from "./db-adapter";

// One Prisma client per server process (dev hot-reload reuses it via globalThis).
// Which database is used (SQLite locally, Postgres on Vercel) is decided in ./db-adapter.ts.
const g = globalThis as unknown as { prisma?: PrismaClient };
export const db = g.prisma ?? new PrismaClient({ adapter: createAdapter() });
if (process.env.NODE_ENV !== "production") g.prisma = db;

/** Json columns that hold string arrays. */
export const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
