# Security

> **Moved, 2026-12-24 (#69):** MedPrice now lives in [nikshith-nooka/medprice](https://github.com/nikshith-nooka/medprice) and MP Tracker in [nikshith-nooka/mp-tracker](https://github.com/nikshith-nooka/mp-tracker). Parts of this document that describe `apps/medprice` or MP Tracker record the state before the move.

Security-relevant behaviour of the code on `main` (82a6697), read from the source. Nothing is deployed, so every statement is about code and local runs; behaviour on Cloudflare's edge is **NOT VERIFIED**. No certification or compliance claim is made.

To report a problem: open an issue on github.com/nikshith-nooka/civic-stack (no private channel is set up; do not post exploit details publicly until fixed).

---

## 1. Threat model in one table

| Asset | Where | Main risks | Main controls |
|---|---|---|---|
| RTI drafts, case details, applicant name/address | IndexedDB on the device only | XSS reading IndexedDB; accidental upload | Nonce CSP; no server API accepts draft content; privacy e2e test |
| Push subscription + due time + kind | Reminders Durable Object (server) | Abuse of the reminder API to spam push endpoints or fill storage | Origin check, strict validation, push-host allow-list, 400-day cap, per-IP limit |
| Voice audio | Sent once to `/api/transcribe`, passed to Workers AI | Cost abuse of the free AI allowance; logging of speech | Origin check, 2 MB cap, type/lang allow-lists, 20/hour per IP, quota back-off, no logging |
| VAPID private key | Cloudflare secret | Leak lets others send pushes as the app | `wrangler secret put` only; `.dev.vars*` gitignored |
| MedPrice queries | URL `?q=` | Medicine names in request logs | No server storage; see §6 |

---

## 2. HTTP security headers

Set by the Worker on every response it makes.

| Header | RTI (`apps/rti/workers/app.ts` `secure()`) | MedPrice (`apps/medprice/workers/app.ts` `securityHeaders()`) |
|---|---|---|
| `Content-Security-Policy` | `default-src 'self'`; `script-src 'self' 'nonce-…'`; `style-src 'self' 'unsafe-inline'`; `img-src 'self' data: blob:`; `font-src 'self'`; `connect-src 'self'` (+ `ws:` in dev); `worker-src 'self'`; `object-src 'none'`; `base-uri 'none'`; `form-action 'self'`; `frame-ancestors 'none'` | Same shape, but `style-src 'self'` in production (`'unsafe-inline'` only in dev), `img-src 'self' data:`, no `worker-src` line |
| `X-Content-Type-Options` | `nosniff` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(self), geolocation=(), payment=(), usb=()` | `camera=(), microphone=(), geolocation=(), payment=(), usb=()` |
| `Strict-Transport-Security` | `max-age=31536000` (#58) | `max-age=31536000` (#58) |

- **Nonce:** 16 random bytes from `crypto.getRandomValues`, base64, new per response; passed to React Router through `AppLoadContext.nonce` (`apps/rti/app/nonce.ts`).
- **RTI `style-src 'unsafe-inline'`:** the stylesheet is inlined into each page for first-paint speed (`Css` context in `apps/rti/app/nonce.ts`, #47). Scripts still need the nonce.
- **Static assets:** `apps/rti/public/_headers` adds `nosniff`, `Referrer-Policy` and cache headers for `/assets/*` and `/fonts/*`. MedPrice has no `_headers` file. Whether the Worker's CSP also applies to static assets served by Cloudflare's asset handler is **NOT VERIFIED** (not deployed).
- **HSTS:** `max-age=31536000` without `includeSubDomains` or `preload`, set by each Worker (RTI and MedPrice in #58, the homepage in #59).
- **Homepage (`apps/home/workers/app.ts`):** ships no JavaScript, so its CSP is `default-src 'none'; script-src 'none'; connect-src 'none'`, with `style-src`, `img-src` and `font-src` `'self'`, `base-uri 'none'`, `form-action 'none'` and `frame-ancestors 'none'`, plus the same `nosniff`, `Referrer-Policy`, `Permissions-Policy` and HSTS headers.
- **Tests:** `e2e/prod-headers.spec.ts` checks these headers on the production builds of all three apps (`npm run e2e:prod`, CI job `e2e-prod`, #58 and #59). `e2e/rti-pages.spec.ts` and `e2e/medprice.spec.ts` also check them on the dev server.

---

## 3. API endpoints (RTI only)

MedPrice has no API endpoints. RTI's two APIs are handled in the Worker before React Router (`apps/rti/workers/app.ts`).

### `POST /api/reminders`, `DELETE /api/reminders/:id` (`apps/rti/workers/reminders.ts`)

| Control | Value |
|---|---|
| Methods | POST without id, DELETE with id; else 405 |
| Origin | Must equal the request URL's origin, else 403 |
| Rate limit | 30 requests per IP per hour (`RATE_LIMIT`, `RATE_WINDOW_MS`), keyed on `CF-Connecting-IP` → 429 |
| Content type / size | `application/json`; `Content-Length` and actual text ≤ 4,096 bytes → 415 / 413 |
| Body shape | Exactly `{subscription, due_at, kind}`; `kind` in `REMINDER_KINDS`; `due_at` integer epoch ms within the next 400 days |
| Push endpoint | `https:`, no port or credentials, ≤ 1,024 chars, host in an allow-list (FCM, Mozilla, Apple, `*.notify.windows.com`) — limits use of the Worker as a request relay |
| Keys | `p256dh` 80–100 and `auth` 16–32 base64url chars |
| Id for DELETE | UUID v4 regex, else 400. Ids are server-generated `crypto.randomUUID()`, so knowing one is the only way to cancel it |
| Stored | `id, subscription {endpoint, keys}, due_at, kind, attempts` only; `expirationTime` forced to null |
| Retries | Hourly, max 24 attempts; 404/410 deletes the subscription (`packages/push/index.ts`) |

### `POST /api/transcribe?lang=en|hi|te` (`apps/rti/workers/transcribe.ts`)

| Control | Value |
|---|---|
| Method / Origin | POST only (405); same-origin only (403) |
| Rate limit | 20 recordings per IP per hour (`VOICE_LIMIT`) → 429 |
| Language | `en`, `hi`, `te` only → 400 |
| Content type | `audio/webm`, `audio/mp4`, `audio/x-m4a`, `audio/ogg`, `audio/wav` (codec params ignored) → 415 |
| Size | 2 MB (`MAX_AUDIO`), checked by `Content-Length` and by reading the stream with a cap → 413 |
| Empty body | 400 |
| Quota | On a Workers AI quota error, returns 503 `resting` until the next 00:00 UTC (per isolate) |
| Errors | Responses name only the kind of failure (`failed`, `resting`); no audio or text |
| Logging | No `console.*` in the handler; `transcribe.test.ts` spies on console to check |
| Storage | None; the response is `{text}` |

---

## 4. Rate limits

| Endpoint | Limit | Implementation |
|---|---|---|
| `/api/reminders` | 30 / IP / hour | `fixedWindow()` in `apps/rti/workers/reminders.ts` |
| `/api/transcribe` | 20 / IP / hour | Same `fixedWindow()` |
| Pages, RTI `POST /` action, MedPrice search | None in code | Cloudflare platform defaults only |

`fixedWindow()` is an in-memory `Map` **per isolate**; the map is cleared above 10,000 IPs. A client hitting many isolates gets more than the limit. The code comment names the upgrade: the Workers Rate Limiting binding. No Cloudflare WAF or rate-limiting rules are configured in the repo.

---

## 5. Secrets

| Secret | How it is set | Where read |
|---|---|---|
| `VAPID_PRIVATE_KEY` | `npx wrangler secret put VAPID_PRIVATE_KEY` (comment in `apps/rti/wrangler.jsonc`; `packages/push/README.md`) | `deliver()` in `packages/push/index.ts` |
| `VAPID_PUBLIC_KEY` | Secret or var (not secret by nature) | Same |
| `VITE_VAPID_PUBLIC_KEY` | Build-time env for the client | `apps/rti/app/lib/push-client.ts` |
| Local dev | `.dev.vars` (pattern `.dev.vars*` in `.gitignore`) | wrangler/vite dev |

No secrets are in `wrangler.jsonc` or the repo. GitGuardian runs as a PR check (seen on `gh pr checks 48`). None of the keys have been created yet (reminders cannot be sent until they are).

---

## 6. Personal data: device vs server

| Data | On the device | On the server | Notes |
|---|---|---|---|
| RTI applicant name, address, questions, case dates | IndexedDB `rti` / `cases` (`apps/rti/app/lib/store.ts`); optional JSON backup file the person downloads | **None** | `e2e/draft-privacy.spec.ts` checks no request carries these |
| RTI problem text on `/` | — | Processed in the `/` action, not stored; sent by POST so it is not in the URL | `apps/rti/app/routes/home.tsx` |
| Generated PDF | Made and downloaded in the browser | None | `apps/rti/app/lib/pdf.ts` |
| Push subscription, due time, kind | Reminder ids kept in the case record | Reminders Durable Object until sent or cancelled (max 24 hourly retries after due) | No names or RTI text (`packages/push/README.md`) |
| Voice recording | Recorded in the browser, up to 60 s | Passed to Workers AI for the request only; not stored or logged by this code | Workers AI's own data handling: see Cloudflare's terms (NOT VERIFIED here) |
| Language choice | `lang` cookie: `HttpOnly; SameSite=Lax; Path=/; Max-Age=1 year; Secure` on https | Read per request | `apps/rti/app/i18n/lang.ts` |
| MedPrice search text | — | In the GET URL `?q=`, not stored by the app | Workers observability is enabled; whether request URLs (and so queries) appear in Workers Logs is **NOT VERIFIED** (not deployed) |

When a case is deleted, its reminders are cancelled on the server (`removeReminder` in `apps/rti/app/routes/cases.tsx`; failures are ignored).

---

## 7. Logging

| Where | What is logged |
|---|---|
| `apps/*/wrangler.jsonc` | `observability.enabled: true` (Workers Logs: invocation metadata). Comment in RTI config: "Logs carry no request bodies; /api/transcribe logs nothing of the audio." |
| `apps/rti/workers/*.ts` | No `console.*` calls |
| `apps/rti/app/root.tsx:153` | `console.error(error)` in the error boundary for non-404 errors |
| `apps/*/app/entry.server.tsx` | `console.error(error)` for render errors after the shell is sent |

Policy in practice: never log request bodies, audio, transcripts or draft content; error responses carry only an error kind.

---

## 8. Dependencies and supply chain

| Control | State |
|---|---|
| Lockfile | `package-lock.json` committed; CI uses `npm ci` |
| Secret scanning | GitGuardian GitHub app check on PRs |
| Dependency vulnerability scanning | `npm audit --omit=dev --audit-level=high` in the CI `node` job, and weekly Dependabot updates for npm and GitHub Actions (`.github/dependabot.yml`), both added in #58 |
| Workflow permissions | `contents: read` (`ci.yml`) |
| Third-party runtime requests | None: fonts self-hosted, no analytics, no CDN scripts (CSP `default-src 'self'`) |
| Install scripts | `npm ci` warns that `workerd`'s postinstall needs approval (seen in this audit's `npm ci`) |

---

## 9. Known gaps

| Gap | Suggested fix |
|---|---|
| Rate limits are per isolate | Workers Rate Limiting binding if abuse appears |
| No rate limit on page routes (RTI `POST /`, MedPrice `?q=`) | Rely on CPU limits now; add if abuse appears |
| Production CSP not exercised by e2e | Run a header check against the built Worker |
| Edge behaviour (headers on static assets, logs content) | Check in the live sweep of #15 / #20 |
| Backup JSON import trusts shape checks only | `importAll()` validates shape (`isCase`); content is the person's own file |
| Workers AI data handling for audio | Read and record Cloudflare's terms before release |
