import { DurableObject } from "cloudflare:workers";
import {
  buildPushPayload,
  type PushSubscription,
} from "@block65/webcrypto-web-push";

export type { PushSubscription };

/** What a reminder is about. The words shown are chosen on the device. */
export const REMINDER_KINDS = ["rti-reply-due", "rti-appeal-due"] as const;
export type ReminderKind = (typeof REMINDER_KINDS)[number];

/** Everything the server keeps about a reminder: no names, no RTI content. */
export type Reminder = {
  id: string;
  subscription: PushSubscription;
  dueAt: number; // epoch ms
  kind: ReminderKind;
};

export type PushEnv = {
  VAPID_SUBJECT: string; // "mailto:..." or an https URL
  VAPID_PUBLIC_KEY: string; // base64url, uncompressed P-256 point
  VAPID_PRIVATE_KEY: string; // base64url "d"; only via `wrangler secret put`
};

/** How long to wait before retrying a push the service did not accept. */
export const RETRY_MS = 60 * 60 * 1000;

/** Failed sends before a reminder is dropped: hourly, so one day of retries. */
export const MAX_ATTEMPTS = 24;

/** True once the due time has been reached. */
export function isDue(dueAt: Date, now: Date = new Date()): boolean {
  return now.getTime() >= dueAt.getTime();
}

type Row = {
  id: string;
  subscription: string;
  due_at: number;
  kind: ReminderKind;
  attempts: number;
};

/**
 * Keeps reminders in this object's SQLite storage and wakes with an alarm at
 * the earliest due time to send them as Web Push messages.
 */
export class Reminders extends DurableObject<PushEnv> {
  private sql: SqlStorage;

  constructor(ctx: DurableObjectState, env: PushEnv) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS reminders (
      id TEXT PRIMARY KEY,
      subscription TEXT NOT NULL,
      due_at INTEGER NOT NULL,
      kind TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0
    )`);
    // Tables made before the attempts column existed.
    const { has } = this.sql
      .exec<{ has: number }>(
        "SELECT COUNT(*) AS has FROM pragma_table_info('reminders') WHERE name = 'attempts'",
      )
      .one();
    if (!has) {
      this.sql.exec(
        "ALTER TABLE reminders ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0",
      );
    }
  }

  async schedule({ id, subscription, dueAt, kind }: Reminder): Promise<void> {
    if (!REMINDER_KINDS.includes(kind)) throw new TypeError("Unknown kind");
    if (!Number.isFinite(dueAt)) throw new TypeError("dueAt must be a time");
    if (!subscription.endpoint.startsWith("https://")) {
      throw new TypeError("Push endpoint must be https");
    }
    // Store only the fields push needs, whatever else the caller passed.
    const { endpoint, keys } = subscription;
    this.sql.exec(
      "INSERT OR REPLACE INTO reminders (id, subscription, due_at, kind) VALUES (?, ?, ?, ?)",
      id,
      JSON.stringify({ endpoint, expirationTime: null, keys }),
      dueAt,
      kind,
    );
    await this.setNextAlarm();
  }

  async cancel(id: string): Promise<void> {
    this.sql.exec("DELETE FROM reminders WHERE id = ?", id);
    await this.setNextAlarm();
  }

  async alarm(): Promise<void> {
    const now = Date.now();
    const due = this.sql
      .exec<Row>("SELECT * FROM reminders WHERE due_at <= ?", now)
      .toArray();
    const vapid = {
      subject: this.env.VAPID_SUBJECT,
      publicKey: this.env.VAPID_PUBLIC_KEY,
      privateKey: this.env.VAPID_PRIVATE_KEY,
    };

    for (const row of due) {
      const subscription = JSON.parse(row.subscription) as PushSubscription;
      let status = 0;
      try {
        const payload = await buildPushPayload(
          { data: { id: row.id, kind: row.kind }, options: { ttl: 86400 } },
          subscription,
          vapid,
        );
        status = (await fetch(subscription.endpoint, payload)).status;
      } catch {
        // Network error: falls through to the retry below.
      }
      // 2xx = delivered; 404/410 = the subscription is gone; or out of
      // retries. Any of these: done.
      const done =
        (status >= 200 && status < 300) || status === 404 || status === 410;
      if (done || row.attempts + 1 >= MAX_ATTEMPTS) {
        this.sql.exec("DELETE FROM reminders WHERE id = ?", row.id);
      } else {
        this.sql.exec(
          "UPDATE reminders SET due_at = ?, attempts = ? WHERE id = ?",
          now + RETRY_MS,
          row.attempts + 1,
          row.id,
        );
      }
    }
    await this.setNextAlarm();
  }

  private async setNextAlarm(): Promise<void> {
    const { next } = this.sql
      .exec<{ next: number | null }>(
        "SELECT MIN(due_at) AS next FROM reminders",
      )
      .one();
    if (next === null) await this.ctx.storage.deleteAlarm();
    else await this.ctx.storage.setAlarm(next);
  }
}
