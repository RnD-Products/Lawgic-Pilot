// Loads the full sample practice (prisma/sample-data.ts: 17 cases with clients, team, documents, meetings,
// hearings, tasks, calendar, invoices, client links and audit log) into any firm, and removes it again.
// Used by the demo seed, by new sign-ups (so no account starts empty) and by Settings → Sample data.
// No "server-only" import: prisma/seed.ts runs this outside Next.js.
import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { CASES, TEAM } from "../../prisma/sample-data";

/** Sample clients use this domain; it is how sample records are told apart from the firm's own. */
export const SAMPLE_CLIENT_DOMAIN = "@example.com";
const SAMPLE_TEAM_DOMAIN = "sample.lawgicpilot.test";
/** Sample team members look like active accounts but can never sign in: this is not a valid password hash. */
export const SAMPLE_PASSWORD_MARK = "sample$no-sign-in";

const at = (days: number, hour = 10) => { const d = new Date(); d.setHours(hour, 0, 0, 0); d.setDate(d.getDate() + days); return d; };
const STATUS = { Active: "ACTIVE", "On hold": "ON_HOLD", Closed: "CLOSED" } as const;
const OUTCOME = { Won: "WON", Settled: "SETTLED", Lost: "LOST", Dismissed: "DISMISSED" } as const;
const ALL_SECTIONS = ["status", "nextDate", "updates", "stats", "documents", "invoices"];

/** True when the firm already holds the sample cases. */
export async function hasSampleData(db: PrismaClient, firmId: string) {
  return (await db.case.count({ where: { firmId, client: { email: { endsWith: SAMPLE_CLIENT_DOMAIN } } } })) > 0;
}

/**
 * Adds the sample practice to a firm. The firm's owner (`ownerId`) takes the place of the sample lead lawyer;
 * the other sample team members are added as users without a password (they cannot sign in).
 * Does nothing if the firm already has the sample cases. Returns the number of cases added.
 */
export async function seedFirmSampleData(db: PrismaClient, firmId: string, ownerId: string, opts: { teamEmail?: (first: string) => string } = {}) {
  if (await hasSampleData(db, firmId)) return 0;
  const suffix = firmId.slice(-6).toLowerCase();
  const teamEmail = opts.teamEmail ?? ((first: string) => `${first}.${suffix}@${SAMPLE_TEAM_DOMAIN}`);

  const users = new Map<string, string>([[TEAM[0].name, ownerId]]);
  for (const p of TEAM.slice(1)) {
    const email = teamEmail(p.name.split(" ")[0].toLowerCase());
    const existing = await db.user.findUnique({ where: { email } });
    const user = existing?.firmId === firmId ? existing
      : await db.user.create({ data: { firmId, name: p.name, email: existing ? `${email}.${Date.now()}` : email, role: p.role, title: p.title, passwordHash: SAMPLE_PASSWORD_MARK, lastActiveAt: at(-(TEAM.indexOf(p) % 4)), createdAt: at(-690) } });
    users.set(p.name, user.id);
  }

  const taken = new Set((await db.invoice.findMany({ where: { firmId }, select: { number: true } })).map((i) => i.number));
  let invoiceNo = 900; // earlier invoices; listed ones are INV-1028 and up
  const nextNumber = (n?: string) => { let x = n; while (!x || taken.has(x)) x = `INV-${invoiceNo++}`; taken.add(x); return x; };
  const audit: { actor: string; action: string; entity: string; entityId: string; at: Date }[] = [];

  for (const c of CASES) {
    const client = await db.client.create({ data: { firmId, name: c.client, email: c.clientEmail, phone: c.clientPhone } });
    const leadId = users.get(c.lead) ?? ownerId;
    const row = await db.case.create({
      data: {
        firmId, clientId: client.id, leadId, title: c.title, number: c.number, practiceArea: c.area,
        court: c.court, judge: c.judge, stage: c.stage, status: STATUS[c.status], outcome: c.outcome ? OUTCOME[c.outcome] : null,
        hours: c.hours, openedAt: at(c.opened), closedAt: c.closed !== undefined ? at(c.closed) : null,
        documents: {
          create: c.docs.map((doc) => ({
            name: doc.name, docType: doc.type, tags: doc.tags, mimeType: doc.name.endsWith(".pdf") ? "application/pdf" : "application/octet-stream",
            storageKey: "", // sample files have no stored bytes
            sizeBytes: Math.round(parseFloat(doc.size) * (doc.size.includes("MB") ? 1e6 : 1e3)), createdAt: at(doc.uploaded, 14),
            sharedWithClient: doc.shared ?? false, uploadedById: leadId,
          })),
        },
        meetings: {
          create: c.meetings.map((m) => ({
            title: m.title, mode: m.mode ?? "in-person", durationSec: m.minutes * 60, consentGiven: true, consentAt: at(m.date, 11),
            consentNames: [c.lead, c.client], summary: m.summary, keyFacts: m.keyFacts, actionItems: m.actionItems,
            clientUpdateDraft: m.clientUpdateDraft ?? null,
            transcript: (m.transcript ?? sampleTranscript(c.lead, c.client, m)).map((s, i) => ({ ...s, start: i * 22, end: i * 22 + 20 })),
            summarySource: "sample", transcriptSource: "sample", state: "APPROVED", approvedById: leadId, createdAt: at(m.date, 11),
          })),
        },
        hearings: {
          create: c.hearings.map((h) => ({
            date: at(h.date, 9), title: h.title, outcome: h.outcome, summary: h.summary, courtAsks: h.courtAsks ?? [],
            nextDate: h.nextDate !== undefined ? at(h.nextDate, 9) : null, state: "APPROVED", source: "sample", createdAt: at(h.date, 16),
          })),
        },
        tasks: { create: c.tasks.map((t) => ({ text: t.text, dueAt: at(t.due, 17), done: t.done, ownerId: users.get(t.owner), source: t.source ?? "manual", createdAt: at(Math.min(t.due, 0) - 7) })) },
        updates: { create: c.updates.map((u) => ({ text: u.text, shared: u.shared, state: "APPROVED", createdAt: at(u.date, 15) })) },
        events: { create: c.events.map((e) => ({ title: e.title, startAt: at(e.date, e.kind === "deadline" ? 17 : 9), kind: e.kind })) },
      },
    });
    audit.push({ actor: leadId, action: "create", entity: "Case", entityId: row.id, at: at(c.opened) });
    for (const m of c.meetings) audit.push({ actor: leadId, action: "approve", entity: "Meeting", entityId: row.id, at: at(m.date, 12) });
    for (const h of c.hearings) audit.push({ actor: leadId, action: "approve", entity: "Hearing", entityId: row.id, at: at(h.date, 17) });

    // Listed invoices, then the earlier paid fees split into monthly invoices so billing history spans the year.
    for (const i of c.invoices) {
      const inv = await db.invoice.create({
        data: {
          firmId, number: nextNumber(i.number), caseId: row.id, clientId: client.id, amountCents: i.amount * 100, description: i.description,
          account: i.account === "Trust" ? "TRUST" : "OPERATING", status: i.status === "Paid" ? "PAID" : i.status === "Draft" ? "DRAFT" : "SENT",
          dueAt: at(i.due), paidAt: i.status === "Paid" ? at(i.due - 3) : null, provider: i.status === "Paid" ? "sample" : null, createdAt: at(i.due - 30),
        },
      });
      if (i.status === "Paid") audit.push({ actor: "system", action: "pay", entity: "Invoice", entityId: inv.id, at: at(i.due - 3) });
      // Trust-paid invoices were funded from the client's retainer: money in, then applied to the invoice.
      if (i.account === "Trust" && i.status === "Paid") {
        await db.trustEntry.createMany({ data: [
          { firmId, clientId: client.id, caseId: row.id, amountCents: i.amount * 100, kind: "deposit", memo: "Retainer received", createdAt: at(i.due - 20) },
          { firmId, clientId: client.id, caseId: row.id, amountCents: -i.amount * 100, kind: "applied", memo: `Applied to ${inv.number}`, invoiceId: inv.id, createdAt: at(i.due - 3) },
        ] });
      }
    }
    if (c.earlierFees) {
      const end = Math.min(c.closed ?? -20, -20);
      const parts = Math.min(3, Math.max(1, Math.round((end - c.opened) / 60)));
      for (let p = 0; p < parts; p++) {
        const due = Math.round(c.opened + ((end - c.opened) * (p + 1)) / parts);
        await db.invoice.create({
          data: {
            firmId, number: nextNumber(), caseId: row.id, clientId: client.id, amountCents: Math.round(c.earlierFees / parts / 50) * 5000,
            description: parts > 1 ? `Legal services (part ${p + 1} of ${parts})` : "Legal services", status: "PAID",
            dueAt: at(due), paidAt: at(due - 2), provider: "sample", createdAt: at(due - 30),
          },
        });
      }
    }

    // Every case has a live client link; open cases share everything, closed ones a shorter set.
    const link = await db.shareLink.create({
      data: {
        caseId: row.id, token: randomBytes(32).toString("base64url"), expiresAt: at(c.status === "Closed" ? 14 : 30), createdAt: at(-14),
        sections: c.share || c.status !== "Closed" ? ALL_SECTIONS : ["status", "updates", "documents"],
      },
    });
    audit.push({ actor: leadId, action: "share", entity: "ShareLink", entityId: link.id, at: at(-14) });
    // A short conversation on open cases, so the client messages panel is never empty in the demo.
    if (c.status !== "Closed") {
      const first = client.name.split(" ")[0];
      await db.clientMessage.createMany({ data: [
        { caseId: row.id, author: "firm", kind: "message", text: `Hi ${first}, your case page is live. You'll see every update and court date here.`, createdAt: at(-14), readAt: at(-13) },
        { caseId: row.id, author: "client", kind: "message", text: "Thank you. Is there anything you need from me before the next date?", createdAt: at(-6, 18), readAt: at(-6, 20) },
        { caseId: row.id, author: "firm", kind: "request", text: "Copies of any emails or letters you received about this matter", createdAt: at(-6, 20) },
        { caseId: row.id, author: "client", kind: "message", text: "I'll gather them this week.", createdAt: at(-1, 9) },
      ] });
    }
    audit.push({ actor: `share:${link.id}`, action: "view", entity: "Case", entityId: row.id, at: at(-2, 19) });
  }
  await db.auditLog.createMany({ data: audit.map((a) => ({ ...a, firmId })) });

  // Retainers still held in trust for a few open matters.
  const open = await db.case.findMany({ where: { firmId, status: "ACTIVE", client: { email: { endsWith: SAMPLE_CLIENT_DOMAIN } } }, take: 4, orderBy: { openedAt: "desc" } });
  await db.trustEntry.createMany({ data: open.map((c, n) => ({ firmId, clientId: c.clientId, caseId: c.id, amountCents: [500000, 250000, 150000, 300000][n], kind: "deposit", memo: "Retainer received", createdAt: at(-20 + n * 3) })) });

  // Prospective clients in the intake pipeline.
  const LEADS = [
    ["Leah Brooks", "Personal injury", "Westfield Logistics", "Rear-ended by a delivery truck on the freeway; neck and back pain, two weeks of physical therapy.", "New", -1, null, "Website form"],
    ["Omar Haddad", "Employment", "Sunfield Packaging", "Let go a month after reporting a safety issue in writing.", "New", -2, null, "Website form"],
    ["Grace Chen", "Family law", "Daniel Chen", "Wants to modify the custody schedule after a job change.", "Conflict check", -4, 0, "Referral"],
    ["Tom Alvarado", "Business & corporate", "Brightline Foods", "Supplier contract dispute over late deliveries.", "Engagement sent", -7, -1, "Phone"],
    ["Priscilla Owens", "Estate planning & probate", "", "Mother passed away without a will; house and two bank accounts. Siblings disagree on selling.", "New", -3, null, "Website form"],
    ["Ivan Sokolov", "Immigration", "", "H-1B holder laid off; needs options to stay within the 60-day grace period.", "Engagement sent", -5, 2, "Referral"],
    ["Tasha Greene", "Criminal defense", "People of the State of California", "Arrested for DUI after a minor collision; arraignment in three weeks.", "Signed", -9, null, "Phone"],
    ["Ben Whitaker", "Real estate", "Lakeside Property Group", "Landlord kept the full security deposit with no itemized list.", "Declined", -12, null, "Website form"],
  ] as const;
  await db.intakeLead.createMany({ data: LEADS.map(([name, practiceArea, otherParty, matter, status, received, follow, source]) => ({
    firmId, name, practiceArea, otherParty: otherParty || null, matter, status, source,
    email: `${name.toLowerCase().replace(/[^a-z]+/g, ".")}${SAMPLE_CLIENT_DOMAIN}`, followUpAt: follow === null ? null : at(follow, 9), createdAt: at(received, 11),
  })) });
  return CASES.length;
}

/** Removes the sample cases (and everything filed under them), their clients and the sample team members. The firm's own records stay. */
export async function clearFirmSampleData(db: PrismaClient, firmId: string) {
  const clients = await db.client.findMany({ where: { firmId, email: { endsWith: SAMPLE_CLIENT_DOMAIN } }, select: { id: true } });
  const clientIds = clients.map((c) => c.id);
  const caseIds = (await db.case.findMany({ where: { firmId, clientId: { in: clientIds } }, select: { id: true } })).map((c) => c.id);
  const byCase = { caseId: { in: caseIds } };
  await db.$transaction([
    db.document.deleteMany({ where: byCase }), db.meeting.deleteMany({ where: byCase }), db.hearing.deleteMany({ where: byCase }),
    db.task.deleteMany({ where: byCase }), db.clientUpdate.deleteMany({ where: byCase }), db.clientMessage.deleteMany({ where: byCase }), db.calendarEvent.deleteMany({ where: byCase }),
    db.shareLink.deleteMany({ where: byCase }), db.trustEntry.deleteMany({ where: { clientId: { in: clientIds } } }),
    db.intakeLead.deleteMany({ where: { firmId, email: { endsWith: SAMPLE_CLIENT_DOMAIN } } }), db.invoice.deleteMany({ where: { OR: [byCase, { clientId: { in: clientIds } }] } }),
    db.auditLog.deleteMany({ where: { firmId, entityId: { in: caseIds } } }),
    db.case.deleteMany({ where: { id: { in: caseIds } } }), db.client.deleteMany({ where: { id: { in: clientIds } } }),
  ]);
  const team = await db.user.findMany({ where: { firmId, passwordHash: SAMPLE_PASSWORD_MARK, email: { contains: SAMPLE_TEAM_DOMAIN } }, select: { id: true } });
  for (const u of team) {
    const used = await db.case.count({ where: { leadId: u.id } }) + await db.task.count({ where: { ownerId: u.id } });
    if (!used) { await db.caseMember.deleteMany({ where: { userId: u.id } }); await db.user.delete({ where: { id: u.id } }); }
  }
  return caseIds.length;
}

/** Sample meetings without a written-out transcript get a short one built from their key facts and next steps. */
function sampleTranscript(lead: string, client: string, m: { keyFacts: string[]; actionItems: string[] }) {
  const lines = [{ speaker: lead, text: "Thanks for making the time. Let's go over where things stand." }];
  m.keyFacts.forEach((f, i) => lines.push({ speaker: i % 2 ? lead : client, text: `${f.replace(/\.$/, "")}.` }));
  if (m.actionItems.length) lines.push({ speaker: lead, text: `Next steps on our side: ${m.actionItems.map((a) => a.charAt(0).toLowerCase() + a.slice(1)).join("; ")}.` });
  lines.push({ speaker: client, text: "That makes sense. Thank you." });
  return lines;
}
