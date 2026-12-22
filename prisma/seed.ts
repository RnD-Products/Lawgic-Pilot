// Seeds the demo firm from prisma/sample-data.ts. Safe to run twice: it does nothing if the demo firm exists.
// Works with SQLite (local) and Postgres (Vercel + Neon). Run with: npm run db:seed   (full reset: npm run db:reset)
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/password";
import { createAdapter } from "../src/lib/db-adapter";
import { FIRM, TEAM } from "./sample-data";
import { seedFirmSampleData } from "../src/lib/sample-seed";

const db = new PrismaClient({ adapter: createAdapter() });

export const DEMO_EMAIL = "demo@lawgicpilot.test";
const DEMO_PASSWORD = "lawgicpilot-demo-2026"; // also documented in README → Demo login

// Sample dates are day offsets from today; business hours so they read naturally.
const at = (days: number, hour = 10) => { const d = new Date(); d.setHours(hour, 0, 0, 0); d.setDate(d.getDate() + days); return d; };

async function main() {
  if (await db.user.findUnique({ where: { email: DEMO_EMAIL } })) {
    console.log("Demo firm already seeded. To start over: npm run db:reset");
    return;
  }
  const firm = await db.firm.create({
    data: { name: FIRM.name, size: "6–20", country: "United States", region: FIRM.region, practiceAreas: FIRM.areas, onboarded: true, createdAt: at(-700) },
  });
  const owner = await db.user.create({
    data: { firmId: firm.id, name: TEAM[0].name, email: DEMO_EMAIL, role: TEAM[0].role, title: TEAM[0].title, passwordHash: await hashPassword(DEMO_PASSWORD), createdAt: at(-690) },
  });
  const n = await seedFirmSampleData(db, firm.id, owner.id, { teamEmail: (first) => `${first}@lawgicpilot.test` });
  await db.auditLog.create({ data: { firmId: firm.id, actor: owner.id, action: "update", entity: "Firm", entityId: firm.id, at: at(-3) } });
  console.log(`Seeded "${firm.name}" with ${n} cases. Sign in with the demo login from the README.`);
}

main().finally(() => db.$disconnect());
