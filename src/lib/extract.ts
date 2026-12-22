import { isoDay } from "./format";
// Rule-based placeholder for hearing extraction. Phase 1 backend replaces this with an AI model call
// that returns the same shape, so the UI does not change.
export type HearingExtract = { outcome: string; nextDate?: string; courtAsks: string[] };

const MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec";

export function extractHearing(text: string): HearingExtract {
  const t = text.toLowerCase();
  const outcome =
    /continu|adjourn|reset|postpon/.test(t) ? "Continued / adjourned" :
    /grant(ed)? in part/.test(t) ? "Granted in part" :
    /\bgranted\b/.test(t) ? "Motion granted" :
    /\bdenied\b/.test(t) ? "Motion denied" :
    /taken under submission|under advisement/.test(t) ? "Taken under submission" :
    /settle/.test(t) ? "Settlement discussed" : "Heard";

  const dates = [
    ...text.matchAll(new RegExp(`\\b(?:${MONTHS})\\.? \\d{1,2},? \\d{4}`, "g")),
    ...text.matchAll(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g),
    ...text.matchAll(/\b\d{4}-\d{2}-\d{2}\b/g),
  ].map((m) => m[0]);
  const parsed = dates.map((d) => new Date(d)).filter((d) => !isNaN(d.getTime())).sort((a, b) => b.getTime() - a.getTime());
  const nextDate = parsed[0] ? isoDay(parsed[0]) : undefined;

  const courtAsks = text.split(/(?<=[.;])\s+/).filter((s) => /\b(shall|must|ordered|directed|file|submit|produce|serve)\b/i.test(s)).map((s) => s.trim()).slice(0, 5);
  return { outcome, nextDate, courtAsks };
}
