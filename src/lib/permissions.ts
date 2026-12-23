// Roles and what each one can do. Shared by the server (guards on pages, actions and routes)
// and the browser (hiding what someone can't use). The server check is the one that counts.

export const ROLE_KEYS = ["OWNER", "ADMIN", "LAWYER", "PARALEGAL", "STAFF"] as const;
export type RoleKey = (typeof ROLE_KEYS)[number];

export const ROLE_INFO: Record<RoleKey, { label: string; description: string }> = {
  OWNER: { label: "Owner", description: "Full control, including billing for the firm, trust account and other owners." },
  ADMIN: { label: "Admin", description: "Runs the firm day to day: team, settings, every case and billing." },
  LAWYER: { label: "Lawyer", description: "Works cases end to end: recordings, AI, client links and invoices." },
  PARALEGAL: { label: "Paralegal", description: "Prepares cases and documents. Can view recordings and billing." },
  STAFF: { label: "Staff", description: "Front desk and billing: intake, invoices and payments. No recordings or AI." },
};

export const roleLabel = (r: string) => ROLE_INFO[r as RoleKey]?.label ?? r;

export type Permission =
  | "cases.viewAll" // see every case even when the firm restricts case access
  | "cases.create"
  | "cases.edit" // edit details, documents, tasks, stages
  | "cases.archive"
  | "recordings.view"
  | "recordings.manage" // record, approve, rename, delete
  | "ai.use" // AI prep, strategy, research, analytics
  | "share.manage" // client links and messages
  | "billing.view"
  | "billing.edit" // create, send, void invoices, record payments
  | "trust.view"
  | "intake.edit"
  | "reports.view"
  | "team.manage" // invite, change roles, deactivate
  | "settings.manage" // firm profile, jurisdictions, integrations, security
  | "owners.manage"; // make or remove owners

type Level = "full" | "edit" | "view" | "none";

// The matrix shown to people in Settings → Team. Each area maps to permissions below.
export const PERMISSION_AREAS: { area: string; levels: Record<RoleKey, Level> }[] = [
  { area: "Cases & documents", levels: { OWNER: "full", ADMIN: "full", LAWYER: "full", PARALEGAL: "edit", STAFF: "view" } },
  { area: "Meeting recordings & transcripts", levels: { OWNER: "full", ADMIN: "full", LAWYER: "full", PARALEGAL: "view", STAFF: "none" } },
  { area: "AI prep, research & analytics", levels: { OWNER: "full", ADMIN: "full", LAWYER: "full", PARALEGAL: "view", STAFF: "none" } },
  { area: "Client links & messages", levels: { OWNER: "full", ADMIN: "full", LAWYER: "full", PARALEGAL: "edit", STAFF: "none" } },
  { area: "Billing & invoices", levels: { OWNER: "full", ADMIN: "full", LAWYER: "edit", PARALEGAL: "view", STAFF: "edit" } },
  { area: "Trust account", levels: { OWNER: "full", ADMIN: "view", LAWYER: "view", PARALEGAL: "none", STAFF: "none" } },
  { area: "Intake & conflict checks", levels: { OWNER: "full", ADMIN: "full", LAWYER: "full", PARALEGAL: "edit", STAFF: "edit" } },
  { area: "Reports & statistics", levels: { OWNER: "full", ADMIN: "full", LAWYER: "view", PARALEGAL: "none", STAFF: "none" } },
  { area: "Team & firm settings", levels: { OWNER: "full", ADMIN: "full", LAWYER: "none", PARALEGAL: "none", STAFF: "none" } },
];

const GRANTS: Record<RoleKey, Permission[]> = {
  OWNER: ["cases.viewAll", "cases.create", "cases.edit", "cases.archive", "recordings.view", "recordings.manage", "ai.use", "share.manage", "billing.view", "billing.edit", "trust.view", "intake.edit", "reports.view", "team.manage", "settings.manage", "owners.manage"],
  ADMIN: ["cases.viewAll", "cases.create", "cases.edit", "cases.archive", "recordings.view", "recordings.manage", "ai.use", "share.manage", "billing.view", "billing.edit", "trust.view", "intake.edit", "reports.view", "team.manage", "settings.manage"],
  LAWYER: ["cases.create", "cases.edit", "cases.archive", "recordings.view", "recordings.manage", "ai.use", "share.manage", "billing.view", "billing.edit", "trust.view", "intake.edit", "reports.view"],
  PARALEGAL: ["cases.edit", "recordings.view", "ai.use", "share.manage", "billing.view", "intake.edit"],
  STAFF: ["billing.view", "billing.edit", "intake.edit"],
};

export function can(role: string | undefined | null, perm: Permission): boolean {
  return !!role && (GRANTS[role as RoleKey]?.includes(perm) ?? false);
}

/** Roles a person may hand out: owners can make owners, admins can assign anything below owner. */
export function assignableRoles(myRole: string): RoleKey[] {
  if (can(myRole, "owners.manage")) return [...ROLE_KEYS];
  if (can(myRole, "team.manage")) return ROLE_KEYS.filter((r) => r !== "OWNER");
  return [];
}

/** Which permission a page path needs. Paths not listed are open to everyone in the firm. */
export const PAGE_PERMISSION: [prefix: string, perm: Permission][] = [
  ["/recordings", "recordings.view"],
  ["/recorder", "recordings.manage"],
  ["/billing", "billing.view"],
  ["/time", "billing.view"],
  ["/research", "ai.use"],
  ["/analytics", "ai.use"],
  ["/stats", "reports.view"],
  ["/settings", "settings.manage"],
  ["/admin", "settings.manage"], // also needs platform admin, checked on the page
];

export function pagePermission(path: string): Permission | undefined {
  if (path === "/settings/account") return undefined; // everyone manages their own account
  return PAGE_PERMISSION.find(([p]) => path === p || path.startsWith(p + "/"))?.[1];
}
