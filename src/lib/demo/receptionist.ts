// Demo data (front end only). AI receptionist: sample call/chat log, voices and the default script.
// Deterministic, so screens look the same on every load; every screen that shows it labels it "Demo".

/* ───────────── AI receptionist ───────────── */
export type ReceptionLog = {
  id: string; when: string; channel: "Call" | "Chat" | "SMS"; name: string; contact: string; duration: string; area: string;
  summary: string; score: number; otherParty: string; status: "Qualified" | "Needs review" | "Not a fit"; booked?: string; afterHours: boolean;
};
export const RECEPTION_LOG: ReceptionLog[] = [
  { id: "rl1", when: "Today 7:42 AM", channel: "Call", name: "Nadia Petrov", contact: "(555) 014-2281", duration: "6 min", area: "Personal injury", summary: "Slip and fall at a grocery store last week; ER visit, wrist fracture; store manager took a report.", score: 88, otherParty: "FreshWay Markets", status: "Qualified", booked: "Tomorrow 10:00 AM", afterHours: true },
  { id: "rl2", when: "Today 6:15 AM", channel: "Chat", name: "Carlos Mendes", contact: "carlos.m@example.com", duration: "4 min", area: "Employment", summary: "Fired two weeks after reporting unpaid overtime; has pay stubs and texts with manager.", score: 81, otherParty: "Brightline Foods", status: "Qualified", booked: "In 2 days, 2:30 PM", afterHours: true },
  { id: "rl3", when: "Yesterday 9:58 PM", channel: "Call", name: "Unknown caller", contact: "(555) 019-7730", duration: "1 min", area: "—", summary: "Asked for opening hours, hung up before giving details.", score: 12, otherParty: "", status: "Not a fit", afterHours: true },
  { id: "rl4", when: "Yesterday 4:20 PM", channel: "SMS", name: "Hannah Lee", contact: "(555) 012-4410", duration: "—", area: "Family law", summary: "Wants to modify child support after a job loss; current order from 2023.", score: 64, otherParty: "Daniel Lee", status: "Needs review", afterHours: false },
  { id: "rl5", when: "Yesterday 11:05 AM", channel: "Call", name: "Victor Huang", contact: "(555) 016-9021", duration: "9 min", area: "Business & corporate", summary: "Supplier breached a contract for packaging; around $180k in losses; wants a demand letter.", score: 73, otherParty: "Sunfield Packaging", status: "Needs review", afterHours: false },
  { id: "rl6", when: "2 days ago, 8:12 PM", channel: "Chat", name: "Ruth Adeyemi", contact: "ruth.a@example.com", duration: "3 min", area: "Immigration", summary: "Asking about an O-1 visa for a touring musician; firm handles asylum and family cases, not artist visas — referred out.", score: 30, otherParty: "", status: "Not a fit", afterHours: true },
  { id: "rl7", when: "3 days ago, 2:30 PM", channel: "Call", name: "Tasha Greene", contact: "(555) 018-2207", duration: "7 min", area: "Criminal defense", summary: "Arrested for DUI after a minor collision; arraignment in three weeks. Urgent: flagged for a lawyer.", score: 88, otherParty: "People of the State of California", status: "Qualified", booked: "Consultation booked", afterHours: false },
  { id: "rl8", when: "4 days ago, 10:12 AM", channel: "Chat", name: "Priscilla Owens", contact: "p.owens@example.com", duration: "5 min", area: "Estate planning & probate", summary: "Mother died without a will; siblings disagree about selling the family home.", score: 74, otherParty: "—", status: "Qualified", booked: "Consultation booked", afterHours: false },
  { id: "rl9", when: "5 days ago, 9:47 PM", channel: "SMS", name: "Ben Whitaker", contact: "(555) 011-7713", duration: "—", area: "Real estate", summary: "Deposit withheld by Lakeside Property Group. Conflict found: firm is already adverse to Lakeside for another client; review before replying.", score: 55, otherParty: "Lakeside Property Group", status: "Needs review", afterHours: true },
];
export const VOICES = ["Warm (female)", "Calm (male)", "Neutral", "Bright (female)"] as const;
export const DEFAULT_SCRIPT = `Greeting: "Thank you for calling {{firm.name}}. I'm the firm's virtual assistant. This call may be recorded so a lawyer can review it."

1. Ask for the caller's name and the best number or email to reach them.
2. Ask what happened, when, and who the other party is.
3. Run a conflict check on the other party before giving any details about the firm's clients.
4. If the matter fits our practice areas, offer the next open consultation slot.
5. Never give legal advice. If it sounds urgent (arrest, court date this week, injury), flag it for a lawyer right away.

Closing: "Thank you. A member of our team will confirm by text."`;
