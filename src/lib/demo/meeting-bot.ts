// Demo data (front end only). Online meeting bot (Zoom / Meet / Teams): demo states only, no bot joins a call.
// Deterministic, so screens look the same on every load; every screen that shows it labels it "Demo".

/* ---------- Online meeting bot ---------- */

export type BotStatus = "scheduled" | "joining" | "recording" | "processing" | "ready";
export const BOT_STEPS: { key: BotStatus; label: string }[] = [
  { key: "scheduled", label: "Scheduled" }, { key: "joining", label: "Joining" }, { key: "recording", label: "Recording" },
  { key: "processing", label: "Processing" }, { key: "ready", label: "Ready" },
];
export function meetingPlatform(url: string): "Zoom" | "Google Meet" | "Microsoft Teams" | null {
  try {
    const h = new URL(url).hostname;
    if (h.endsWith("zoom.us")) return "Zoom";
    if (h === "meet.google.com") return "Google Meet";
    if (h.endsWith("teams.microsoft.com") || h.endsWith("teams.live.com")) return "Microsoft Teams";
  } catch { /* not a URL */ }
  return null;
}
