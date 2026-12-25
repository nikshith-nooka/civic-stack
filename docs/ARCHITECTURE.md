# Architecture

> **Moved, 2026-12-24 (#69):** MedPrice now lives in [nikshith-nooka/medprice](https://github.com/nikshith-nooka/medprice) and MP Tracker in [nikshith-nooka/mp-tracker](https://github.com/nikshith-nooka/mp-tracker). Parts of this document that describe `apps/medprice` or MP Tracker record the state before the move.

How the code on `main` (82a6697) fits together. This describes what exists, not the plan; differences from [PLAN.md](PLAN.md) are called out. Audit and gaps: [PROJECT_AUDIT.md](PROJECT_AUDIT.md).

---

## 1. Components

| Component | Path | What it is |
|---|---|---|
| RTI Saathi | `apps/rti` | React Router v7 (framework mode, SSR) app on a Cloudflare Worker named `civic-rti` (`apps/rti/wrangler.jsonc`) |
| MedPrice | `apps/medprice` | React Router v7 app on a Worker named `civic-medprice` (`apps/medprice/wrangler.jsonc`) |
| Home page | `apps/home` | **Planned** (#49). Not on main |
| MP Tracker | — | **Paused** (#21). No code |
| `@civic/ui` | `packages/ui` | Shared primitives (`primitives.tsx`), focus/reduced-motion CSS (`ui.css`), `useReducedMotion`, `startViewTransition` (`motion.ts`). Each app sets its own colour tokens |
| `@civic/push` | `packages/push` | VAPID Web Push (`@block65/webcrypto-web-push`) and the `Reminders` Durable Object class |
| `@civic/search` | `packages/search` | FTS5 schema/BM25 `keyword()`, plus bge-m3/Vectorize/reranker hybrid `search()`. Only `schema` and `keyword` are imported by an app, and not from a route (PROJECT_AUDIT.md G1) |
| `civic-ingest` | `packages/ingest` | Python 3.11 CLI: government PDF/HTML → `data/*.json` with row-count checks. Run by hand; not part of the build |
| Data | `data/` | `jan-aushadhi.json`, `public-authorities.json`, `rti-act.json`, `raw/rti-act-2005.txt` (see [DATA_SOURCES.md](DATA_SOURCES.md)) |
| Spike | `spikes/free-plan` | Throwaway Worker from #3. Not a workspace, not built, not in CI |

---

## 2. System context

```mermaid
flowchart LR
  user([Person on a phone or desktop browser])

  subgraph CF[Cloudflare Workers - free plan, not yet deployed]
    rti[civic-rti Worker<br/>apps/rti/workers/app.ts]
    med[civic-medprice Worker<br/>apps/medprice/workers/app.ts]
    remdo[(Reminders Durable Object<br/>SQLite storage)]
    ai[Workers AI<br/>whisper-large-v3-turbo]
    cron[[Cron trigger */15 min]]
  end

  push[Browser push services<br/>FCM, Mozilla, Apple, Windows]
  idb[(IndexedDB on the device<br/>drafts and cases)]

  user -- HTML, POST /, /api/* --> rti
  user -- GET /?q=, /m/:code --> med
  user <--> idb
  rti -- binding AI --> ai
  rti -- binding REMINDERS --> remdo
  cron --> rti
  remdo -- Web Push, VAPID --> push
  push --> user

  subgraph build[Build time, in git]
    data[data/*.json]
    gen[compositions.generated.json]
  end
  data -. imported into the Worker bundle .-> rti
  data -. imported .-> med
  gen -. imported .-> med
```

No database or vector index is bound to either Worker. All reference data is JSON bundled into the Worker at build time.

---

## 3. Cloudflare bindings and configuration

| Setting | RTI (`apps/rti/wrangler.jsonc`) | MedPrice (`apps/medprice/wrangler.jsonc`) |
|---|---|---|
| `main` | `./workers/app.ts` | `./workers/app.ts` |
| `compatibility_date` / flags | 2026-12-17, `nodejs_compat` | 2026-12-17, `nodejs_compat` |
| `observability.enabled` | true | true |
| `ai` | `AI` (Whisper, used by `/api/transcribe`) | — |
| `durable_objects` | `REMINDERS` → class `Reminders` (exported from `workers/app.ts`, defined in `packages/push/index.ts`); migration `v1` `new_sqlite_classes` | — |
| `triggers.crons` | `*/15 * * * *` → `scheduled()` → `sendDue()`; returns at once unless `REMINDER_BACKEND = "cron"` | — |
| `vars` | `REMINDER_BACKEND = "do"`, `VAPID_SUBJECT = "https://rti.nikshith.cv"` | — |
| Secrets (not in git) | `VAPID_PRIVATE_KEY`, `VAPID_PUBLIC_KEY` via `wrangler secret put`; `.dev.vars` locally (gitignored) | — |
| D1 / Vectorize | None. The `REMINDERS_DB` D1 binding is a commented-out line for the cron fallback | None |
| Routes / custom domains | None configured | None configured |

Dev note: `apps/rti/vite.config.ts` sets `remoteBindings: false`, so in `vite dev` and e2e the `AI` binding is not live and `/api/transcribe` answers 502 (e2e mocks it).

---

## 4. Routes and API

### RTI Saathi (`apps/rti/app/routes.ts`, `apps/rti/workers/app.ts`)

| Path | Method | Where it runs | Data |
|---|---|---|---|
| `/` | GET; POST (form action) | Server: `action` in `routes/home.tsx` → `suggest()` (`lib/authority.server.ts`) | Problem text is POSTed so it stays out of the URL; answer is an authority + ministry from `data/public-authorities.json`, or the state-matter message |
| `/draft` | GET | Client: form, live sheet preview, PDF | IndexedDB (`lib/store.ts`); `lib/draft.ts`; PDF via lazy `lib/pdf.ts` |
| `/cases` | GET | Client | IndexedDB list, export/import JSON backup, delete with confirm |
| `/cases/:id` | GET | Client | `lib/deadlines.ts` calendar; "Remind me" → `push-client.ts` |
| `/cases/:id/appeal` | GET | Client | `lib/appeal.ts`; PDF |
| `/act` | GET | Server `loader` | `data/rti-act.json` section list |
| `/act/:unit` | GET | Server `loader` | One unit with citation and DoPT source link |
| `/about` | GET | Server | Static text, sources, privacy |
| `/_ui` | GET | Server | Component demo used by `e2e/ui-demo.spec.ts` |
| `*` | GET | Server `loader` | Real HTTP 404 (`routes/not-found.tsx`) |
| `/api/reminders` | POST | Worker, before React Router | `workers/reminders.ts` → `{id}` 201 |
| `/api/reminders/:id` | DELETE | Worker | 204 |
| `/api/transcribe?lang=en\|hi\|te` | POST | Worker | `workers/transcribe.ts` → `{text}` |
| any `?lang=xx` | — | Worker | Sets the `lang` cookie (`app/i18n/lang.ts` `langCookie`) |

### MedPrice (`apps/medprice/app/routes.ts`)

| Path | Method | Where it runs | Data |
|---|---|---|---|
| `/` and `/?q=` | GET | Server `loader` (`routes/home.tsx`) → `search()` in `lib/medicines.server.ts`; client re-fetches as you type (250 ms debounce, per #42) | In-memory index of 2,111 rows |
| `/m/:drugCode` | GET | Server `loader` (`routes/medicine.tsx`) → `medicine()` | 404 for unknown codes |
| `/_ui` | GET | Server | Component demo |

MedPrice has no `/api/*` routes and no bindings.

---

## 5. RTI Saathi request and data flow

```mermaid
flowchart TD
  req[Request] --> w[workers/app.ts fetch]
  w --> nonce[Make 16-byte nonce]
  nonce --> r{Path?}
  r -- /api/reminders* --> rem[handleReminders<br/>Origin check, rate limit,<br/>strict JSON validation]
  r -- /api/transcribe --> tr[handleTranscribe<br/>Origin, rate limit, type, 2 MB cap]
  r -- other --> rr[React Router handler<br/>loaders/actions, SSR with nonce]
  rem --> st{REMINDER_BACKEND}
  st -- do --> dobj[(Reminders DO<br/>one per reminder id)]
  st -- cron --> d1[(D1 REMINDERS_DB<br/>not created)]
  tr --> whisper[env.AI.run whisper-large-v3-turbo]
  rr --> json[(data/*.json in the bundle)]
  rem --> sec[secure: CSP + headers]
  tr --> sec
  rr --> sec
  sec --> cookie[append lang cookie if ?lang=]
  cookie --> resp[Response]

  dobj -- alarm at due_at --> deliver[deliver: Web Push]
  cronT[[cron */15]] --> sendDue[sendDue: no-op when backend = do]
```

### On-device part

```mermaid
flowchart LR
  form["/draft questions"] --> build[buildDraft<br/>templates.ts + Act units]
  build --> sheet[Sheet preview]
  build --> pdf[draftToPdf<br/>pdf-lib + fontkit 3<br/>fonts from /fonts]
  form --> idb[(IndexedDB 'rti' / 'cases')]
  idb --> cases["/cases and /cases/:id"]
  cases --> dl[deadlines.ts<br/>UTC+05:30 dates]
  cases -- Remind me --> sub[push-client subscribe<br/>registers /sw.js]
  sub -- subscription, due_at, kind --> api[POST /api/reminders]
  idb <--> backup[Export / import JSON file]
```

- Drafts and cases live only in IndexedDB (`apps/rti/app/lib/store.ts`: database `rti`, store `cases`). `store.ts` makes no network call.
- The PDF is built in the browser (`apps/rti/app/lib/pdf.ts`). It fetches only font files from `/fonts`. `e2e/draft-privacy.spec.ts` checks that no request carries the applicant's details.
- The case keeps the reminder ids returned by the server so they can be cancelled (`Case.reminders`).

### Push reminder flow

```mermaid
sequenceDiagram
  participant P as Phone (case page)
  participant SW as sw.js
  participant W as RTI Worker
  participant DO as Reminders DO
  participant PS as Push service
  P->>SW: register /sw.js, pushManager.subscribe(VAPID public key)
  P->>W: POST /api/reminders {subscription, due_at, kind}
  W->>W: Origin, rate limit, validate (push host allow-list, key sizes, due within 400 days)
  W->>DO: schedule({id, subscription, dueAt, kind})
  W-->>P: 201 {id}
  Note over DO: alarm at MIN(due_at)
  DO->>PS: Web Push, payload {id, kind}, aes128gcm + VAPID
  PS->>SW: push
  SW->>P: notification text chosen on the device from kind
  Note over DO: 2xx/404/410 → delete, else retry hourly, max 24 attempts
```

Server-side state per reminder: `id, subscription (endpoint + keys), due_at, kind, attempts` (`REMINDERS_TABLE` in `packages/push/index.ts`). No names, no RTI text.

---

## 6. MedPrice request and data flow

```mermaid
flowchart TD
  start[Worker start] --> idx[buildIndex rows + compositions.generated.json<br/>medicines.server.ts]
  req[GET /?q=text] --> w[workers/app.ts]
  w --> rr[React Router loader]
  rr --> q[query.ts: Hindi/Telugu script table,<br/>romanised words, synonyms]
  q --> m[match.ts: salt keys, strengths, form,<br/>typos, sound-alike]
  idx --> m
  m --> g[format.ts: group by salt set into pockets]
  g --> html[SSR HTML]
  html --> h[securityHeaders: nonce CSP + headers]
  h --> resp[Response]
  req2[GET /m/:drugCode] --> w
  rr --> med[medicine: entry + other strengths, or 404]
```

- The index is built when the Worker module loads, not per request (#45). `parse()` is never called on the request path (`medicines.server.parse.test.ts`).
- The client bundle does not include the medicine list (per #42).
- No prices are shown: PMBI's price list needs permission ([DATA_SOURCES.md](DATA_SOURCES.md)).

---

## 7. Build-time data

| Artifact | Made by | Used by | Kept fresh by |
|---|---|---|---|
| `data/jan-aushadhi.json` | `python -m civic_ingest jan-aushadhi <pdf> --expected 2111` | MedPrice | Manual re-run; no scheduled job |
| `data/public-authorities.json` | `civic_ingest/rti_authorities.py` | RTI `/` | Manual |
| `data/rti-act.json` | `python -m civic_ingest rti-act data/raw/rti-act-2005.txt` + `rti_act_corrections.py` | RTI `/act`, draft citations | Manual |
| `apps/medprice/app/lib/compositions.generated.json` | `npx vitest run --root app/lib -u` (file snapshot in `composition.test.ts`) | MedPrice index | CI fails if stale |

Each `data/*.json` has a `meta` block with `source_url`, `sha256` and a date (`fetched_on`, or `as_on` for the Act).

---

## 8. Languages

- RTI: English, Hindi, Telugu (`apps/rti/app/i18n/`). Language comes from `?lang=` or the `lang` cookie, read by the root loader on the server. The application/appeal text and the PDF stay in English (#48).
- MedPrice: English UI; accepts Hindi/Telugu script and romanised queries through `query.ts`.

---

## 9. Differences from PLAN.md

| PLAN.md says | On main |
|---|---|
| API with Hono inside the Worker | Plain `fetch` dispatch in `apps/rti/workers/app.ts` |
| D1 + Drizzle | No D1 bound; no Drizzle |
| Vectorize + bge-m3 + reranker | Library code only (`packages/search`); not bound or called |
| Offline service worker, installable PWA | `sw.js` handles push only; no manifest |
| Weekly data refresh in GitHub Actions | Not present |
| Lighthouse CI | Not present (local runs only) |
