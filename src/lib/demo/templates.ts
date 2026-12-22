// Demo data (front end only). Document templates and merge fields.
// Deterministic, so screens look the same on every load; every screen that shows it labels it "Demo".

/* ---------- Templates ---------- */

export type Template = { id: string; name: string; area: string; kind: "Letter" | "Pleading" | "Court form" | "Agreement"; body: string };
export const MERGE_FIELDS = ["firm.name", "lawyer.name", "client.name", "case.title", "case.number", "case.court", "case.judge", "case.nextDate", "today"] as const;

export const TEMPLATES: Template[] = [
  { id: "t1", name: "Engagement letter", area: "All", kind: "Agreement", body: "{{today}}\n\nDear {{client.name}},\n\nThank you for choosing {{firm.name}} to represent you in {{case.title}}. This letter confirms the scope of our engagement, our fees and how we will keep you informed.\n\nScope: representation in {{case.title}} before {{case.court}}.\n\nPlease sign below to confirm.\n\nSincerely,\n{{lawyer.name}}\n{{firm.name}}" },
  { id: "t2", name: "Letter of representation to insurer", area: "Personal injury", kind: "Letter", body: "{{today}}\n\nRe: {{case.title}}\nOur client: {{client.name}}\n\nPlease be advised that {{firm.name}} represents {{client.name}} in connection with the above matter. Direct all further communication to this office and preserve all evidence, including vehicle data and driver logs.\n\n{{lawyer.name}}" },
  { id: "t3", name: "Demand letter", area: "Personal injury", kind: "Letter", body: "{{today}}\n\nRe: {{case.title}} — settlement demand\n\nOn behalf of {{client.name}}, we demand compensation for the injuries and losses described in the enclosed records. Please respond within 30 days.\n\n{{lawyer.name}}\n{{firm.name}}" },
  { id: "t4", name: "Proof of service (sample court form)", area: "All", kind: "Court form", body: "PROOF OF SERVICE\n\nCase: {{case.title}}   Case no.: {{case.number}}\nCourt: {{case.court}}\n\nI served the documents listed below on the parties in this action on {{today}}.\n\nSigned: {{lawyer.name}}, {{firm.name}}" },
  { id: "t5", name: "Notice of hearing", area: "All", kind: "Pleading", body: "NOTICE OF HEARING\n\n{{case.title}}, Case no. {{case.number}}\n\nPLEASE TAKE NOTICE that a hearing is set for {{case.nextDate}} before {{case.judge}} in {{case.court}}.\n\nDated: {{today}}\n{{lawyer.name}}, attorney for {{client.name}}" },
  { id: "t6", name: "Request for financial disclosures", area: "Family law", kind: "Letter", body: "{{today}}\n\nRe: {{case.title}}\n\nPlease provide complete financial disclosures, including tax returns for the last three years and current pay statements, within 30 days.\n\n{{lawyer.name}}\n{{firm.name}}" },
  { id: "t7", name: "Parenting plan (sample form)", area: "Family law", kind: "Court form", body: "PARENTING PLAN\n\n{{case.title}} — {{case.court}}\n\nRegular schedule: ______\nHolidays: ______\nExchanges: ______\n\nPrepared {{today}} by {{lawyer.name}} for {{client.name}}." },
  { id: "t8", name: "Litigation hold letter", area: "Employment", kind: "Letter", body: "{{today}}\n\nRe: {{case.title}}\n\nOn behalf of {{client.name}}, we request that you preserve all records, emails and timekeeping data relating to our client's employment.\n\n{{lawyer.name}}" },
  { id: "t9", name: "Notice of appearance (criminal)", area: "Criminal defense", kind: "Pleading", body: "NOTICE OF APPEARANCE\n\n{{case.title}}, Case no. {{case.number}}\n{{case.court}}\n\nPLEASE TAKE NOTICE that {{lawyer.name}} of {{firm.name}} appears as counsel of record for defendant {{client.name}}.\n\nDated: {{today}}\n\n______________________\n{{lawyer.name}}" },
  { id: "t10", name: "Client declaration cover letter (immigration)", area: "Immigration", kind: "Letter", body: "{{today}}\n\nRe: {{case.title}} ({{case.number}})\n\nEnclosed please find the declaration of {{client.name}} and supporting exhibits in advance of the hearing set for {{case.nextDate}} before {{case.judge}}.\n\nRespectfully,\n{{lawyer.name}}\n{{firm.name}}" },
  { id: "t11", name: "Notice to creditors (probate)", area: "Estate planning & probate", kind: "Court form", body: "NOTICE TO CREDITORS\n\n{{case.title}} — {{case.court}}, Case no. {{case.number}}\n\nAll persons having claims against the decedent must file them with the court and mail a copy to the executor within the later of four months from the issuance of letters or 60 days from the date of this notice.\n\nAttorney for executor: {{lawyer.name}}, {{firm.name}}" },
  { id: "t12", name: "Security deposit demand letter", area: "Real estate", kind: "Letter", body: "{{today}}\n\nRe: Security deposit of {{client.name}}\n\nCalifornia law requires a landlord to return the deposit, or an itemized statement of deductions, within 21 days of move-out. That deadline has passed. Please return the full deposit within 10 days to avoid a claim for up to twice the deposit in statutory damages.\n\nSincerely,\n{{lawyer.name}}\n{{firm.name}}" },
];

export function fillTemplate(body: string, values: Record<string, string>) {
  return body.replace(/\{\{([a-zA-Z.]+)\}\}/g, (_, k: string) => values[k] || `[${k}]`);
}
