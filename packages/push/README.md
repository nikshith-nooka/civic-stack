# @civic/push

Web Push (VAPID, RFC 8291 `aes128gcm` + RFC 8292) and a SQLite-backed Durable Object, `Reminders`, that sends a push when a reminder falls due.

The server keeps only `{ id, push subscription, due_at, kind, attempts }`. No names and no RTI content: the push payload is `{ id, kind }`, and the service worker on the phone picks the words to show.

Push encryption and VAPID signing use [`@block65/webcrypto-web-push`](https://github.com/block65/webcrypto-web-push) (MIT, WebCrypto only, so it runs on Workers).

## API

```ts
await stub.schedule({ id, subscription, dueAt, kind }); // replaces a reminder with the same id
await stub.cancel(id);
// alarm() runs at the earliest due_at: sends due pushes, drops 404/410 subscriptions,
// retries other failures hourly up to MAX_ATTEMPTS (24, one day) then drops them,
// then sets the next alarm.
```

## Keys

Make a key pair (prints `.dev.vars` lines; `.dev.vars` is gitignored):

```sh
node --input-type=module -e 'const k=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},true,["sign"]);const j=await crypto.subtle.exportKey("jwk",k.privateKey);console.log("VAPID_PUBLIC_KEY="+Buffer.from(await crypto.subtle.exportKey("raw",k.publicKey)).toString("base64url")+"\nVAPID_PRIVATE_KEY="+j.d+"\nVAPID_SUBJECT=mailto:you@example.com")'
```

In production the private key goes in only as a secret, never in `wrangler.jsonc` or git:

```sh
npx wrangler secret put VAPID_PRIVATE_KEY
```

`VAPID_PUBLIC_KEY` and `VAPID_SUBJECT` are not secret and can be `vars`.

## Wiring into an app

RTI Saathi (`apps/rti`) binds it in `wrangler.jsonc`:

```jsonc
"durable_objects": { "bindings": [{ "name": "REMINDERS", "class_name": "Reminders" }] },
"migrations": [{ "tag": "v1", "new_sqlite_classes": ["Reminders"] }]
```

exports `Reminders` from `workers/app.ts`, and serves `POST /api/reminders` / `DELETE /api/reminders/:id` from `workers/reminders.ts` (one Durable Object per reminder, named by its id).

`deliver(row, env, now)` sends one reminder and is shared with the free-plan fallback: with `REMINDER_BACKEND = "cron"` the app keeps the same `reminders` table (`REMINDERS_TABLE`) in D1 and a Cron Trigger every 15 minutes sends what is due (see docs/free-plan-checks.md §5). To switch: `npx wrangler d1 create civic-reminders`, add the `REMINDERS_DB` binding shown in `apps/rti/wrangler.jsonc`, set `REMINDER_BACKEND` to `"cron"`.

The browser side is `apps/rti/app/lib/push-client.ts` (`subscribe()`, `addReminder()`, `removeReminder()`; reads `VITE_VAPID_PUBLIC_KEY` at build time) and `apps/rti/public/sw.js`, which picks the notification text from `kind`.

## Tests

`@cloudflare/vitest-pool-workers` 0.23 needs vitest 4 and this repo uses vitest 5, so the tests run the Durable Object in Node: `node:sqlite` stands in for `ctx.storage.sql`, alarms are recorded, and `fetch` is mocked. Each run makes fresh throwaway keys and checks the request is `aes128gcm` with a `vapid` authorization header.
