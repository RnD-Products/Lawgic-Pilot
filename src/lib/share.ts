// Sections a lawyer can show on a client share link. Settings are stored per link in the database (ShareLink.sections).
export const SHARE_SECTIONS = [
  { key: "status", label: "Case status & stage tracker" },
  { key: "nextDate", label: "Next court date" },
  { key: "updates", label: "Plain-English updates" },
  { key: "stats", label: "Case statistics" },
  { key: "documents", label: "Shared documents" },
  { key: "invoices", label: "Invoices & online payment" },
] as const;
export type ShareKey = (typeof SHARE_SECTIONS)[number]["key"];
export const DEFAULT_SECTIONS: ShareKey[] = ["status", "nextDate", "updates", "invoices"];
