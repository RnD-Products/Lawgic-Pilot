import "server-only";

// Speech-to-text provider. Deepgram when DEEPGRAM_API_KEY is set; otherwise a labeled demo transcript.
export type TranscriptSegment = { speaker: string; start: number; end: number; text: string };
export type Transcript = { segments: TranscriptSegment[]; text: string; source: "deepgram" | "demo" };

export const transcriptionEnabled = () => Boolean(process.env.DEEPGRAM_API_KEY);

const DEMO: TranscriptSegment[] = [
  { speaker: "Lawyer", start: 0, end: 6, text: "(Demo transcript: no speech-to-text key configured.) How has treatment been going?" },
  { speaker: "Client", start: 6, end: 15, text: "Physical therapy is still twice a week. My neighbor, J. Ortiz, saw the whole thing, by the way." },
  { speaker: "Lawyer", start: 15, end: 22, text: "That's helpful. Please send your pharmacy receipts and we'll reach out to Mr. Ortiz." },
];

export async function transcribe(audio: Buffer, mimeType: string): Promise<Transcript> {
  const key = process.env.DEEPGRAM_API_KEY;
  if (!key || audio.length === 0) return { segments: DEMO, text: DEMO.map((s) => `${s.speaker}: ${s.text}`).join("\n"), source: "demo" };

  const res = await fetch("https://api.deepgram.com/v1/listen?model=nova-3&smart_format=true&diarize=true&utterances=true", {
    method: "POST",
    headers: { Authorization: `Token ${key}`, "Content-Type": mimeType || "audio/webm" },
    body: new Uint8Array(audio),
  });
  if (!res.ok) throw new Error(`Transcription failed (${res.status})`);
  const json = (await res.json()) as {
    results?: { utterances?: { speaker?: number; start: number; end: number; transcript: string }[]; channels?: { alternatives?: { transcript?: string }[] }[] };
  };
  const utterances = json.results?.utterances ?? [];
  const segments = utterances.length
    ? utterances.map((u) => ({ speaker: `Speaker ${(u.speaker ?? 0) + 1}`, start: u.start, end: u.end, text: u.transcript }))
    : [{ speaker: "Speaker 1", start: 0, end: 0, text: json.results?.channels?.[0]?.alternatives?.[0]?.transcript ?? "" }];
  return { segments, text: segments.map((s) => `${s.speaker}: ${s.text}`).join("\n"), source: "deepgram" };
}
