// Demo data (front end only). Team roles and the permission matrix.
// Deterministic, so screens look the same on every load; every screen that shows it labels it "Demo".

/* ---------- Team & roles ---------- */

export const ROLES = ["Owner", "Lawyer", "Paralegal", "Staff"] as const;
export const PERMISSIONS: { area: string; perms: Record<(typeof ROLES)[number], "full" | "edit" | "view" | "none"> }[] = [
  { area: "Cases & documents", perms: { Owner: "full", Lawyer: "full", Paralegal: "edit", Staff: "view" } },
  { area: "Meeting recordings & transcripts", perms: { Owner: "full", Lawyer: "full", Paralegal: "view", Staff: "none" } },
  { area: "AI prep & strategy", perms: { Owner: "full", Lawyer: "full", Paralegal: "view", Staff: "none" } },
  { area: "Client share links", perms: { Owner: "full", Lawyer: "full", Paralegal: "edit", Staff: "none" } },
  { area: "Billing & invoices", perms: { Owner: "full", Lawyer: "edit", Paralegal: "view", Staff: "edit" } },
  { area: "Trust account", perms: { Owner: "full", Lawyer: "view", Paralegal: "none", Staff: "none" } },
  { area: "Intake & conflict checks", perms: { Owner: "full", Lawyer: "full", Paralegal: "edit", Staff: "edit" } },
  { area: "Team & firm settings", perms: { Owner: "full", Lawyer: "none", Paralegal: "none", Staff: "none" } },
];
