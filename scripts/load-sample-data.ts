// Local helper: loads the full sample practice into a firm by its owner's email.
//   npx tsx scripts/load-sample-data.ts owner@example.com            add (skips if already loaded)
//   npx tsx scripts/load-sample-data.ts owner@example.com --refresh  clear old sample cases first, then add
import { PrismaClient } from "../src/generated/prisma/client";
import { createAdapter } from "../src/lib/db-adapter";
import { clearFirmSampleData, seedFirmSampleData } from "../src/lib/sample-seed";

const db = new PrismaClient({ adapter: createAdapter() });
async function main() {
  const [email, flag] = process.argv.slice(2);
  const owner = await db.user.findUnique({ where: { email: email?.toLowerCase() ?? "" } });
  if (!owner) throw new Error(`No user with email ${email}`);
  if (flag === "--refresh") console.log(`Cleared ${await clearFirmSampleData(db, owner.firmId)} old sample cases`);
  const team = email.endsWith("@lawgicpilot.test") ? { teamEmail: (first: string) => `${first}@lawgicpilot.test` } : {};
  console.log(`Added ${await seedFirmSampleData(db, owner.firmId, owner.id, team)} sample cases for ${email}`);
}
main().finally(() => db.$disconnect());
