// The reminder API, with a recording stand-in for the Durable Object namespace
// and a local Miniflare D1 for the cron fallback. No Cloudflare account used.
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from "vitest";
import {
  handleReminders,
  MAX_BODY,
  RATE_LIMIT,
  type ReminderEnv,
  resetRateLimit,
  sendDue,
} from "./reminders";

const NOW = Date.parse("2027-01-01T00:00:00Z");
const DAY = 86_400_000;
const ORIGIN = "https://rti.example";

const b64url = (b: ArrayBuffer | Uint8Array) =>
  Buffer.from(b as Uint8Array).toString("base64url");

let vapid: Pick<
  ReminderEnv,
  "VAPID_SUBJECT" | "VAPID_PUBLIC_KEY" | "VAPID_PRIVATE_KEY"
>;
let keys: { p256dh: string; auth: string };

beforeAll(async () => {
  // Throwaway keys made per run; nothing stored or committed.
  const v = (await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign"],
  )) as CryptoKeyPair;
  const c = (await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"],
  )) as CryptoKeyPair;
  vapid = {
    VAPID_SUBJECT: "https://rti.example",
    VAPID_PUBLIC_KEY: b64url(
      (await crypto.subtle.exportKey("raw", v.publicKey)) as ArrayBuffer,
    ),
    VAPID_PRIVATE_KEY: (
      (await crypto.subtle.exportKey("jwk", v.privateKey)) as JsonWebKey
    ).d!,
  };
  keys = {
    p256dh: b64url(
      (await crypto.subtle.exportKey("raw", c.publicKey)) as ArrayBuffer,
    ),
    auth: b64url(crypto.getRandomValues(new Uint8Array(16))),
  };
});

const sub = (more: object = {}) => ({
  endpoint: "https://fcm.googleapis.com/fcm/send/abc123",
  expirationTime: null,
  keys,
  ...more,
});
const body = (more: object = {}) => ({
  subscription: sub(),
  due_at: NOW + 30 * DAY,
  kind: "rti-reply-due",
  ...more,
});

let calls: { op: string; name: string; arg: unknown }[];
const doEnv = (): ReminderEnv =>
  ({
    ...vapid,
    REMINDER_BACKEND: "do",
    REMINDERS: {
      idFromName: (name: string) => name,
      get: (name: string) => ({
        schedule: async (arg: unknown) =>
          void calls.push({ op: "schedule", name, arg }),
        cancel: async (arg: unknown) =>
          void calls.push({ op: "cancel", name, arg }),
      }),
    },
  }) as unknown as ReminderEnv;

function req(
  method: string,
  path: string,
  payload?: unknown,
  headers: Record<string, string> = {},
) {
  return new Request(`${ORIGIN}${path}`, {
    method,
    headers: {
      Origin: ORIGIN,
      "CF-Connecting-IP": "192.0.2.1",
      ...(payload === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    body:
      payload === undefined
        ? undefined
        : typeof payload === "string"
          ? payload
          : JSON.stringify(payload),
  });
}
const post = (payload: unknown, env = doEnv(), headers = {}) =>
  handleReminders(req("POST", "/api/reminders", payload, headers), env, NOW);

beforeEach(() => {
  calls = [];
  resetRateLimit();
});

describe("POST /api/reminders", () => {
  test("stores only the subscription, due time and kind; returns a new id", async () => {
    const res = await post(body());
    expect(res.status).toBe(201);
    const { id } = (await res.json()) as { id: string };
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    expect(calls).toEqual([
      {
        op: "schedule",
        name: id, // one Durable Object per reminder
        arg: {
          id,
          subscription: sub(),
          dueAt: NOW + 30 * DAY,
          kind: "rti-reply-due",
        },
      },
    ]);
  });

  test("a subscription without expirationTime is accepted", async () => {
    const s = { endpoint: sub().endpoint, keys };
    expect((await post(body({ subscription: s }))).status).toBe(201);
  });

  test.each([
    ["a name", { name: "Asha" }],
    ["RTI content", { text: "Copies of the work orders" }],
    ["an id", { id: "mine" }],
    ["the subject", { subject: "Road repair" }],
  ])("rejects extra fields: %s", async (_, extra) => {
    const res = await post(body(extra));
    expect(res.status).toBe(400);
    expect(calls).toEqual([]);
  });

  test.each([
    [
      "extra field in subscription",
      body({ subscription: sub({ note: "Asha" }) }),
    ],
    [
      "extra field in keys",
      body({ subscription: sub({ keys: { ...keys, name: "x" } }) }),
    ],
    ["missing kind", { subscription: sub(), due_at: NOW + DAY }],
    ["unknown kind", body({ kind: "free text" })],
    ["due_at in the past", body({ due_at: NOW - 1 })],
    ["due_at now", body({ due_at: NOW })],
    ["due_at past 400 days", body({ due_at: NOW + 400 * DAY + 1 })],
    ["due_at as a string", body({ due_at: "2027-02-01" })],
    ["due_at not an integer", body({ due_at: NOW + 1.5 })],
    [
      "http endpoint",
      body({ subscription: sub({ endpoint: "http://fcm.googleapis.com/x" }) }),
    ],
    [
      "unknown push host",
      body({ subscription: sub({ endpoint: "https://evil.example/x" }) }),
    ],
    [
      "look-alike host",
      body({
        subscription: sub({
          endpoint: "https://fcm.googleapis.com.evil.example/x",
        }),
      }),
    ],
    [
      "suffix without dot",
      body({
        subscription: sub({ endpoint: "https://evilnotify.windows.com/x" }),
      }),
    ],
    [
      "port on endpoint",
      body({
        subscription: sub({ endpoint: "https://fcm.googleapis.com:8443/x" }),
      }),
    ],
    [
      "user info on endpoint",
      body({
        subscription: sub({ endpoint: "https://a:b@fcm.googleapis.com/x" }),
      }),
    ],
    [
      "not a URL",
      body({ subscription: sub({ endpoint: "fcm.googleapis.com" }) }),
    ],
    [
      "bad p256dh",
      body({ subscription: sub({ keys: { ...keys, p256dh: "not base64!" } }) }),
    ],
    [
      "short auth",
      body({ subscription: sub({ keys: { ...keys, auth: "abc" } }) }),
    ],
    [
      "expirationTime as text",
      body({ subscription: sub({ expirationTime: "soon" }) }),
    ],
    ["an array", [body()]],
    ["null", null],
  ])("400: %s", async (_, payload) => {
    expect((await post(payload)).status).toBe(400);
    expect(calls).toEqual([]);
  });

  test.each([
    "https://updates.push.services.mozilla.com/wpush/v2/abc",
    "https://web.push.apple.com/abc",
    "https://wns2-par02p.notify.windows.com/w/?token=abc",
  ])("accepts %s", async (endpoint) => {
    expect((await post(body({ subscription: sub({ endpoint }) }))).status).toBe(
      201,
    );
  });

  test("bad JSON 400, wrong content type 415, big body 413", async () => {
    expect((await post("{")).status).toBe(400);
    expect(
      (await post(body(), doEnv(), { "Content-Type": "text/plain" })).status,
    ).toBe(415);
    const big = JSON.stringify({ ...body(), pad: "x".repeat(MAX_BODY) });
    expect((await post(big)).status).toBe(413);
  });

  test("Origin must be this site", async () => {
    expect(
      (await post(body(), doEnv(), { Origin: "https://evil.example" })).status,
    ).toBe(403);
    const r = req("POST", "/api/reminders", body());
    r.headers.delete("Origin");
    expect((await handleReminders(r, doEnv(), NOW)).status).toBe(403);
    expect(calls).toEqual([]);
  });

  test(`rate limit: ${RATE_LIMIT} requests an hour per IP`, async () => {
    for (let i = 0; i < RATE_LIMIT; i++)
      expect((await post(body())).status).toBe(201);
    expect((await post(body())).status).toBe(429);
    expect(
      (await post(body(), doEnv(), { "CF-Connecting-IP": "192.0.2.2" })).status,
    ).toBe(201);
    const later = await handleReminders(
      req("POST", "/api/reminders", body()),
      doEnv(),
      NOW + 60 * 60 * 1000,
    );
    expect(later.status).toBe(201); // a new window
  });
});

describe("DELETE /api/reminders/:id", () => {
  const id = "0b9a3f4e-1c2d-4e5f-8a6b-7c8d9e0f1a2b";
  test("cancels by id", async () => {
    const res = await handleReminders(
      req("DELETE", `/api/reminders/${id}`),
      doEnv(),
      NOW,
    );
    expect(res.status).toBe(204);
    expect(calls).toEqual([{ op: "cancel", name: id, arg: id }]);
  });
  test("bad id 400, bad origin 403", async () => {
    expect(
      (await handleReminders(req("DELETE", "/api/reminders/x"), doEnv(), NOW))
        .status,
    ).toBe(400);
    expect(
      (
        await handleReminders(
          req("DELETE", `/api/reminders/${id}`, undefined, { Origin: "null" }),
          doEnv(),
          NOW,
        )
      ).status,
    ).toBe(403);
    expect(calls).toEqual([]);
  });
});

test("other methods and paths", async () => {
  expect(
    (await handleReminders(req("GET", "/api/reminders"), doEnv(), NOW)).status,
  ).toBe(405);
  expect(
    (
      await handleReminders(
        req("POST", "/api/reminders/x", body()),
        doEnv(),
        NOW,
      )
    ).status,
  ).toBe(405);
  expect(
    (
      await handleReminders(
        req("POST", "/api/remindersx", body()),
        doEnv(),
        NOW,
      )
    ).status,
  ).toBe(404);
});

test("unknown REMINDER_BACKEND fails loudly", async () => {
  await expect(
    post(body(), { ...doEnv(), REMINDER_BACKEND: "kv" }),
  ).rejects.toThrow("REMINDER_BACKEND");
});

describe("cron fallback (local Miniflare D1)", () => {
  let mf: Miniflare;
  let env: ReminderEnv;
  beforeAll(async () => {
    mf = new Miniflare(
      convertV4MiniflareOptions({
        modules: true,
        script: "export default {}",
        d1Databases: ["DB"],
      }),
    );
    env = {
      ...doEnv(),
      REMINDER_BACKEND: "cron",
      REMINDERS_DB: (await mf.getD1Database("DB")) as unknown as D1Database,
    };
  });
  afterAll(() => mf.dispose());

  const rows = async () =>
    (
      await env
        .REMINDERS_DB!.prepare("SELECT * FROM reminders ORDER BY due_at")
        .all()
    ).results;

  test("POST stores a row, DELETE removes it, the DO is not used", async () => {
    const { id } = (await (await post(body(), env)).json()) as { id: string };
    expect(await rows()).toEqual([
      {
        id,
        subscription: JSON.stringify(sub()),
        due_at: NOW + 30 * DAY,
        kind: "rti-reply-due",
        attempts: 0,
      },
    ]);
    const res = await handleReminders(
      req("DELETE", `/api/reminders/${id}`),
      env,
      NOW,
    );
    expect(res.status).toBe(204);
    expect(await rows()).toEqual([]);
    expect(calls).toEqual([]);
  });

  test("scheduled() sends due pushes, keeps future ones, retries failures", async () => {
    await post(body({ due_at: NOW + DAY }), env);
    await post(body({ due_at: NOW + 2 * DAY, kind: "rti-appeal-due" }), env);
    await post(body({ due_at: NOW + 10 * DAY }), env);
    const sent: Request[] = [];
    const statuses = [201, 500];
    const realFetch = globalThis.fetch;
    vi.stubGlobal(
      "fetch",
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input instanceof Request ? input.url : input);
        if (!url.startsWith("https://fcm.googleapis.com/"))
          return realFetch(input, init);
        sent.push(new Request(url, init));
        return new Response(null, { status: statuses.shift() });
      },
    );
    try {
      expect(await sendDue(env, NOW + 3 * DAY)).toBe(2);
    } finally {
      vi.unstubAllGlobals();
    }
    expect(sent).toHaveLength(2);
    expect(sent[0]!.headers.get("Content-Encoding")).toBe("aes128gcm");
    expect(sent[0]!.headers.get("Authorization")).toMatch(/^vapid /);
    const left = await rows();
    expect(left.map((r) => [r.due_at, r.attempts])).toEqual([
      [NOW + 3 * DAY + 60 * 60 * 1000, 1], // the 500: retried in an hour
      [NOW + 10 * DAY, 0],
    ]);
  });

  test('scheduled() does nothing with REMINDER_BACKEND "do"', async () => {
    expect(await sendDue(doEnv(), NOW + 999 * DAY)).toBe(0);
  });
});
