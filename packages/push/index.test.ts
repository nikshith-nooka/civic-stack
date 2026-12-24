import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  isDue,
  MAX_ATTEMPTS,
  RETRY_MS,
  Reminders,
  type PushEnv,
  type PushSubscription,
  type Reminder,
} from "./index";

test("isDue is false before and true at the due time", () => {
  const due = new Date("2027-01-30T00:00:00Z");
  expect(isDue(due, new Date("2027-01-29T23:59:59Z"))).toBe(false);
  expect(isDue(due, due)).toBe(true);
});

const b64url = (bytes: ArrayBuffer | Uint8Array) =>
  Buffer.from(bytes as Uint8Array).toString("base64url");

/** A Durable Object state with real SQLite and an inspectable alarm. */
function fakeState() {
  const db = new DatabaseSync(":memory:");
  let alarm: number | null = null;
  const sql = {
    exec(query: string, ...binds: Array<string | number>) {
      const rows = db.prepare(query).all(...binds);
      return { toArray: () => rows, one: () => rows[0] };
    },
  };
  const storage = {
    sql,
    setAlarm: async (t: number) => void (alarm = t),
    deleteAlarm: async () => void (alarm = null),
  };
  return {
    state: { storage } as unknown as DurableObjectState,
    db,
    alarm: () => alarm,
  };
}

let env: PushEnv;
let subscription: PushSubscription;

beforeEach(async () => {
  // Fresh test-only keys every run; nothing is stored or committed.
  const vapid = (await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign"],
  )) as CryptoKeyPair;
  const client = (await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"],
  )) as CryptoKeyPair;
  const raw = async (key: CryptoKey) =>
    b64url((await crypto.subtle.exportKey("raw", key)) as ArrayBuffer);
  env = {
    VAPID_SUBJECT: "mailto:test@example.com",
    VAPID_PUBLIC_KEY: await raw(vapid.publicKey),
    VAPID_PRIVATE_KEY: (
      (await crypto.subtle.exportKey("jwk", vapid.privateKey)) as JsonWebKey
    ).d!,
  };
  subscription = {
    endpoint: "https://push.example.com/send/abc",
    expirationTime: null,
    keys: {
      p256dh: await raw(client.publicKey),
      auth: b64url(crypto.getRandomValues(new Uint8Array(16))),
    },
  };
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(1_000_000);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const reminder = (id: string, dueAt: number): Reminder => ({
  id,
  subscription,
  dueAt,
  kind: "rti-reply-due",
});

test("schedule sets the alarm to the earliest reminder; cancel moves or clears it", async () => {
  const s = fakeState();
  const r = new Reminders(s.state, env);
  await r.schedule(reminder("b", 3_000_000));
  await r.schedule(reminder("a", 2_000_000));
  expect(s.alarm()).toBe(2_000_000);
  await r.cancel("a");
  expect(s.alarm()).toBe(3_000_000);
  await r.cancel("b");
  expect(s.alarm()).toBeNull();
});

test("only id, subscription, due time, kind and attempts are stored", async () => {
  const s = fakeState();
  const r = new Reminders(s.state, env);
  const withExtras = {
    ...reminder("a", 2_000_000),
    name: "Asha",
    subscription: { ...subscription, note: "x" },
  } as Reminder;
  await r.schedule(withExtras);
  const [row] = s.db.prepare("SELECT * FROM reminders").all();
  expect(Object.keys(row!)).toEqual([
    "id",
    "subscription",
    "due_at",
    "kind",
    "attempts",
  ]);
  expect(JSON.parse(row!.subscription as string)).toEqual(subscription);
});

test("schedule rejects unknown kinds and non-https endpoints", async () => {
  const r = new Reminders(fakeState().state, env);
  await expect(
    r.schedule({ ...reminder("a", 1), kind: "free text" as never }),
  ).rejects.toThrow("kind");
  await expect(
    r.schedule({
      ...reminder("a", 1),
      subscription: { ...subscription, endpoint: "http://x" },
    }),
  ).rejects.toThrow("https");
});

test("alarm sends an encrypted VAPID push for due reminders only", async () => {
  const s = fakeState();
  const r = new Reminders(s.state, env);
  const fetchMock = vi.fn<
    (url: string, init: RequestInit) => Promise<Response>
  >(async () => new Response(null, { status: 201 }));
  vi.stubGlobal("fetch", fetchMock);
  await r.schedule(reminder("due", 900_000));
  await r.schedule(reminder("later", 5_000_000));

  await r.alarm();

  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, init] = fetchMock.mock.calls[0]!;
  const headers = init.headers as Record<string, string>;
  expect(url).toBe(subscription.endpoint);
  expect(headers["content-encoding"]).toBe("aes128gcm");
  expect(headers.authorization).toMatch(/^vapid t=.+, k=/);
  expect(headers.authorization).toContain(`k=${env.VAPID_PUBLIC_KEY}`);
  // Sent reminder is gone; the alarm moves to the next one.
  const ids = s.db.prepare("SELECT id FROM reminders").all();
  expect(ids).toEqual([{ id: "later" }]);
  expect(s.alarm()).toBe(5_000_000);
});

test("alarm drops gone subscriptions and retries failures an hour later", async () => {
  const s = fakeState();
  const r = new Reminders(s.state, env);
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url.endsWith("gone")
        ? new Response(null, { status: 410 })
        : new Response(null, { status: 503 }),
    ),
  );
  await r.schedule({
    ...reminder("gone", 900_000),
    subscription: { ...subscription, endpoint: subscription.endpoint + "gone" },
  });
  await r.schedule(reminder("flaky", 900_000));

  await r.alarm();

  const rows = s.db.prepare("SELECT id, due_at, attempts FROM reminders").all();
  expect(rows).toEqual([
    { id: "flaky", due_at: 1_000_000 + RETRY_MS, attempts: 1 },
  ]);
  expect(s.alarm()).toBe(1_000_000 + RETRY_MS);
});

/** Runs the alarm at each retry time, as the runtime would. */
async function runAlarms(
  s: ReturnType<typeof fakeState>,
  r: Reminders,
  n: number,
) {
  for (let i = 0; i < n; i++) {
    vi.setSystemTime(s.alarm()!);
    await r.alarm();
  }
}

test("alarm drops a reminder after MAX_ATTEMPTS failed sends", async () => {
  const s = fakeState();
  const r = new Reminders(s.state, env);
  const fetchMock = vi.fn(async () => new Response(null, { status: 503 }));
  vi.stubGlobal("fetch", fetchMock);
  await r.schedule(reminder("dead", 900_000));

  await runAlarms(s, r, MAX_ATTEMPTS - 1);
  expect(s.db.prepare("SELECT attempts FROM reminders").all()).toEqual([
    { attempts: MAX_ATTEMPTS - 1 },
  ]);

  await runAlarms(s, r, 1);
  expect(fetchMock).toHaveBeenCalledTimes(MAX_ATTEMPTS);
  expect(s.db.prepare("SELECT * FROM reminders").all()).toEqual([]);
  expect(s.alarm()).toBeNull();
});

test("a retry that succeeds removes the reminder", async () => {
  const s = fakeState();
  const r = new Reminders(s.state, env);
  let status = 503;
  vi.stubGlobal("fetch", async () => new Response(null, { status }));
  await r.schedule(reminder("flaky", 900_000));
  await runAlarms(s, r, 3);
  status = 201;
  await runAlarms(s, r, 1);
  expect(s.db.prepare("SELECT * FROM reminders").all()).toEqual([]);
  expect(s.alarm()).toBeNull();
});

test("a table from before the attempts column gets it added", async () => {
  const s = fakeState();
  s.db.exec(`CREATE TABLE reminders (
    id TEXT PRIMARY KEY, subscription TEXT NOT NULL,
    due_at INTEGER NOT NULL, kind TEXT NOT NULL)`);
  s.db.exec("INSERT INTO reminders VALUES ('old', '{}', 1, 'rti-reply-due')");
  new Reminders(s.state, env);
  new Reminders(s.state, env); // second start: no duplicate ALTER
  expect(s.db.prepare("SELECT id, attempts FROM reminders").all()).toEqual([
    { id: "old", attempts: 0 },
  ]);
});
