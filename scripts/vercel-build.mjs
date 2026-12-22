// Vercel runs this automatically ("vercel-build" in package.json).
// - With a Postgres DATABASE_URL (Neon connected in the Vercel project): generate the Postgres client,
//   sync the schema with `prisma db push`, seed the demo firm if it is missing, then build.
// - Without one: build a throwaway SQLite demo database (prisma/demo.db) that ships with the functions,
//   so the deploy still works; data typed into it is temporary.
import { execSync } from "node:child_process";
import { rmSync } from "node:fs";

const run = (cmd, env = {}) => execSync(cmd, { stdio: "inherit", env: { ...process.env, ...env } });
const url = process.env.DATABASE_URL ?? "";

if (/^postgres(ql)?:\/\//.test(url)) {
  console.log("vercel-build: Postgres database found");
  const pg = { PRISMA_SCHEMA: "prisma/postgres/schema.prisma" };
  run("npx prisma generate", pg);
  run("npx prisma db push", pg);
  run("npx tsx prisma/seed.ts"); // does nothing if the demo firm already exists
} else {
  console.log("vercel-build: no Postgres DATABASE_URL, building the temporary SQLite demo database");
  const demo = { DATABASE_URL: "file:./prisma/demo.db" };
  rmSync("prisma/demo.db", { force: true });
  run("npx prisma generate");
  run("npx prisma migrate deploy", demo);
  run("npx tsx prisma/seed.ts", demo);
}
run("npx next build");
