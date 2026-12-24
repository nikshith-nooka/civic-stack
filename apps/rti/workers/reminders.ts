// Reminder API of the RTI Worker. The server only ever sees a push
// subscription, a due time and a kind: never names, never RTI content.
//
//   POST   /api/reminders      {subscription, due_at, kind} → 201 {id}
//   DELETE /api/reminders/:id                               → 204
//
// REMINDER_BACKEND picks where reminders live:
//   "do"   — the Reminders Durable Object (one per reminder), exact alarms.
//   "cron" — a D1 table read by scheduled() every 15 minutes. The free-plan
//            fallback from docs/free-plan-checks.md §5, in case Durable
//            Object alarms do not run on the free plan.
import {
  deliver,
  REMINDER_KINDS,
  REMINDERS_TABLE,
  type PushEnv,
  type Reminder,
  type ReminderKind,
  type Reminders,
  type Row,
} from "@civic/push";

export type ReminderEnv = PushEnv & {
  REMINDER_BACKEND: string; // "do" | "cron"
  REMINDERS: DurableObjectNamespace<Reminders>;
  REMINDERS_DB?: D1Database; // only needed for "cron"
};

export const MAX_DAYS = 400;
export const MAX_BODY = 4096;
/** Requests (POST + DELETE) per IP per window. */
export const RATE_LIMIT = 30;
export const RATE_WINDOW_MS = 60 * 60 * 1000;

/** Push services of Chrome/Android, Firefox, Safari and Edge. */
const PUSH_HOSTS = [
  "fcm.googleapis.com",
  "updates.push.services.mozilla.com",
  "web.push.apple.com",
];
const PUSH_HOST_SUFFIXES = [".notify.windows.com"];

const B64URL = /^[A-Za-z0-9_-]+=*$/;
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Only these keys; `optional` ones may be missing. */
function exactKeys(
  o: Record<string, unknown>,
  keys: string[],
  optional: string[] = [],
) {
  const k = Object.keys(o);
  return (
    k.every((x) => keys.includes(x) || optional.includes(x)) &&
    keys.every((x) => k.includes(x))
  );
}

export function pushHostAllowed(host: string): boolean {
  return (
    PUSH_HOSTS.includes(host) ||
    PUSH_HOST_SUFFIXES.some((s) => host.endsWith(s) && host.length > s.length)
  );
}

/** The reminder in a request body, or why it was refused. */
export function parseReminder(
  body: unknown,
  now: number,
): Omit<Reminder, "id"> | string {
  if (!isObject(body) || !exactKeys(body, ["subscription", "due_at", "kind"]))
    return "body must be exactly {subscription, due_at, kind}";

  const { subscription: s, due_at, kind } = body;
  if (
    typeof kind !== "string" ||
    !REMINDER_KINDS.includes(kind as ReminderKind)
  )
    return `kind must be one of ${REMINDER_KINDS.join(", ")}`;
  if (
    typeof due_at !== "number" ||
    !Number.isSafeInteger(due_at) ||
    due_at <= now ||
    due_at > now + MAX_DAYS * 86_400_000
  )
    return `due_at must be epoch ms in the next ${MAX_DAYS} days`;

  // PushSubscription.toJSON(): {endpoint, expirationTime, keys: {p256dh, auth}}
  if (!isObject(s) || !exactKeys(s, ["endpoint", "keys"], ["expirationTime"]))
    return "subscription must be {endpoint, expirationTime?, keys}";
  if (
    s.expirationTime !== undefined &&
    s.expirationTime !== null &&
    typeof s.expirationTime !== "number"
  )
    return "subscription.expirationTime must be a number or null";
  if (typeof s.endpoint !== "string" || s.endpoint.length > 1024)
    return "subscription.endpoint must be a URL";
  let url: URL;
  try {
    url = new URL(s.endpoint);
  } catch {
    return "subscription.endpoint must be a URL";
  }
  if (url.protocol !== "https:" || url.port || url.username || url.password)
    return "subscription.endpoint must be https";
  if (!pushHostAllowed(url.hostname))
    return "subscription.endpoint is not a known push service";

  const k = s.keys;
  if (
    !isObject(k) ||
    !exactKeys(k, ["p256dh", "auth"]) ||
    typeof k.p256dh !== "string" ||
    typeof k.auth !== "string" ||
    !B64URL.test(k.p256dh) ||
    !B64URL.test(k.auth) ||
    k.p256dh.length < 80 || // 65-byte P-256 point
    k.p256dh.length > 100 ||
    k.auth.length < 16 || // 16-byte secret
    k.auth.length > 32
  )
    return "subscription.keys must be {p256dh, auth} in base64url";

  return {
    subscription: {
      endpoint: s.endpoint,
      expirationTime: null,
      keys: { p256dh: k.p256dh, auth: k.auth },
    },
    dueAt: due_at,
    kind: kind as ReminderKind,
  };
}

// ponytail: per-isolate fixed window, so a client spread over many isolates
// gets more; move to the Workers Rate Limiting binding if abuse shows up.
/** `limit` requests per IP per `windowMs`; also used by transcribe.ts. */
export function fixedWindow(limit: number, windowMs: number) {
  const hits = new Map<string, { n: number; start: number }>();
  return {
    limited(ip: string, now: number): boolean {
      if (hits.size > 10_000) hits.clear();
      const h = hits.get(ip);
      if (!h || now - h.start >= windowMs) {
        hits.set(ip, { n: 1, start: now });
        return false;
      }
      return ++h.n > limit;
    },
    reset: () => hits.clear(),
  };
}
const reminderLimit = fixedWindow(RATE_LIMIT, RATE_WINDOW_MS);
export const rateLimited = reminderLimit.limited;
export const resetRateLimit = reminderLimit.reset;

function store(env: ReminderEnv) {
  if (env.REMINDER_BACKEND === "do") {
    const stub = (id: string) =>
      env.REMINDERS.get(env.REMINDERS.idFromName(id));
    return {
      schedule: (r: Reminder) => stub(r.id).schedule(r),
      cancel: (id: string) => stub(id).cancel(id),
    };
  }
  if (env.REMINDER_BACKEND === "cron") {
    const db = env.REMINDERS_DB;
    if (!db)
      throw new Error("REMINDER_BACKEND=cron needs the REMINDERS_DB binding");
    return {
      async schedule(r: Reminder) {
        await db.batch([
          db.prepare(REMINDERS_TABLE),
          db
            .prepare(
              "INSERT OR REPLACE INTO reminders (id, subscription, due_at, kind, attempts) VALUES (?, ?, ?, ?, 0)",
            )
            .bind(r.id, JSON.stringify(r.subscription), r.dueAt, r.kind),
        ]);
      },
      async cancel(id: string) {
        await db.batch([
          db.prepare(REMINDERS_TABLE),
          db.prepare("DELETE FROM reminders WHERE id = ?").bind(id),
        ]);
      },
    };
  }
  throw new Error(`REMINDER_BACKEND must be "do" or "cron"`);
}

const json = (body: unknown, status: number) => Response.json(body, { status });
const error = (message: string, status: number) =>
  json({ error: message }, status);

export async function handleReminders(
  request: Request,
  env: ReminderEnv,
  now = Date.now(),
): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.match(/^\/api\/reminders(?:\/([^/]+))?$/);
  if (!path) return error("not found", 404);
  const id = path[1];
  const method = request.method;
  if (!((method === "POST" && !id) || (method === "DELETE" && id)))
    return error("method not allowed", 405);

  if (request.headers.get("Origin") !== url.origin)
    return error("bad origin", 403);
  if (rateLimited(request.headers.get("CF-Connecting-IP") ?? "unknown", now))
    return error("too many requests", 429);

  if (id) {
    if (!UUID.test(id)) return error("bad id", 400);
    await store(env).cancel(id);
    return new Response(null, { status: 204 });
  }

  if (!request.headers.get("Content-Type")?.startsWith("application/json"))
    return error("expected application/json", 415);
  if (Number(request.headers.get("Content-Length") ?? 0) > MAX_BODY)
    return error("body too large", 413);
  const text = await request.text();
  if (text.length > MAX_BODY) return error("body too large", 413);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return error("bad JSON", 400);
  }
  const r = parseReminder(body, now);
  if (typeof r === "string") return error(r, 400);
  const reminder = { id: crypto.randomUUID(), ...r };
  await store(env).schedule(reminder);
  return json({ id: reminder.id }, 201);
}

/** Cron fallback: send what is due from D1. A no-op with REMINDER_BACKEND=do. */
export async function sendDue(
  env: ReminderEnv,
  now = Date.now(),
): Promise<number> {
  if (env.REMINDER_BACKEND !== "cron") return 0;
  const db = env.REMINDERS_DB;
  if (!db)
    throw new Error("REMINDER_BACKEND=cron needs the REMINDERS_DB binding");
  await db.prepare(REMINDERS_TABLE).run();
  // ponytail: 500 a run (cron every 15 min); raise or loop if backlogs appear.
  const { results } = await db
    .prepare(
      "SELECT * FROM reminders WHERE due_at <= ? ORDER BY due_at LIMIT 500",
    )
    .bind(now)
    .all<Row>();
  for (const row of results) {
    const retryAt = await deliver(row, env, now);
    await (
      retryAt === null
        ? db.prepare("DELETE FROM reminders WHERE id = ?").bind(row.id)
        : db
            .prepare(
              "UPDATE reminders SET due_at = ?, attempts = ? WHERE id = ?",
            )
            .bind(retryAt, row.attempts + 1, row.id)
    ).run();
  }
  return results.length;
}
