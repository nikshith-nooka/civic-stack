// The voice API with a stand-in for the Workers AI binding. No Cloudflare
// account used; the real model was checked once with `wrangler dev --remote`
// (see the PR).
import { beforeEach, expect, test, vi } from "vitest";
import {
  handleTranscribe,
  isQuotaError,
  MAX_AUDIO,
  MODEL,
  resetTranscribe,
  VOICE_LIMIT,
} from "./transcribe";

const ORIGIN = "https://rti.example";
const NOW = Date.parse("2027-01-01T10:00:00Z");
const CLIP = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);

function ai(run: (model: string, input: unknown) => Promise<unknown>) {
  const fn = vi.fn(run);
  return { env: { AI: { run: fn } as never }, run: fn };
}
const ok = () => ai(async () => ({ text: "  my EPF claim is pending  " }));

function post({
  origin = ORIGIN,
  type = "audio/webm;codecs=opus",
  body = CLIP as BodyInit | null,
  lang = "te",
  ip = "203.0.113.7",
  method = "POST",
  headers = {} as Record<string, string>,
} = {}) {
  return new Request(`${ORIGIN}/api/transcribe?lang=${lang}`, {
    method,
    body: method === "POST" ? body : null,
    headers: {
      ...(origin ? { Origin: origin } : {}),
      "Content-Type": type,
      "CF-Connecting-IP": ip,
      ...headers,
    },
    // @ts-expect-error Node needs this for a stream body
    duplex: "half",
  });
}

beforeEach(() => resetTranscribe());

test("webm (Chrome) and mp4 (iOS Safari): the model's text, trimmed, and nothing else", async () => {
  for (const type of ["audio/webm;codecs=opus", "audio/mp4"]) {
    const { env, run } = ok();
    const res = await handleTranscribe(post({ type }), env, NOW);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ text: "my EPF claim is pending" });
    expect(run).toHaveBeenCalledWith(MODEL, {
      audio: Buffer.from(CLIP).toString("base64"),
      language: "te",
      task: "transcribe",
    });
  }
});

test("the language hint is passed on; anything else is refused", async () => {
  const { env, run } = ok();
  await handleTranscribe(post({ lang: "hi" }), env, NOW);
  expect(run.mock.calls[0]![1]).toMatchObject({ language: "hi" });
  const res = await handleTranscribe(post({ lang: "fr" }), env, NOW);
  expect(res.status).toBe(400);
});

test("Origin must be this site", async () => {
  const { env, run } = ok();
  expect(
    (await handleTranscribe(post({ origin: "https://evil.example" }), env, NOW))
      .status,
  ).toBe(403);
  expect((await handleTranscribe(post({ origin: "" }), env, NOW)).status).toBe(
    403,
  );
  expect(run).not.toHaveBeenCalled();
});

test("POST only", async () => {
  const { env } = ok();
  expect(
    (await handleTranscribe(post({ method: "GET" }), env, NOW)).status,
  ).toBe(405);
});

test("only audio types that browsers record (and wav)", async () => {
  const { env, run } = ok();
  for (const type of ["text/plain", "application/json", "video/webm", ""])
    expect((await handleTranscribe(post({ type }), env, NOW)).status).toBe(415);
  for (const type of ["audio/ogg;codecs=opus", "audio/wav", "audio/x-m4a"])
    expect((await handleTranscribe(post({ type }), env, NOW)).status).toBe(200);
  expect(run).toHaveBeenCalledTimes(3);
});

test("2 MB at most, by Content-Length and by what is actually sent", async () => {
  const { env, run } = ok();
  const big = new Uint8Array(MAX_AUDIO + 1);
  expect((await handleTranscribe(post({ body: big }), env, NOW)).status).toBe(
    413,
  );
  // A stream without Content-Length is cut off at the limit too.
  const stream = new ReadableStream({
    start(c) {
      for (let i = 0; i < 3; i++) c.enqueue(new Uint8Array(MAX_AUDIO / 2));
      c.close();
    },
  });
  expect(
    (await handleTranscribe(post({ body: stream }), env, NOW)).status,
  ).toBe(413);
  const exact = new Uint8Array(MAX_AUDIO);
  expect((await handleTranscribe(post({ body: exact }), env, NOW)).status).toBe(
    200,
  );
  expect(run).toHaveBeenCalledTimes(1);
});

test("an empty body is refused", async () => {
  const { env } = ok();
  const res = await handleTranscribe(
    post({ body: new Uint8Array(0) }),
    env,
    NOW,
  );
  expect(res.status).toBe(400);
});

test(`rate limit: ${VOICE_LIMIT} recordings an hour per IP`, async () => {
  const { env } = ok();
  for (let i = 0; i < VOICE_LIMIT; i++)
    expect((await handleTranscribe(post(), env, NOW)).status).toBe(200);
  expect((await handleTranscribe(post(), env, NOW)).status).toBe(429);
  // Another IP, and the same IP an hour later, are fine.
  expect(
    (await handleTranscribe(post({ ip: "198.51.100.1" }), env, NOW)).status,
  ).toBe(200);
  expect(
    (await handleTranscribe(post(), env, NOW + 60 * 60 * 1000)).status,
  ).toBe(200);
});

const QUOTA =
  "AiError: 4006: you have used up your daily free allocation of 10,000 neurons, please upgrade to Cloudflare's Workers Paid plan if you would like to continue usage.";

test("daily allowance used up: 503 resting, and no more calls until 00:00 UTC", async () => {
  const { env, run } = ai(async () => {
    throw new Error(QUOTA);
  });
  const res = await handleTranscribe(post(), env, NOW);
  expect(res.status).toBe(503);
  expect(await res.json()).toEqual({ error: "resting" });
  expect(
    (await handleTranscribe(post({ ip: "198.51.100.2" }), env, NOW + 1000))
      .status,
  ).toBe(503);
  expect(run).toHaveBeenCalledTimes(1);
  const tomorrow = Date.parse("2027-01-02T00:00:01Z");
  await handleTranscribe(post({ ip: "198.51.100.3" }), env, tomorrow);
  expect(run).toHaveBeenCalledTimes(2);
});

test("any other model error: 502 failed, telling nothing more", async () => {
  const { env } = ai(async () => {
    throw new Error("3040: Capacity temporarily exceeded");
  });
  const res = await handleTranscribe(post(), env, NOW);
  expect(res.status).toBe(502);
  expect(await res.json()).toEqual({ error: "failed" });
});

test("isQuotaError", () => {
  expect(isQuotaError(new Error(QUOTA))).toBe(true);
  expect(isQuotaError(new Error("3040: Capacity temporarily exceeded"))).toBe(
    false,
  );
});

test("nothing is logged: not the audio, not the words", async () => {
  const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) =>
    vi.spyOn(console, m).mockImplementation(() => {}),
  );
  await handleTranscribe(post(), ok().env, NOW);
  await handleTranscribe(
    post(),
    ai(async () => {
      throw new Error(QUOTA);
    }).env,
    NOW,
  );
  for (const s of spies) expect(s).not.toHaveBeenCalled();
  spies.forEach((s) => s.mockRestore());
});
