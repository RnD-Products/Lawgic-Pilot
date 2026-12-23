// Demo data (front end only). Client intake forms, sample submissions and the conflict check.
// Deterministic, so screens look the same on every load; every screen that shows it labels it "Demo".
import { daysFromToday } from "../format";
import { splitParties } from "./text";

/* ---------- Intake ---------- */

export type IntakeField = { id: string; label: string; type: "text" | "email" | "phone" | "date" | "textarea" | "select"; required: boolean; options?: string[] };
export const INTAKE_FIELDS: Record<string, IntakeField[]> = {
  "Personal injury": [
    { id: "name", label: "Full name", type: "text", required: true }, { id: "email", label: "Email", type: "email", required: true },
    { id: "phone", label: "Phone", type: "phone", required: false }, { id: "date", label: "Date of incident", type: "date", required: true },
    { id: "other", label: "Other party or company involved", type: "text", required: true },
    { id: "injury", label: "Injuries and treatment so far", type: "textarea", required: true },
    { id: "insurance", label: "Has an insurer contacted you?", type: "select", required: false, options: ["No", "Yes, theirs", "Yes, mine"] },
  ],
  "Family law": [
    { id: "name", label: "Full name", type: "text", required: true }, { id: "email", label: "Email", type: "email", required: true },
    { id: "spouse", label: "Spouse / other parent's name", type: "text", required: true },
    { id: "children", label: "Children (names and ages)", type: "textarea", required: false },
    { id: "matter", label: "What do you need help with?", type: "select", required: true, options: ["Divorce", "Custody", "Support", "Other"] },
  ],
  default: [
    { id: "name", label: "Full name", type: "text", required: true }, { id: "email", label: "Email", type: "email", required: true },
    { id: "phone", label: "Phone", type: "phone", required: false }, { id: "other", label: "Other parties involved", type: "text", required: false },
    { id: "summary", label: "Briefly describe your situation", type: "textarea", required: true },
  ],
};

export type IntakeSubmission = {
  id: string; name: string; email: string; area: string; received: string; otherParty: string; summary: string;
  status: "New" | "Conflict check" | "Engagement sent" | "Signed" | "Converted" | "Declined";
  followUp?: string; // date to get back to this lead
  phone?: string; source?: string; caseId?: string;
};
export const SAMPLE_SUBMISSIONS: IntakeSubmission[] = [
  { id: "s1", name: "Leah Brooks", email: "leah.brooks@example.com", area: "Personal injury", received: daysFromToday(-1), otherParty: "Westfield Logistics", summary: "Rear-ended by a delivery truck on the freeway; neck and back pain, two weeks of physical therapy.", status: "New" },
  { id: "s2", name: "Omar Haddad", email: "omar.h@example.com", area: "Employment", received: daysFromToday(-2), otherParty: "Sunfield Packaging", summary: "Let go a month after reporting a safety issue in writing.", status: "New" },
  { id: "s3", name: "Grace Chen", email: "grace.c@example.com", area: "Family law", received: daysFromToday(-4), otherParty: "Daniel Chen", summary: "Wants to modify the custody schedule after a job change.", status: "Conflict check", followUp: daysFromToday(0) },
  { id: "s4", name: "Tom Alvarado", email: "t.alvarado@example.com", area: "Business & corporate", received: daysFromToday(-7), otherParty: "Brightline Foods", summary: "Supplier contract dispute over late deliveries.", status: "Engagement sent", followUp: daysFromToday(-1) },
  { id: "s5", name: "Priscilla Owens", email: "p.owens@example.com", area: "Estate planning & probate", received: daysFromToday(-3), otherParty: "—", summary: "Mother passed away without a will; house in Glendale and two bank accounts. Siblings disagree on selling.", status: "New" },
  { id: "s6", name: "Ivan Sokolov", email: "ivan.s@example.com", area: "Immigration", received: daysFromToday(-5), otherParty: "—", summary: "H-1B holder laid off; needs options to stay within the 60-day grace period.", status: "Engagement sent", followUp: daysFromToday(2) },
  { id: "s7", name: "Tasha Greene", email: "tasha.greene@example.com", area: "Criminal defense", received: daysFromToday(-9), otherParty: "People of the State of California", summary: "Arrested for DUI after a minor collision; arraignment in three weeks.", status: "Signed" },
  { id: "s8", name: "Ben Whitaker", email: "ben.w@example.com", area: "Real estate", received: daysFromToday(-12), otherParty: "Lakeside Property Group", summary: "Landlord kept the full security deposit with no itemized list.", status: "Declined" },
];

export type ConflictMatch = { name: string; against: string; relation: string; strength: "Exact" | "Strong" | "Possible"; caseTitle: string; caseId: string };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\b(inc|llc|llp|co|corp|the|ltd)\b/g, "").replace(/\s+/g, " ").trim();
function strength(a: string, b: string): ConflictMatch["strength"] | null {
  const x = norm(a), y = norm(b);
  if (!x || !y) return null;
  if (x === y) return "Exact";
  const xs = x.split(" "), ys = y.split(" ");
  const shared = xs.filter((w) => ys.includes(w) && w.length > 2).length;
  if (shared >= 2 || (shared === 1 && (xs.length === 1 || ys.length === 1))) return "Strong";
  if (shared === 1) return "Possible";
  return null;
}

export function conflictCheck(sub: IntakeSubmission, cases: { id: string; title: string; client: string }[]): ConflictMatch[] {
  const out: ConflictMatch[] = [];
  for (const c of cases) {
    const { first, second } = splitParties(c.title);
    const known = [{ who: c.client, relation: "Existing client" }, ...(second ? [{ who: second, relation: "Opposing party" }] : []), ...(first !== c.client ? [{ who: first, relation: "Party" }] : [])];
    for (const probe of [{ name: sub.name, as: "Prospective client" }, { name: sub.otherParty, as: "Other party" }]) {
      for (const k of known) {
        const s = strength(probe.name, k.who);
        if (s) out.push({ name: `${probe.name} (${probe.as})`, against: k.who, relation: k.relation, strength: s, caseTitle: c.title, caseId: c.id });
      }
    }
  }
  const order = { Exact: 0, Strong: 1, Possible: 2 };
  return out.sort((a, b) => order[a.strength] - order[b.strength]);
}
