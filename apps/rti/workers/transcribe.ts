// Voice input: POST /api/transcribe?lang=en|hi|te with the recorded audio as
// the body → {text}. Workers AI Whisper writes it down; nothing is stored and
// nothing about the audio or the words is logged.
//
//   200 {text}            403 bad origin       413 over MAX_AUDIO
//   400 empty / bad lang  405 not POST         415 not an accepted audio type
//   429 too many (per IP) 502 {error:"failed"} 503 {error:"resting"} (daily
//                                              Workers AI allowance used up)
import { Buffer } from "node:buffer";
import { fixedWindow } from "./reminders";

export type TranscribeEnv = { AI: Pick<Ai, "run"> };

export const MODEL = "@cf/openai/whisper-large-v3-turbo";
/** 60 s of AAC from iOS Safari is about 1 MB; Opus from Chrome far less. */
export const MAX_AUDIO = 2 * 1024 * 1024;
/** What MediaRecorder records: Chrome/Android webm, Safari mp4, Firefox ogg;
 * and wav, for tests. Codec parameters after ";" are ignored. */
export const AUDIO_TYPES = [
  "audio/webm",
  "audio/mp4",
  "audio/x-m4a",
  "audio/ogg",
  "audio/wav",
];
export const LANGS = ["en", "hi", "te"];
/** Recordings per IP per hour: 20 minutes of audio at most, ≈ 940 neurons. */
export const VOICE_LIMIT = 20;
const limit = fixedWindow(VOICE_LIMIT, 60 * 60 * 1000);

// Once Workers AI says the daily allowance is used up, stop calling it until
// it resets at 00:00 UTC. ponytail: per isolate, so other isolates still try
// once each; that one call fails fast and costs nothing.
let restingUntil = 0;
const nextUtcMidnight = (now: number) =>
  (Math.floor(now / 86_400_000) + 1) * 86_400_000;

export function resetTranscribe() {
  limit.reset();
  restingUntil = 0;
}

/** Workers AI's "daily free allocation used up" (4006) and similar limits. */
export const isQuotaError = (e: unknown) =>
  /\b4006\b|daily free allocation|neurons|quota/i.test(String(e));

const error = (message: string, status: number) =>
  Response.json({ error: message }, { status });

/** The body, or null when it is longer than `max` (read no further). */
async function readCapped(
  body: ReadableStream<Uint8Array>,
  max: number,
): Promise<Uint8Array | null> {
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of body) {
    size += part.byteLength;
    if (size > max) return null;
    parts.push(part);
  }
  return Buffer.concat(parts);
}

export async function handleTranscribe(
  request: Request,
  env: TranscribeEnv,
  now = Date.now(),
): Promise<Response> {
  const url = new URL(request.url);
  if (request.method !== "POST") return error("method not allowed", 405);
  if (request.headers.get("Origin") !== url.origin)
    return error("bad origin", 403);
  if (limit.limited(request.headers.get("CF-Connecting-IP") ?? "unknown", now))
    return error("too many requests", 429);

  const lang = url.searchParams.get("lang") ?? "";
  if (!LANGS.includes(lang)) return error("lang must be en, hi or te", 400);
  const type = (request.headers.get("Content-Type") ?? "")
    .split(";")[0]!
    .trim()
    .toLowerCase();
  if (!AUDIO_TYPES.includes(type))
    return error(`Content-Type must be one of ${AUDIO_TYPES.join(", ")}`, 415);
  if (Number(request.headers.get("Content-Length") ?? 0) > MAX_AUDIO)
    return error("audio too large", 413);
  const audio = request.body ? await readCapped(request.body, MAX_AUDIO) : null;
  if (audio === null && request.body) return error("audio too large", 413);
  if (!audio?.byteLength) return error("no audio", 400);

  if (now < restingUntil) return error("resting", 503);
  try {
    const out = (await env.AI.run(MODEL, {
      audio: Buffer.from(audio).toString("base64"),
      language: lang,
      task: "transcribe",
    })) as { text?: string };
    return Response.json({ text: (out.text ?? "").trim() });
  } catch (e) {
    // Only the kind of failure is told; never the audio or what was said.
    if (isQuotaError(e)) {
      restingUntil = nextUtcMidnight(now);
      return error("resting", 503);
    }
    return error("failed", 502);
  }
}
