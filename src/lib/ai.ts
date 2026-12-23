import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { extractHearing as extractHearingRules } from "./extract";

// AI provider. Uses Claude when ANTHROPIC_API_KEY is set. Without it, meeting summaries are left empty for the lawyer to write
// and hearing details are picked out with simple rules. Callers get `source` ("claude" | "manual" | "rules").

const MODEL = "claude-sonnet-5-5";
export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic());

async function structured<T extends z.ZodType>(schema: T, system: string, user: string): Promise<z.infer<T> | null> {
  const response = await anthropic().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    // If a safety classifier declines, the API retries on a suitable fallback model in the same call.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    messages: [{ role: "user", content: user }],
    output_config: { format: betaZodOutputFormat(schema), effort: "medium" },
  });
  if (response.stop_reason === "refusal") return null;
  return response.parsed_output ?? null;
}

// ---- Meeting summary ----

const MeetingSummary = z.object({
  summary: z.string().describe("3-5 sentence factual summary of the meeting for the case file"),
  keyFacts: z.array(z.string()).describe("Facts relevant to the case that were stated in the meeting"),
  actionItems: z.array(z.string()).describe("Concrete follow-ups for the legal team or client, each one short imperative sentence"),
  clientUpdateDraft: z.string().describe("A short, plain-English update the lawyer could send the client. No legal strategy, no internal notes."),
});
export type MeetingSummary = z.infer<typeof MeetingSummary> & { source: "claude" | "manual" };

// Without an AI key (or when the AI call fails) nothing is made up: the lawyer writes the notes themselves.
const EMPTY_SUMMARY: z.infer<typeof MeetingSummary> = { summary: "", keyFacts: [], actionItems: [], clientUpdateDraft: "" };

export async function summarizeMeeting(input: { caseTitle: string; practiceArea: string; transcript: string }): Promise<MeetingSummary> {
  if (!aiEnabled() || !input.transcript.trim()) return { ...EMPTY_SUMMARY, source: "manual" };
  const result = await structured(
    MeetingSummary,
    "You summarize recorded lawyer–client meetings for a law firm's case file. Only use facts stated in the transcript. " +
      "Never invent names, dates or amounts. The client update must be plain English, warm and brief, and must not reveal strategy.",
    `Case: ${input.caseTitle} (${input.practiceArea})\n\nTranscript:\n${input.transcript}`,
  );
  return result ? { ...result, source: "claude" } : { ...EMPTY_SUMMARY, source: "manual" };
}

// ---- Hearing extraction ----

const HearingResult = z.object({
  outcome: z.string().describe("Short outcome label, e.g. 'Motion granted in part', 'Continued'"),
  summary: z.string().describe("2-3 sentence plain summary of what happened at the hearing"),
  nextDate: z.string().nullable().describe("Next court date as YYYY-MM-DD, or null if none is stated"),
  courtAsks: z.array(z.string()).describe("Each thing the court ordered or asked a party to do, with deadlines"),
});
export type HearingResult = z.infer<typeof HearingResult> & { source: "claude" | "rules" };

export async function extractHearing(text: string, hearingDate: string): Promise<HearingResult> {
  const rules = (): HearingResult => {
    const r = extractHearingRules(text);
    return { outcome: r.outcome, summary: "", nextDate: r.nextDate ?? null, courtAsks: r.courtAsks, source: "rules" };
  };
  if (!aiEnabled()) return rules();
  const result = await structured(
    HearingResult,
    "You read court minute orders, transcripts and lawyers' hearing notes and extract the result. " +
      "Only use what the text says. Dates must be YYYY-MM-DD. If no next date is stated, return null.",
    `Hearing date: ${hearingDate}\n\nText:\n${text}`,
  );
  return result ? { ...result, source: "claude" } : rules();
}
