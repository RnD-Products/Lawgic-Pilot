// Sample data used only by prisma/seed.ts to fill a fresh database for the demo firm.
// All people, firms and cases are fictional. Dates are day offsets from the day the seed runs
// (negative = in the past), so the demo never looks stale.

export type CaseStage = "Intake" | "Investigation" | "Pleadings" | "Discovery" | "Negotiation" | "Trial prep" | "Trial" | "Closed";

export const PRACTICE_AREAS = [
  "Personal injury", "Family law", "Criminal defense", "Immigration", "Employment",
  "Estate planning & probate", "Real estate", "Business & corporate", "Bankruptcy",
  "Intellectual property", "Civil litigation", "Tax",
] as const;

export const STAGES_BY_AREA: Record<string, CaseStage[]> = {
  default: ["Intake", "Investigation", "Pleadings", "Discovery", "Negotiation", "Trial prep", "Trial", "Closed"],
};

type Day = number; // days from today

export type Hearing = { date: Day; title: string; outcome?: string; summary?: string; nextDate?: Day; courtAsks?: string[] };
export type Doc = { name: string; type: string; uploaded: Day; size: string; tags: string[]; shared?: boolean };
export type Meeting = {
  date: Day; title: string; minutes: number; mode?: "in-person" | "online"; summary: string; keyFacts: string[]; actionItems: string[];
  clientUpdateDraft?: string; transcript?: { speaker: string; text: string }[];
};
export type Invoice = { number: string; amount: number; status: "Paid" | "Due" | "Draft"; due: Day; account?: "Trust"; description: string };
export type Event = { title: string; date: Day; kind: "hearing" | "deadline" | "meeting" };

export type Case = {
  id: string; title: string; number: string; area: string; client: string; clientEmail: string; clientPhone: string;
  court: string; judge: string; stage: CaseStage; opened: Day; closed?: Day;
  lead: string; status: "Active" | "On hold" | "Closed"; outcome?: "Won" | "Settled" | "Lost" | "Dismissed";
  hours: number; earlierFees?: number; share?: boolean;
  docs: Doc[]; meetings: Meeting[]; hearings: Hearing[]; events: Event[];
  updates: { date: Day; text: string; shared: boolean }[];
  tasks: { text: string; due: Day; done: boolean; owner: string; source?: "meeting" | "hearing" }[];
  invoices: Invoice[];
};

export const FIRM = {
  name: "Harper & Lane LLP", region: "California",
  areas: ["Personal injury", "Family law", "Employment", "Civil litigation", "Criminal defense", "Immigration", "Business & corporate", "Estate planning & probate", "Real estate"],
};

export const TEAM = [
  { name: "Alex Harper", role: "OWNER", title: "Managing Partner" },
  { name: "Jordan Lane", role: "LAWYER", title: "Partner" },
  { name: "Sam Ortiz", role: "LAWYER", title: "Senior Associate" },
  { name: "Morgan Reyes", role: "LAWYER", title: "Associate, Family Law" },
  { name: "Priya Shah", role: "PARALEGAL", title: "Senior Paralegal" },
  { name: "Elena Brooks", role: "STAFF", title: "Billing & Intake Coordinator" },
] as const;

const call = (who: string, lines: string[]) => lines.map((text, i) => ({ speaker: i % 2 === 0 ? who : "Client", text }));

export const CASES: Case[] = [
  {
    id: "c1", title: "Morgan v. Westfield Logistics", number: "CV-2026-04817", area: "Personal injury",
    client: "Dana Morgan", clientEmail: "dana.morgan@example.com", clientPhone: "(555) 010-4417",
    court: "Superior Court of California, Los Angeles", judge: "Hon. R. Alvarez", stage: "Discovery", opened: -280,
    lead: "Alex Harper", status: "Active", hours: 61.5, earlierFees: 7000, share: true,
    docs: [
      { name: "Complaint (filed).pdf", type: "Pleading", uploaded: -270, size: "1.2 MB", tags: ["pleading"], shared: true },
      { name: "Police report #88213.pdf", type: "Evidence", uploaded: -276, size: "640 KB", tags: ["evidence", "police"] },
      { name: "Medical records - St. Mary's.pdf", type: "Medical", uploaded: -250, size: "8.4 MB", tags: ["medical"] },
      { name: "Dashcam stills (truck 114).pdf", type: "Evidence", uploaded: -205, size: "3.1 MB", tags: ["evidence", "video"] },
      { name: "Defendant interrogatory responses.pdf", type: "Discovery", uploaded: -48, size: "910 KB", tags: ["discovery"] },
      { name: "Lost wages summary - employer letter.pdf", type: "Damages", uploaded: -30, size: "220 KB", tags: ["damages"], shared: true },
    ],
    meetings: [
      { date: -7, title: "Client update call", minutes: 34, mode: "online",
        summary: "Client reports continued physical therapy twice weekly; new MRI scheduled in three weeks. Discussed the defense's incomplete interrogatory answers and the plan to file a motion to compel. Client prefers not to settle below medical costs plus lost wages.",
        keyFacts: ["PT twice weekly since March", "MRI booked in 3 weeks", "Lost wages to date: $21,400", "Will not accept below meds + wages"],
        actionItems: ["Request updated PT records", "Send client MRI appointment reminder", "Finalize motion to compel draft"],
        clientUpdateDraft: "Thanks for speaking with us. We're asking the court to make the trucking company fully answer our questions, and we'll update your medical records after your MRI.",
        transcript: call("Alex Harper", ["How has therapy been going this month?", "Better, but my shoulder still locks up when I lift anything.", "That's important. Your MRI is in three weeks, right?", "Yes, on the 9th.", "Good. Their answers to our questions were incomplete, so we're filing a motion to compel.", "Okay. I just don't want to settle for less than my bills and the work I missed."]) },
      { date: -96, title: "Damages review", minutes: 52, mode: "in-person",
        summary: "Reviewed medical bills to date ($48,200) and wage loss documentation. Client confirmed she returned to work part-time. Agreed to obtain an economist's report before mediation.",
        keyFacts: ["Medical bills: $48,200", "Back at work part-time", "Mediation must finish before March 1"], actionItems: ["Retain economist", "Collect pay stubs for 2025"] },
      { date: -255, title: "Initial consultation", minutes: 61, mode: "in-person",
        summary: "Rear-end collision with a Westfield box truck on the I-5. Client was taken to St. Mary's by ambulance. Police report places fault on the truck driver. Signed contingency engagement.",
        keyFacts: ["Rear-ended by Westfield truck 114", "Ambulance to St. Mary's", "Police report: driver at fault"], actionItems: ["Send preservation letter for ELD and dashcam", "Request police report"] },
    ],
    hearings: [
      { date: -90, title: "Case management conference", outcome: "Trial date set",
        summary: "Court set trial for May 11 and ordered mediation to finish before March 1.", nextDate: 2, courtAsks: ["Complete mediation before March 1", "Exchange expert lists 60 days before trial"] },
      { date: -190, title: "Demurrer hearing", outcome: "Demurrer overruled", summary: "Defendant's demurrer to the negligence claim was overruled; answer due in 10 days.", courtAsks: ["Defendant to answer within 10 days"] },
    ],
    events: [
      { title: "Motion to compel hearing", date: 2, kind: "hearing" },
      { title: "Mediation with Judge (Ret.) Simmons", date: 41, kind: "meeting" },
      { title: "Expert disclosure deadline", date: 58, kind: "deadline" },
    ],
    updates: [
      { date: -6, text: "We spoke with you about your recovery and the next steps. We're asking the court to require the other side to fully answer our questions.", shared: true },
      { date: -89, text: "The court set the trial date for May 11. Mediation must happen before March 1.", shared: true },
      { date: -189, text: "Good news: the judge rejected the trucking company's attempt to dismiss your negligence claim.", shared: true },
    ],
    tasks: [
      { text: "File motion to compel", due: -2, done: false, owner: "Alex Harper" },
      { text: "Request updated PT records", due: 3, done: false, owner: "Priya Shah", source: "meeting" },
      { text: "Send client MRI appointment reminder", due: 15, done: false, owner: "Elena Brooks", source: "meeting" },
      { text: "Retain economist for wage-loss report", due: 10, done: false, owner: "Alex Harper", source: "meeting" },
      { text: "Serve second set of interrogatories", due: -32, done: true, owner: "Priya Shah" },
      { text: "Send preservation letter for ELD and dashcam", due: -250, done: true, owner: "Priya Shah", source: "meeting" },
    ],
    invoices: [
      { number: "INV-1042", amount: 6400, status: "Due", due: 11, description: "Discovery: interrogatories and motion to compel" },
      { number: "INV-1031", amount: 5000, status: "Paid", due: -48, description: "Pleadings and demurrer opposition" },
    ],
  },
  {
    id: "c2", title: "In re Marriage of Chen", number: "FL-2026-01193", area: "Family law",
    client: "Lily Chen", clientEmail: "lily.chen@example.com", clientPhone: "(555) 011-2093",
    court: "Family Court, Orange County", judge: "Hon. M. Brooks", stage: "Negotiation", opened: -230,
    lead: "Morgan Reyes", status: "Active", hours: 32, earlierFees: 6600, share: true,
    docs: [
      { name: "Petition for dissolution.pdf", type: "Pleading", uploaded: -228, size: "380 KB", tags: ["pleading"], shared: true },
      { name: "Schedule of assets and debts.pdf", type: "Financial", uploaded: -150, size: "260 KB", tags: ["disclosure"] },
      { name: "Income & expense declaration.pdf", type: "Financial", uploaded: -148, size: "310 KB", tags: ["disclosure"] },
      { name: "Home appraisal - Irvine.pdf", type: "Evidence", uploaded: -60, size: "2.2 MB", tags: ["property"] },
    ],
    meetings: [
      { date: -12, title: "Mediation prep", minutes: 45, mode: "online",
        summary: "Prepared for mediation. Client wants to keep the Irvine home and is willing to trade her share of the brokerage account. Custody schedule: 2-2-3 rotation is acceptable to both parents.",
        keyFacts: ["Wants to keep the Irvine home", "Will trade brokerage account share", "2-2-3 custody rotation agreed in principle"],
        actionItems: ["Prepare asset division proposal", "Confirm mediator's fee split"],
        clientUpdateDraft: "We're ready for mediation. Our proposal keeps the house with you in exchange for the brokerage account." },
      { date: -140, title: "Financial disclosure review", minutes: 38, mode: "in-person",
        summary: "Went through preliminary disclosures. Spouse's bonus income is not reflected in his declaration; we'll request 2024–2025 W-2s.",
        keyFacts: ["Spouse's bonus not disclosed"], actionItems: ["Request spouse's W-2s"] },
    ],
    hearings: [
      { date: -120, title: "Request for temporary orders", outcome: "Temporary custody and support ordered",
        summary: "Court ordered joint legal custody, a 2-2-3 parenting schedule pending mediation, and temporary child support of $1,850/month.", nextDate: -1,
        courtAsks: ["Parties to attend mediation", "File updated income declarations"] },
    ],
    events: [
      { title: "Mediation session", date: 5, kind: "meeting" },
      { title: "Settlement conference", date: 47, kind: "hearing" },
    ],
    updates: [
      { date: -11, text: "Mediation is coming up. We'll present a proposal that keeps the house with you.", shared: true },
      { date: -119, text: "The judge approved temporary custody on a 2-2-3 schedule and temporary child support.", shared: true },
    ],
    tasks: [
      { text: "Prepare asset division proposal", due: 2, done: false, owner: "Morgan Reyes", source: "meeting" },
      { text: "Confirm mediator's fee split", due: -1, done: false, owner: "Elena Brooks", source: "meeting" },
      { text: "Request spouse's W-2s", due: -120, done: true, owner: "Priya Shah", source: "meeting" },
    ],
    invoices: [{ number: "INV-1035", amount: 3000, status: "Paid", due: -27, account: "Trust", description: "Retainer replenishment" }],
  },
  {
    id: "c3", title: "Ruiz v. Brightline Foods", number: "2:26-cv-03310", area: "Employment",
    client: "Marco Ruiz", clientEmail: "marco.ruiz@example.com", clientPhone: "(555) 012-8820",
    court: "U.S. District Court, C.D. Cal.", judge: "Hon. T. Nguyen", stage: "Pleadings", opened: -118,
    lead: "Sam Ortiz", status: "Active", hours: 24, share: true,
    docs: [
      { name: "Complaint - retaliation and wage claims.pdf", type: "Pleading", uploaded: -110, size: "540 KB", tags: ["pleading"], shared: true },
      { name: "Termination letter.pdf", type: "Evidence", uploaded: -116, size: "90 KB", tags: ["evidence"] },
      { name: "Pay stubs 2025-2026.pdf", type: "Evidence", uploaded: -115, size: "1.4 MB", tags: ["wages"] },
      { name: "Motion to dismiss (defendant).pdf", type: "Pleading", uploaded: -40, size: "610 KB", tags: ["motion"] },
    ],
    meetings: [
      { date: -117, title: "Intake interview", minutes: 48, mode: "in-person",
        summary: "Client was terminated 11 days after emailing HR about unpaid overtime. Has emails, pay stubs and a coworker witness. Signed contingency agreement.",
        keyFacts: ["Fired 11 days after overtime complaint", "Has HR emails and pay stubs", "Coworker witness: L. Ortega"], actionItems: ["Send litigation hold letter", "Draft complaint"] },
    ],
    hearings: [{ date: -60, title: "Scheduling conference", outcome: "Scheduling order issued", summary: "Court set the pleading-motion schedule and a discovery plan; early mediation encouraged.", courtAsks: ["Rule 26(f) report within 14 days", "Consider early mediation"] }],
    events: [
      { title: "Opposition to motion to dismiss due", date: 4, kind: "deadline" },
      { title: "Hearing on motion to dismiss", date: 18, kind: "hearing" },
    ],
    updates: [{ date: -39, text: "Brightline asked the court to dismiss the case. That's common; we'll file our response before the deadline.", shared: true }],
    tasks: [
      { text: "Draft opposition to motion to dismiss", due: 3, done: false, owner: "Sam Ortiz" },
      { text: "Interview coworker witness L. Ortega", due: 9, done: false, owner: "Priya Shah" },
      { text: "Send litigation hold letter", due: -112, done: true, owner: "Sam Ortiz", source: "meeting" },
    ],
    invoices: [
      { number: "INV-1039", amount: 4200, status: "Due", due: -12, description: "Complaint drafting and filing" },
      { number: "INV-1028", amount: 3000, status: "Paid", due: -80, description: "Initial case evaluation" },
    ],
  },
  {
    id: "c4", title: "People v. Marcus Bell", number: "BA-512077", area: "Criminal defense",
    client: "Marcus Bell", clientEmail: "m.bell@example.com", clientPhone: "(555) 013-3391",
    court: "Superior Court of California, Los Angeles", judge: "Hon. P. Kim", stage: "Trial prep", opened: -160,
    lead: "Alex Harper", status: "Active", hours: 48, earlierFees: 9000, share: true,
    docs: [
      { name: "Felony complaint.pdf", type: "Pleading", uploaded: -158, size: "220 KB", tags: ["charging"] },
      { name: "Body-cam log - Officer Diaz.pdf", type: "Discovery", uploaded: -100, size: "1.9 MB", tags: ["discovery", "video"] },
      { name: "Motion to suppress.pdf", type: "Motion", uploaded: -70, size: "480 KB", tags: ["motion"] },
      { name: "Alibi witness statements.pdf", type: "Evidence", uploaded: -35, size: "350 KB", tags: ["witness"] },
    ],
    meetings: [
      { date: -20, title: "Trial strategy meeting", minutes: 66, mode: "in-person",
        summary: "Reviewed the suppression ruling and the remaining evidence. Client will not testify. Two alibi witnesses confirmed availability for trial.",
        keyFacts: ["Client will not testify", "Two alibi witnesses available", "ID evidence relies on one eyewitness"],
        actionItems: ["Subpoena alibi witnesses", "Retain eyewitness ID expert"] },
    ],
    hearings: [
      { date: -45, title: "Motion to suppress", outcome: "Granted in part",
        summary: "Court suppressed the statements taken before Miranda warnings; physical evidence remains admissible.", nextDate: 26,
        courtAsks: ["Prosecution to disclose eyewitness lineup procedure", "Witness lists due 10 days before trial"] },
      { date: -150, title: "Arraignment", outcome: "Not guilty plea entered", summary: "Client pleaded not guilty; released on own recognizance." },
    ],
    events: [
      { title: "Witness lists due", date: 16, kind: "deadline" },
      { title: "Jury trial (day 1)", date: 26, kind: "hearing" },
    ],
    updates: [{ date: -44, text: "The judge agreed that the statements you made before being read your rights can't be used at trial.", shared: true }],
    tasks: [
      { text: "Subpoena alibi witnesses", due: 6, done: false, owner: "Priya Shah", source: "meeting" },
      { text: "Retain eyewitness ID expert", due: -3, done: false, owner: "Alex Harper", source: "meeting" },
      { text: "Draft motions in limine", due: 14, done: false, owner: "Alex Harper" },
      { text: "File motion to suppress", due: -72, done: true, owner: "Alex Harper" },
    ],
    invoices: [{ number: "INV-1044", amount: 7500, status: "Due", due: 20, account: "Trust", description: "Trial retainer" }],
  },
  {
    id: "c5", title: "Matter of Sofia Ramirez (asylum)", number: "A-208-114-552", area: "Immigration",
    client: "Sofia Ramirez", clientEmail: "sofia.r@example.com", clientPhone: "(555) 014-6612",
    court: "Immigration Court, Los Angeles (EOIR)", judge: "IJ C. Whitfield", stage: "Investigation", opened: -95,
    lead: "Jordan Lane", status: "Active", hours: 19, share: true,
    docs: [
      { name: "Form I-589 (filed).pdf", type: "Application", uploaded: -80, size: "1.1 MB", tags: ["application"], shared: true },
      { name: "Country conditions report.pdf", type: "Evidence", uploaded: -60, size: "4.6 MB", tags: ["evidence"] },
      { name: "Client declaration (draft).pdf", type: "Declaration", uploaded: -14, size: "300 KB", tags: ["declaration"] },
    ],
    meetings: [
      { date: -15, title: "Declaration review (with interpreter)", minutes: 90, mode: "in-person",
        summary: "Went through the declaration with a Spanish interpreter. Client added two dates of threats and the name of a witness who can provide a letter.",
        keyFacts: ["Two additional threat dates added", "Witness letter available from cousin"], actionItems: ["Revise declaration", "Request witness letter and ID copy"] },
    ],
    hearings: [{ date: -70, title: "Master calendar hearing", outcome: "Individual hearing scheduled", summary: "Pleadings taken; individual merits hearing set.", nextDate: 54, courtAsks: ["File supporting evidence 15 days before the merits hearing"] }],
    events: [
      { title: "Evidence filing deadline", date: 39, kind: "deadline" },
      { title: "Individual merits hearing", date: 54, kind: "hearing" },
    ],
    updates: [{ date: -69, text: "Your merits hearing has been scheduled. We'll prepare your declaration and evidence together.", shared: true }],
    tasks: [
      { text: "Revise declaration", due: 5, done: false, owner: "Jordan Lane", source: "meeting" },
      { text: "Request witness letter and ID copy", due: 8, done: false, owner: "Priya Shah", source: "meeting" },
      { text: "Translate birth certificate", due: -20, done: true, owner: "Elena Brooks" },
    ],
    invoices: [{ number: "INV-1037", amount: 2500, status: "Paid", due: -60, description: "Asylum application preparation" }],
  },
  {
    id: "c6", title: "Harbor Coffee Co. v. Summit Roasters", number: "30-2026-01338", area: "Business & corporate",
    client: "Harbor Coffee Co. (CEO Nina Alvarez)", clientEmail: "legal@harborcoffee.example.com", clientPhone: "(555) 015-7004",
    court: "Superior Court, Orange County", judge: "Hon. S. Lindqvist", stage: "Discovery", opened: -200,
    lead: "Jordan Lane", status: "Active", hours: 74, earlierFees: 14000,
    docs: [
      { name: "Supply agreement (2023).pdf", type: "Contract", uploaded: -198, size: "760 KB", tags: ["contract"] },
      { name: "Complaint - breach of contract.pdf", type: "Pleading", uploaded: -185, size: "420 KB", tags: ["pleading"] },
      { name: "Lost profits model.xlsx", type: "Damages", uploaded: -55, size: "180 KB", tags: ["damages"] },
      { name: "Deposition transcript - R. Dalton.pdf", type: "Discovery", uploaded: -18, size: "2.7 MB", tags: ["deposition"] },
    ],
    meetings: [
      { date: -25, title: "Deposition prep - CFO", minutes: 80, mode: "online",
        summary: "Prepared the CFO for deposition. Key risk: 2024 shortfall emails could suggest Harbor knew of supply issues before signing the amendment.",
        keyFacts: ["Deposition of CFO next week", "Risk: 2024 shortfall emails"], actionItems: ["Assemble exhibit binder", "Second prep session"] },
    ],
    hearings: [{ date: -100, title: "Motion to compel production", outcome: "Granted", summary: "Summit ordered to produce shipment logs within 30 days.", courtAsks: ["Summit to produce shipment logs in 30 days"] }],
    events: [{ title: "Deposition of Summit's VP Operations", date: 9, kind: "meeting" }, { title: "Discovery cut-off", date: 60, kind: "deadline" }],
    updates: [
      { date: -24, text: "Your CFO's deposition prep is complete. We'll do one more session the day before.", shared: true },
      { date: -99, text: "The court ordered Summit to hand over its shipment logs within 30 days.", shared: true },
    ],
    tasks: [
      { text: "Assemble exhibit binder for CFO deposition", due: 1, done: false, owner: "Priya Shah", source: "meeting" },
      { text: "Serve deposition notice on Summit VP Operations", due: -5, done: true, owner: "Jordan Lane" },
    ],
    invoices: [
      { number: "INV-1045", amount: 8800, status: "Due", due: 24, description: "Depositions (Dec)" },
      { number: "INV-1033", amount: 6200, status: "Paid", due: -40, description: "Discovery motions" },
    ],
  },
  {
    id: "c7", title: "Estate of Harold Whitman", number: "PR-2026-00871", area: "Estate planning & probate",
    client: "Ellen Whitman (executor)", clientEmail: "ellen.whitman@example.com", clientPhone: "(555) 016-2250",
    court: "Probate Court, Los Angeles", judge: "Hon. G. Fairbanks", stage: "Investigation", opened: -75,
    lead: "Jordan Lane", status: "Active", hours: 15,
    docs: [
      { name: "Last will and testament.pdf", type: "Estate", uploaded: -74, size: "190 KB", tags: ["will"] },
      { name: "Petition for probate.pdf", type: "Pleading", uploaded: -60, size: "330 KB", tags: ["pleading"] },
      { name: "Inventory and appraisal (draft).pdf", type: "Financial", uploaded: -9, size: "410 KB", tags: ["inventory"] },
    ],
    meetings: [{ date: -73, title: "Executor onboarding", minutes: 40, mode: "in-person", summary: "Reviewed the will, two bank accounts, the Pasadena house and a brokerage account. One beneficiary may contest.", keyFacts: ["Estate value ≈ $2.1M", "Possible contest by stepson"], actionItems: ["Order death certificates", "Notify beneficiaries"] }],
    hearings: [{ date: -30, title: "Petition for probate", outcome: "Letters testamentary issued", summary: "Ellen Whitman appointed executor with full IAEA authority.", courtAsks: ["File inventory and appraisal within 4 months"] }],
    events: [{ title: "Creditor claim period ends", date: 92, kind: "deadline" }, { title: "Inventory due", date: 35, kind: "deadline" }],
    updates: [{ date: -29, text: "You've been officially appointed executor. Next, we'll inventory the estate's assets.", shared: true }],
    tasks: [{ text: "Finalize inventory and appraisal", due: 20, done: false, owner: "Priya Shah" }, { text: "Notify beneficiaries", due: -55, done: true, owner: "Elena Brooks", source: "meeting" }],
    invoices: [{ number: "INV-1040", amount: 3500, status: "Paid", due: -20, description: "Probate petition" }],
  },
  {
    id: "c8", title: "Kim v. Lakeside Property Group", number: "—", area: "Real estate",
    client: "Daniel Kim", clientEmail: "daniel.kim@example.com", clientPhone: "(555) 017-3080",
    court: "Superior Court, Los Angeles", judge: "Not assigned", stage: "Intake", opened: -9,
    lead: "Sam Ortiz", status: "Active", hours: 3.5,
    docs: [
      { name: "Lease agreement.pdf", type: "Contract", uploaded: -9, size: "520 KB", tags: ["lease"] },
      { name: "Photos - water damage.pdf", type: "Evidence", uploaded: -8, size: "6.3 MB", tags: ["photos"] },
    ],
    meetings: [{ date: -9, title: "Consultation", minutes: 30, mode: "online", summary: "Tenant's unit has had an unrepaired roof leak for 5 months; mold reported. Landlord withheld the deposit on move-out.", keyFacts: ["Leak unrepaired 5 months", "Deposit of $4,200 withheld"], actionItems: ["Send demand letter for deposit", "Run conflict check on Lakeside"] }],
    hearings: [], events: [{ title: "Demand letter response deadline", date: 21, kind: "deadline" }],
    updates: [{ date: -7, text: "We've reviewed your lease and photos. Next, we'll send Lakeside a formal demand for your deposit.", shared: true }],
    tasks: [{ text: "Send demand letter for deposit", due: 1, done: false, owner: "Sam Ortiz", source: "meeting" }, { text: "Run conflict check on Lakeside", due: -8, done: true, owner: "Elena Brooks", source: "meeting" }],
    invoices: [{ number: "INV-1046", amount: 350, status: "Due", due: 14, description: "Initial consultation and demand letter" }],
  },
  {
    id: "c9", title: "Thompson v. Valley Medical Center", number: "CV-2025-09922", area: "Personal injury",
    client: "Rebecca Thompson", clientEmail: "r.thompson@example.com", clientPhone: "(555) 018-4471",
    court: "Superior Court of California, Los Angeles", judge: "Hon. R. Alvarez", stage: "Trial prep", opened: -420,
    lead: "Alex Harper", status: "Active", hours: 138, earlierFees: 26000,
    docs: [
      { name: "Expert report - Dr. Lin (surgery).pdf", type: "Expert", uploaded: -60, size: "2.4 MB", tags: ["expert"] },
      { name: "Hospital chart excerpts.pdf", type: "Medical", uploaded: -380, size: "9.8 MB", tags: ["medical"] },
      { name: "Joint exhibit list.pdf", type: "Trial", uploaded: -6, size: "240 KB", tags: ["trial"] },
    ],
    meetings: [{ date: -4, title: "Trial prep - client testimony", minutes: 75, mode: "in-person", summary: "Walked through direct examination. Client is credible and consistent; needs to slow down when describing the second surgery.", keyFacts: ["Second surgery not consented in writing", "Strong, consistent testimony"], actionItems: ["Mock cross-examination session", "Prepare demonstratives"] }],
    hearings: [{ date: -14, title: "Final status conference", outcome: "Trial confirmed", summary: "Trial confirmed; motions in limine to be heard on the first day.", nextDate: 33, courtAsks: ["Joint exhibit list 7 days before trial", "Jury instructions on first day"] }],
    events: [{ title: "Jury trial (day 1)", date: 33, kind: "hearing" }, { title: "Joint exhibit list due", date: 26, kind: "deadline" }],
    updates: [{ date: -13, text: "Your trial date is confirmed. We'll meet twice more to prepare your testimony.", shared: true }],
    tasks: [{ text: "Mock cross-examination session", due: 12, done: false, owner: "Alex Harper", source: "meeting" }, { text: "Prepare demonstratives", due: 20, done: false, owner: "Priya Shah", source: "meeting" }, { text: "Serve trial subpoenas", due: -1, done: false, owner: "Priya Shah" }],
    invoices: [{ number: "INV-1043", amount: 12000, status: "Draft", due: 30, description: "Trial preparation (costs advanced)" }],
  },
  {
    id: "c10", title: "Ng v. Pacific Rim Staffing", number: "2:25-cv-08817", area: "Employment",
    client: "Kevin Ng", clientEmail: "kevin.ng@example.com", clientPhone: "(555) 019-1208",
    court: "U.S. District Court, C.D. Cal.", judge: "Hon. D. Okafor", stage: "Negotiation", opened: -300,
    lead: "Sam Ortiz", status: "On hold", hours: 41, earlierFees: 8000,
    docs: [{ name: "Class action complaint.pdf", type: "Pleading", uploaded: -295, size: "880 KB", tags: ["pleading", "class"] }, { name: "Timekeeping data export.csv", type: "Evidence", uploaded: -130, size: "3.5 MB", tags: ["data"] }],
    meetings: [{ date: -35, title: "Settlement authority call", minutes: 28, mode: "online", summary: "Client authorized a class settlement floor of $1.2M. Case on hold while the defendant's insurer reviews coverage.", keyFacts: ["Settlement floor $1.2M", "Insurer reviewing coverage"], actionItems: ["Follow up with defense counsel in 30 days"] }],
    hearings: [{ date: -60, title: "Status conference", outcome: "Stay for mediation", summary: "Court stayed the case 90 days for private mediation.", nextDate: 30 }],
    events: [{ title: "Stay ends / status report due", date: 30, kind: "deadline" }],
    updates: [{ date: -59, text: "The case is paused for 90 days while both sides try private mediation. We'll keep you posted.", shared: true }],
    tasks: [{ text: "Follow up with defense counsel", due: -5, done: false, owner: "Sam Ortiz", source: "meeting" }, { text: "Update damages model with 2026 payroll data", due: 12, done: false, owner: "Priya Shah" }],
    invoices: [],
  },
  {
    id: "c11", title: "In re Marriage of Foster", number: "FL-2026-02261", area: "Family law",
    client: "Jasmine Foster", clientEmail: "jasmine.foster@example.com", clientPhone: "(555) 010-9934",
    court: "Family Court, Los Angeles", judge: "Hon. M. Brooks", stage: "Discovery", opened: -130,
    lead: "Morgan Reyes", status: "Active", hours: 27, earlierFees: 4500,
    docs: [{ name: "Response to petition.pdf", type: "Pleading", uploaded: -120, size: "290 KB", tags: ["pleading"] }, { name: "Business valuation engagement.pdf", type: "Financial", uploaded: -45, size: "200 KB", tags: ["valuation"] }],
    meetings: [{ date: -40, title: "Strategy call", minutes: 33, mode: "online", summary: "Spouse owns a landscaping business; we'll retain a forensic accountant to value it. Client wants primary custody during the school year.", keyFacts: ["Spouse's business needs valuation", "Client seeks primary school-year custody"], actionItems: ["Retain forensic accountant"] }],
    hearings: [{ date: -85, title: "Request for order: temporary custody", outcome: "Custody evaluation ordered", summary: "Court kept the current schedule in place and ordered a child custody evaluation.", nextDate: 13, courtAsks: ["Both parents to complete custody evaluation", "Exchange school records"] }],
    events: [{ title: "Custody evaluation interview", date: 13, kind: "meeting" }],
    updates: [{ date: -38, text: "We're bringing in an accountant to value the business fairly.", shared: true }],
    tasks: [{ text: "Retain forensic accountant", due: -10, done: true, owner: "Morgan Reyes", source: "meeting" }, { text: "Serve requests for production", due: 7, done: false, owner: "Priya Shah" }],
    invoices: [{ number: "INV-1041", amount: 2800, status: "Due", due: -4, description: "Discovery and valuation coordination" }],
  },
  {
    id: "c12", title: "Delgado v. City of Pasadena", number: "—", area: "Civil litigation",
    client: "Luis Delgado", clientEmail: "luis.delgado@example.com", clientPhone: "(555) 011-5523",
    court: "Superior Court, Los Angeles", judge: "Not assigned", stage: "Intake", opened: -16,
    lead: "Jordan Lane", status: "Active", hours: 4,
    docs: [{ name: "Government claim form (draft).pdf", type: "Claim", uploaded: -12, size: "150 KB", tags: ["claim"] }],
    meetings: [{ date: -16, title: "Consultation", minutes: 35, mode: "in-person", summary: "Bicycle crash caused by an unmarked trench on a city street. Government claim must be filed within 6 months of the incident.", keyFacts: ["Incident 7 weeks ago", "6-month government claim deadline"], actionItems: ["File government claim", "Photograph the site"] }],
    hearings: [], events: [{ title: "Government claim deadline", date: 120, kind: "deadline" }, { title: "Site inspection with engineer", date: 6, kind: "meeting" }],
    updates: [{ date: -10, text: "We photographed the trench and are preparing the claim to the City. You don't need to do anything right now.", shared: true }], tasks: [{ text: "File government claim", due: 10, done: false, owner: "Jordan Lane", source: "meeting" }, { text: "Photograph the site", due: -12, done: true, owner: "Priya Shah", source: "meeting" }],
    invoices: [{ number: "INV-1047", amount: 500, status: "Draft", due: 20, description: "Costs advanced: engineer site inspection" }],
  },
  // Closed matters (spread over the past year for the statistics)
  {
    id: "c13", title: "Patel v. Coastline Realty", number: "CV-2025-11902", area: "Civil litigation",
    client: "Anil Patel", clientEmail: "anil.patel@example.com", clientPhone: "(555) 012-0071",
    court: "Superior Court, San Diego", judge: "Hon. K. Wallace", stage: "Closed", opened: -540, closed: -150,
    lead: "Jordan Lane", status: "Closed", outcome: "Settled", hours: 70, earlierFees: 21000,
    docs: [{ name: "Settlement agreement (signed).pdf", type: "Agreement", uploaded: -152, size: "410 KB", tags: ["settlement"], shared: true }],
    meetings: [{ date: -175, title: "Settlement authority meeting", minutes: 42, mode: "in-person", summary: "Client authorized settlement at or above $175,000 given the risk on the disclosure claim.", keyFacts: ["Settlement floor $175,000"], actionItems: ["Prepare settlement conference brief"] }], hearings: [{ date: -160, title: "Mandatory settlement conference", outcome: "Settled", summary: "Case settled for $185,000; dismissal with prejudice to follow." }],
    events: [], updates: [{ date: -150, text: "Your case has settled. The payment arrives within 30 days.", shared: true }],
    tasks: [{ text: "Prepare settlement conference brief", due: -165, done: true, owner: "Jordan Lane", source: "meeting" }, { text: "Confirm dismissal with prejudice filed", due: -140, done: true, owner: "Priya Shah" }], invoices: [],
  },
  {
    id: "c14", title: "Okafor v. Metro Transit", number: "CV-2025-07741", area: "Personal injury",
    client: "Grace Okafor", clientEmail: "grace.okafor@example.com", clientPhone: "(555) 013-7716",
    court: "Superior Court, Los Angeles", judge: "Hon. P. Kim", stage: "Closed", opened: -680, closed: -210,
    lead: "Alex Harper", status: "Closed", outcome: "Won", hours: 112, earlierFees: 34000,
    docs: [{ name: "Judgment on jury verdict.pdf", type: "Order", uploaded: -210, size: "180 KB", tags: ["judgment"], shared: true }],
    meetings: [{ date: -240, title: "Pre-trial client meeting", minutes: 58, mode: "in-person", summary: "Final review of testimony and the bus operator's training records. Client ready for trial.", keyFacts: ["Operator skipped required training", "Client testimony consistent"], actionItems: ["Finalize trial exhibits"] }], hearings: [{ date: -215, title: "Jury trial verdict", outcome: "Verdict for plaintiff", summary: "Jury awarded $640,000 including future medical costs." }],
    events: [], updates: [{ date: -214, text: "The jury ruled in your favor and awarded $640,000.", shared: true }], tasks: [{ text: "Finalize trial exhibits", due: -225, done: true, owner: "Priya Shah", source: "meeting" }, { text: "Collect judgment and close trust ledger", due: -180, done: true, owner: "Elena Brooks" }], invoices: [],
  },
  {
    id: "c15", title: "Hale v. Summit Retail", number: "CV-2025-03311", area: "Employment",
    client: "Andre Hale", clientEmail: "andre.hale@example.com", clientPhone: "(555) 014-2258",
    court: "Superior Court, Orange County", judge: "Hon. S. Lindqvist", stage: "Closed", opened: -470, closed: -75,
    lead: "Sam Ortiz", status: "Closed", outcome: "Won", hours: 66, earlierFees: 18500,
    docs: [{ name: "Order denying motion to compel arbitration.pdf", type: "Order", uploaded: -300, size: "220 KB", tags: ["order"] }],
    meetings: [{ date: -95, title: "Trial prep", minutes: 47, mode: "online", summary: "Reviewed timeline of complaints and termination; prepared the client for cross-examination about performance reviews.", keyFacts: ["Two positive reviews before complaint"], actionItems: ["Prepare damages summary"] }], hearings: [{ date: -80, title: "Bench trial ruling", outcome: "Judgment for plaintiff", summary: "Court awarded back pay and penalties of $96,000." }],
    events: [], updates: [{ date: -79, text: "The court ruled in your favor and awarded back pay and penalties.", shared: true }], tasks: [{ text: "Prepare damages summary", due: -88, done: true, owner: "Sam Ortiz", source: "meeting" }, { text: "Send closing letter to client", due: -70, done: true, owner: "Elena Brooks" }], invoices: [],
  },
  {
    id: "c16", title: "People v. Jamal Carter", number: "BA-498230", area: "Criminal defense",
    client: "Jamal Carter", clientEmail: "j.carter@example.com", clientPhone: "(555) 015-0902",
    court: "Superior Court of California, Los Angeles", judge: "Hon. P. Kim", stage: "Closed", opened: -260, closed: -110,
    lead: "Alex Harper", status: "Closed", outcome: "Dismissed", hours: 29, earlierFees: 7500,
    docs: [{ name: "Order of dismissal.pdf", type: "Order", uploaded: -110, size: "90 KB", tags: ["order"] }],
    meetings: [{ date: -130, title: "Preliminary hearing prep", minutes: 39, mode: "in-person", summary: "Identified gaps in the officer's report and the missing chain of custody for the evidence.", keyFacts: ["Chain of custody missing"], actionItems: ["Subpoena evidence log"] }], hearings: [{ date: -110, title: "Preliminary hearing", outcome: "Case dismissed", summary: "Court found insufficient evidence and dismissed all counts." }],
    events: [], updates: [{ date: -109, text: "All charges were dismissed. We'll help you request that the arrest record be sealed.", shared: true }], tasks: [{ text: "Subpoena evidence log", due: -125, done: true, owner: "Priya Shah", source: "meeting" }, { text: "Request record sealing", due: -95, done: true, owner: "Alex Harper" }], invoices: [],
  },
  {
    id: "c17", title: "Brennan v. Northside Auto", number: "CV-2025-05518", area: "Business & corporate",
    client: "Brennan Supply LLC", clientEmail: "ops@brennansupply.example.com", clientPhone: "(555) 016-8843",
    court: "Superior Court, San Diego", judge: "Hon. K. Wallace", stage: "Closed", opened: -400, closed: -40,
    lead: "Jordan Lane", status: "Closed", outcome: "Lost", hours: 58, earlierFees: 15000,
    docs: [{ name: "Statement of decision.pdf", type: "Order", uploaded: -40, size: "310 KB", tags: ["order"] }],
    meetings: [{ date: -60, title: "Trial debrief and appeal options", minutes: 30, mode: "online", summary: "Discussed the ruling on the warranty disclaimer. Appeal is possible but costly; client decided not to appeal.", keyFacts: ["Client declined appeal"], actionItems: ["Send closing letter"] }], hearings: [{ date: -42, title: "Court trial", outcome: "Judgment for defendant", summary: "Court found the warranty disclaimer enforceable." }],
    events: [], updates: [{ date: -39, text: "The court ruled for Northside on the warranty issue. As discussed, we won't appeal, and your file is now closed.", shared: true }], tasks: [{ text: "Send closing letter", due: -35, done: true, owner: "Elena Brooks", source: "meeting" }], invoices: [],
  },
];
