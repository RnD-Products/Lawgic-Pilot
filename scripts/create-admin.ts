// Creates (or upgrades) a Lawgic Pilot platform admin: the people who run the service, not a law firm.
// Usage: npm run admin:create -- you@company.com "Your Name"
// The email must also be listed in PLATFORM_ADMIN_EMAILS. A one-time password is printed; change it after signing in.
import { randomBytes } from "node:crypto";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/password";
import { createAdapter } from "../src/lib/db-adapter";

const [emailArg, ...nameParts] = process.argv.slice(2);
const email = emailArg?.trim().toLowerCase();
if (!email || !email.includes("@")) {
  console.error('Usage: npm run admin:create -- you@company.com "Your Name"');
  process.exit(1);
}
const listed = (process.env.PLATFORM_ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase());
if (!listed.includes(email)) console.warn(`Note: add ${email} to PLATFORM_ADMIN_EMAILS, or the console stays hidden.`);

const db = new PrismaClient({ adapter: createAdapter() });
const existing = await db.user.findUnique({ where: { email } });
if (existing) {
  await db.user.update({ where: { id: existing.id }, data: { platformAdmin: true } });
  console.log(`${email} is now a platform admin. Their password is unchanged.`);
} else {
  const password = randomBytes(12).toString("base64url");
  const firm = await db.firm.create({ data: { name: "Lawgic Pilot team", onboarded: true, plan: "Enterprise" } });
  await db.user.create({ data: { firmId: firm.id, email, name: nameParts.join(" ") || "Platform admin", role: "OWNER", platformAdmin: true, passwordHash: await hashPassword(password) } });
  console.log(`Created platform admin ${email}\nOne-time password: ${password}\nSign in and change it under My account.`);
}
await db.$disconnect();
