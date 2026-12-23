// View models passed from the server to Client Components. Plain JSON only.
import type { CaseStage } from "./format";

export type DocView = { id: string; name: string; type: string; uploaded: string; size: string; tags: string[]; sharedWithClient: boolean };
export type MeetingView = {
  id: string; date: string; title: string; duration: string; consent: boolean; consentNames: string[];
  summary: string; keyFacts: string[]; actionItems: string[]; clientUpdateDraft: string;
  state: "DRAFT" | "APPROVED"; summarySource: string; transcriptSource: string; hasAudio: boolean;
};
export type EventView = { id: string; title: string; date: string; kind: string };
export type HearingView = { id: string; date: string; title: string; court: string; outcome?: string; summary?: string; nextDate?: string; courtAsks: string[]; source?: string };
export type TaskView = { id: string; text: string; due?: string; done: boolean; owner: string; ownerId?: string; source?: string };
export type UpdateView = { id: string; date: string; text: string; shared: boolean; approved: boolean };
export type InvoiceStatusLabel = "Paid" | "Due" | "Overdue" | "Draft" | "Void";
export type InvoiceView = {
  id: string; number: string; caseId: string; caseTitle: string; client: string; description?: string;
  amount: number; status: InvoiceStatusLabel; due?: string; account: "Operating" | "Trust"; provider?: string; issued?: string; paidOn?: string;
};
export type ShareLinkView = { id: string; token: string; sections: string[]; hasPin: boolean; expiresAt: string; revoked: boolean; expired: boolean; createdAt: string };

export type CaseView = {
  id: string; title: string; number: string; area: string; client: string; clientEmail: string;
  court: string; judge: string; stage: CaseStage | string; opened: string; nextDate?: string; nextEvent?: string;
  lead: string; leadId: string | null; memberIds: string[]; status: "Active" | "On hold" | "Closed"; outcome?: string;
  billed: number; paid: number; hours: number;
  docs: DocView[]; meetings: MeetingView[]; hearings: HearingView[]; events: EventView[];
  updates: UpdateView[]; tasks: TaskView[]; invoices: InvoiceView[];
};

export type CaseOption = { id: string; title: string };
export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

export type TeamMember = { id: string; name: string; role?: string; title?: string | null };
