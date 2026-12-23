// Seeds the demo firm from prisma/sample-data.ts. Safe to run twice: it does nothing if the demo firm exists.
// Works with SQLite (local) and Postgres (Vercel + Neon). Run with: npm run db:seed   (full reset: npm run db:reset)
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/password";
import { createAdapter } from "../src/lib/db-adapter";
import { FIRM, TEAM } from "./sample-data";
import { seedFirmSampleData, SAMPLE_PASSWORD_MARK } from "../src/lib/sample-seed";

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
    data: { firmId: firm.id, name: TEAM[0].name, email: DEMO_EMAIL, role: TEAM[0].role, title: TEAM[0].title, passwordHash: await hashPassword(DEMO_PASSWORD), platformAdmin: true, createdAt: at(-690) },
  });
  const n = await seedFirmSampleData(db, firm.id, owner.id, { teamEmail: (first) => `${first}@lawgicpilot.test` });
  await db.auditLog.create({ data: { firmId: firm.id, actor: owner.id, action: "update", entity: "Firm", entityId: firm.id, at: at(-3) } });
  await db.firm.update({ where: { id: firm.id }, data: { plan: "Firm" } });
  await db.user.update({ where: { id: owner.id }, data: { lastActiveAt: new Date() } });

  // A realistic team: one admin, one pending invite, one account turned off, and a few cases with assigned teams.
  await db.user.updateMany({ where: { firmId: firm.id, name: "Jordan Lane" }, data: { role: "ADMIN" } });
  await db.user.create({ data: { firmId: firm.id, name: "Taylor Kim", email: "taylor@lawgicpilot.test", role: "PARALEGAL", title: "Paralegal", invitedAt: at(-2), createdAt: at(-2) } });
  await db.user.create({ data: { firmId: firm.id, name: "Chris Doyle", email: "chris@lawgicpilot.test", role: "LAWYER", title: "Contract Attorney", active: false, passwordHash: SAMPLE_PASSWORD_MARK, lastActiveAt: at(-64), createdAt: at(-300) } });
  const people = await db.user.findMany({ where: { firmId: firm.id, active: true, passwordHash: { not: null } }, select: { id: true, role: true } });
  const helpers = people.filter((p) => p.role === "PARALEGAL" || p.role === "STAFF" || p.role === "LAWYER");
  const cases = await db.case.findMany({ where: { firmId: firm.id }, select: { id: true, leadId: true }, orderBy: { openedAt: "desc" } });
  for (const [i, c] of cases.entries()) {
    const pick = [helpers[i % helpers.length], helpers[(i + 2) % helpers.length]].filter((p) => p && p.id !== c.leadId);
    for (const p of new Set(pick)) await db.caseMember.create({ data: { caseId: c.id, userId: p.id } }).catch(() => {});
  }

  // Other firms on the same installation, so the platform console has something to show. Their members can't sign in.
  const others = [
    { name: "Okafor & Partners", plan: "Firm", size: "21–50", region: "Illinois", areas: ["Corporate", "Employment"], people: 9, cases: 6, days: 410 },
    { name: "Brightline Immigration", plan: "Solo", size: "1", region: "Texas", areas: ["Immigration"], people: 1, cases: 3, days: 120 },
    { name: "Riverside Legal Aid", plan: "Trial", size: "2–5", region: "Oregon", areas: ["Family", "Housing"], people: 3, cases: 2, days: 9 },
    { name: "Marsh Defense Group", plan: "Firm", size: "6–20", region: "Georgia", areas: ["Criminal Defense"], people: 7, cases: 4, days: 260, suspended: true },
  ];
  const ROLES = ["OWNER", "ADMIN", "LAWYER", "LAWYER", "PARALEGAL", "STAFF", "LAWYER", "PARALEGAL", "LAWYER"] as const;
  const FIRST = ["Ada", "Ben", "Cara", "Dev", "Ines", "Jon", "Kei", "Lena", "Max"];
  for (const o of others) {
    const f = await db.firm.create({ data: { name: o.name, plan: o.plan, size: o.size, country: "United States", region: o.region, practiceAreas: o.areas, onboarded: true, createdAt: at(-o.days), suspendedAt: o.suspended ? at(-6) : null } });
    const slug = o.name.toLowerCase().replace(/[^a-z]+/g, "");
    const ids: string[] = [];
    for (let i = 0; i < o.people; i++) {
      const u = await db.user.create({ data: { firmId: f.id, name: `${FIRST[i]} ${o.name.split(" ")[0]}`, email: `${FIRST[i].toLowerCase()}@${slug}.sample.lawgicpilot.test`, role: ROLES[i], passwordHash: SAMPLE_PASSWORD_MARK, lastActiveAt: at(-(i * 3 + (o.suspended ? 7 : 0))), createdAt: at(-o.days + i) } });
      ids.push(u.id);
    }
    for (let i = 0; i < o.cases; i++) {
      const client = await db.client.create({ data: { firmId: f.id, name: `Client ${i + 1}` } });
      await db.case.create({ data: { firmId: f.id, clientId: client.id, leadId: ids[0], title: `Matter ${i + 1}`, practiceArea: o.areas[i % o.areas.length], stage: "Intake", openedAt: at(-o.days + 5 + i) } });
    }
  }
  console.log(`Seeded "${firm.name}" with ${n} cases. Sign in with the demo login from the README.`);
}

main().finally(() => db.$disconnect());
