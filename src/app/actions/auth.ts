"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession, hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { usesTempDemoDb } from "@/lib/demo-session";
import { seedFirmSampleData } from "@/lib/sample-seed";

export type AuthState = { error?: string; email?: string } | undefined;

const SignUp = z.object({
  name: z.string().trim().min(1, "Enter your name").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(10, "Use at least 10 characters").max(200),
});

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  // The temporary demo database lives on each server separately, so a new account would vanish.
  if (usesTempDemoDb()) return { error: "Sign-ups need the online database, which isn't connected yet. Use the demo login: demo@lawgicpilot.test / lawgicpilot-demo-2026.", email: String(form.get("email") ?? "") };
  const parsed = SignUp.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message, email: String(form.get("email") ?? "") };
  const { name, email, password } = parsed.data;
  if (await db.user.findUnique({ where: { email } })) return { error: "An account with that email already exists. Sign in instead.", email };

  const user = await db.$transaction(async (tx) => {
    const firm = await tx.firm.create({ data: { name: "My firm" } });
    return tx.user.create({ data: { firmId: firm.id, name, email, role: "OWNER", passwordHash: await hashPassword(password) } });
  });
  await createSession(user.id);
  redirect("/onboarding");
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const user = email ? await db.user.findUnique({ where: { email } }) : null;
  // Same message for unknown email and wrong password, so accounts can't be discovered.
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    // On the temporary demo database only the seeded demo account exists, so say so.
    const hint = usesTempDemoDb() ? " This demo site only has the demo account: demo@lawgicpilot.test / lawgicpilot-demo-2026." : "";
    return { error: `Email or password is incorrect.${hint}`, email };
  }
  await createSession(user.id);
  const firm = await db.firm.findUnique({ where: { id: user.firmId } });
  redirect(firm?.onboarded ? "/dashboard" : "/onboarding");
}

export async function signOut() {
  await destroySession();
  redirect("/login");
}

const Onboarding = z.object({
  name: z.string().trim().min(1, "Enter your firm name").max(150),
  size: z.string().max(20).optional(),
  country: z.string().max(60).optional(),
  region: z.string().max(60).optional(),
  practiceAreas: z.array(z.string().max(60)).min(1, "Pick at least one practice area").max(30),
});

export async function saveOnboarding(input: z.input<typeof Onboarding>): Promise<{ error?: string }> {
  const user = await requireUser({ allowUnonboarded: true });
  const parsed = Onboarding.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, size, country, region, practiceAreas } = parsed.data;
  await db.firm.update({
    where: { id: user.firm.id },
    data: { name, size, country: country || "United States", region: region || null, practiceAreas, onboarded: true },
  });
  // Demo build: a new firm starts with the sample practice so no page is empty. Settings → Sample data removes it.
  if (!user.firm.onboarded) await seedFirmSampleData(db, user.firm.id, user.id);
  return {};
}
