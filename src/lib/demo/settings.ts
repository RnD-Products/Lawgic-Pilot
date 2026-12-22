// Demo data (front end only). Settings: jurisdictions & language, security center and developer settings.
// Deterministic, so screens look the same on every load; every screen that shows it labels it "Demo".

/* ───────────── Settings: jurisdictions, security, developers ───────────── */
export const COUNTRIES = {
  US: { name: "United States", regions: ["California", "New York", "Texas", "Florida", "Illinois", "Washington"], currency: "USD", locale: "en-US", terms: { party: "Plaintiff / Defendant", lawyer: "Attorney", motion: "Motion", court: "Superior / District Court" } },
  UK: { name: "United Kingdom", regions: ["England & Wales", "Scotland", "Northern Ireland"], currency: "GBP", locale: "en-GB", terms: { party: "Claimant / Defendant", lawyer: "Solicitor / Barrister", motion: "Application", court: "County Court / High Court" } },
  CA: { name: "Canada", regions: ["Ontario", "British Columbia", "Alberta", "Quebec"], currency: "CAD", locale: "en-CA", terms: { party: "Plaintiff / Defendant", lawyer: "Lawyer (barrister & solicitor)", motion: "Motion", court: "Superior Court of Justice" } },
  AU: { name: "Australia", regions: ["New South Wales", "Victoria", "Queensland", "Western Australia"], currency: "AUD", locale: "en-AU", terms: { party: "Plaintiff / Defendant", lawyer: "Solicitor / Barrister", motion: "Interlocutory application", court: "District / Supreme Court" } },
} as const;
export type CountryCode = keyof typeof COUNTRIES;
export const LANGUAGES = [{ code: "en", name: "English", ready: true }, { code: "es", name: "Español", ready: false }, { code: "fr", name: "Français", ready: false }, { code: "zh", name: "中文", ready: false }, { code: "ar", name: "العربية", ready: false }];

export const SOC2_CONTROLS = [
  { area: "Access control", item: "Role-based permissions and least privilege", status: "done" },
  { area: "Access control", item: "Two-factor sign-in enforced for all members", status: "in_progress" },
  { area: "Encryption", item: "TLS for all traffic", status: "done" },
  { area: "Encryption", item: "Encryption at rest for database and files", status: "in_progress" },
  { area: "Monitoring", item: "Audit log of views, downloads and changes", status: "done" },
  { area: "Monitoring", item: "Alerting on unusual access", status: "todo" },
  { area: "Vendor management", item: "AI provider contract: no training on customer data", status: "done" },
  { area: "Business continuity", item: "Daily backups with tested restore", status: "todo" },
  { area: "Policies", item: "Security policy, incident response plan, staff training", status: "in_progress" },
  { area: "Audit", item: "Independent SOC 2 Type II audit", status: "todo" },
] as const;
export const RESIDENCY_REGIONS = ["United States (us-west)", "United States (us-east)", "European Union (Frankfurt)", "United Kingdom (London)", "Canada (Montreal)", "Australia (Sydney)"];
export const RETENTION = [
  { data: "Meeting recordings (audio)", options: ["90 days", "1 year", "7 years", "Keep until case closed + 1 year"], value: "1 year" },
  { data: "Transcripts & summaries", options: ["1 year", "7 years", "Keep until case closed + 7 years"], value: "Keep until case closed + 7 years" },
  { data: "Case documents", options: ["7 years", "10 years", "Keep until case closed + 7 years"], value: "Keep until case closed + 7 years" },
  { data: "Client share-link access logs", options: ["1 year", "3 years", "7 years"], value: "3 years" },
  { data: "Closed intake submissions", options: ["90 days", "1 year", "3 years"], value: "1 year" },
];

export const DEMO_API_KEYS = [
  { id: "key1", name: "Clio import script", prefix: "cd_demo_4f9a", created: "2026-11-02", lastUsed: "2 days ago", scopes: ["cases:read", "documents:read"] },
  { id: "key2", name: "Accounting sync", prefix: "cd_demo_b71c", created: "2026-12-01", lastUsed: "never", scopes: ["invoices:read"] },
];
export const WEBHOOK_EVENTS = ["case.created", "case.stage_changed", "hearing.created", "document.uploaded", "invoice.paid", "intake.submitted", "filing.accepted"];
export const DEMO_WEBHOOKS = [
  { id: "wh1", url: "https://hooks.example.com/lawgicpilot/billing", events: ["invoice.paid"], status: "Active", lastDelivery: "200 OK · 3 h ago" },
  { id: "wh2", url: "https://intranet.example.com/api/new-cases", events: ["case.created", "intake.submitted"], status: "Failing", lastDelivery: "502 · 1 day ago" },
];
export const INTEGRATIONS = [
  { name: "Google Calendar", cat: "Calendar", desc: "Two-way sync of hearings and deadlines.", status: "Available" },
  { name: "Microsoft Outlook", cat: "Calendar & email", desc: "File emails to cases; sync calendar.", status: "Available" },
  { name: "Gmail", cat: "Email", desc: "Save client emails to the case file.", status: "Available" },
  { name: "Dropbox", cat: "Storage", desc: "Link case folders and import documents.", status: "Available" },
  { name: "Google Drive", cat: "Storage", desc: "Import and link documents.", status: "Available" },
  { name: "DocuSign", cat: "E-signature", desc: "Send engagement letters and settlements for signature.", status: "Coming soon" },
  { name: "QuickBooks Online", cat: "Accounting", desc: "Push invoices and payments.", status: "Coming soon" },
  { name: "Zoom", cat: "Meetings", desc: "Let the notetaker join scheduled calls.", status: "Coming soon" },
  { name: "Microsoft Teams", cat: "Meetings", desc: "Notetaker for Teams meetings.", status: "Coming soon" },
  { name: "Slack", cat: "Notifications", desc: "Post new filings and deadlines to a channel.", status: "Available" },
  { name: "Clio (import)", cat: "Migration", desc: "Bring cases, contacts and documents across.", status: "Available" },
  { name: "Zapier", cat: "Automation", desc: "Connect Lawgic Pilot events to 5,000+ apps.", status: "Coming soon" },
];
