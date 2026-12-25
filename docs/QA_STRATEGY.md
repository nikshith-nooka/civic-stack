# QA strategy

> **Moved, 2026-12-24 (#69):** MedPrice now lives in [nikshith-nooka/medprice](https://github.com/nikshith-nooka/medprice) and MP Tracker in [nikshith-nooka/mp-tracker](https://github.com/nikshith-nooka/mp-tracker). Parts of this document that describe `apps/medprice` or MP Tracker record the state before the move.

How `main` (82a6697) is tested today, what CI runs, and what is not covered. Counts come from CI run 51532520672 (main, 82a6697) or the commands named.

---

## 1. Test layers

| Layer | Tool | Where | What it covers |
|---|---|---|---|
| Unit (TS) | Vitest 5 | `apps/rti/**/*.test.ts` (13 files: 185 passed + 1 expected fail), `apps/medprice/app/lib/*.test.ts` (5 files, 27), `packages/push` (9), `packages/search` (29), `packages/ui` (9) | Pure logic: draft/appeal text provenance, deadlines, Act data, authority table, i18n completeness, PDF output (`pdfjs-dist` reads it back), IndexedDB store (`fake-indexeddb`), reminder and transcribe handlers, push delivery and retries (Durable Object run in Node with `node:sqlite`), FTS5 search (`node:sqlite`), colour contrast of tokens |
| Eval floors | Vitest | `apps/rti/eval/problems.json` (50), `apps/medprice/eval/strip-queries.json` (100), `apps/medprice/eval/indic-queries.json` (60) | Locked accuracy floors; CI fails if they drop. All three sets are developer-written and say so in `about` |
| Data ingest | pytest | `packages/ingest/tests/` (26 tests) | Row counts with named missing/duplicate/extra serials, golden Act text, the 9 Act corrections, authority list parsing; fixtures in `tests/fixtures/` |
| Generated-file freshness | Vitest file snapshot | `apps/medprice/app/lib/composition.test.ts` | Fails if `compositions.generated.json` is stale |
| End to end | Playwright, Chromium | `e2e/*.spec.ts`, `playwright.config.ts` | Full user journeys per app (see §3) |
| Accessibility | `@axe-core/playwright` | `e2e/ui-demo.spec.ts`, `e2e/rti-pages.spec.ts`, `e2e/rti-i18n.spec.ts`, `e2e/medprice.spec.ts` | `expect(violations).toEqual([])` at 390 and 1280 px, light and dark |
| Performance | Lighthouse 12 | Local only (PR bodies #42, #47, #48) | Not in CI |

### Notable tests

| Test | What it proves |
|---|---|
| `e2e/draft-privacy.spec.ts` | Fills every draft field, downloads the PDF, reloads, then checks that no request the page made carries the applicant's details |
| `apps/rti/app/lib/draft.test.ts` | Every line of a draft is a template sentence, the applicant's input, or a citation from `data/rti-act.json` |
| `apps/medprice/app/lib/medicines.server.parse.test.ts` | The request path calls `parse()` 0 times (free-plan CPU budget, #43) |
| `apps/rti/workers/transcribe.test.ts` | Origin, size, type, language and rate-limit refusals; no `console.*` call in the handler |
| `apps/rti/app/lib/act.test.ts:49` | `test.fails`: a known FTS5 miss ("time limit to reply" → s7(1)); turns red when fixed so it gets noticed |

---

## 2. CI (`.github/workflows/ci.yml`)

Triggers: every pull request and every push to `main`. `permissions: contents: read`. `concurrency` cancels older runs on the same ref.

| Job | Steps | Notes |
|---|---|---|
| `node` | `npm ci` → `npx prettier --check .` → `npx turbo run typecheck lint test build` | On PRs `--affected` (only packages changed since the base); on main everything. Main run: 17/17 tasks |
| `e2e` | `npm ci` → `turbo run build` → cached Chromium install → `npm run e2e -- --reporter=list,html` | Uploads `playwright-report/` on failure (7 days). Main run: 111 passed, 109 skipped |
| `python` | Python 3.11, `pip install -e ".[test]"`, `pytest` in `packages/ingest` | Main run: 26 passed |
| GitGuardian | GitHub app check, not in `ci.yml` | Shown by `gh pr checks 48` |

Local re-run for this audit: `pytest -q` in a Python 3.11.15 venv → **26 passed**. (macOS system Python is 3.9.6, below `requires-python >=3.11`; a 3.11 interpreter was used.)

---

## 3. Playwright setup

| Setting | Value (`playwright.config.ts`) |
|---|---|
| Projects | `rti` → `http://localhost:5174`, `medprice` → `http://localhost:5175` |
| Server | `npm run dev -w @civic/<app> -- --port <port> --strictPort` (the **Vite dev server**, not the built Worker) |
| Reuse server | Locally yes; in CI no (`reuseExistingServer: !process.env.CI`) |
| Browser | Chromium only (`npx playwright install --with-deps chromium` in CI) |
| Projects | `rti` (5174), `medprice` (5175), `home` (5176, runs only `home*.spec.ts`) |
| Production builds | `playwright.prod.config.ts` builds each app and serves it with `vite preview` (RTI 4174, MedPrice 4175, home 4176); `e2e/prod-headers.spec.ts` checks the real response headers (CI job `e2e-prod`, #58, #59) |
| Skips | Each spec skips the other app's project (`test.skip(info.project.name !== …)`); the screenshot block runs only with `SCREENSHOTS=1`. This is where the 109 skips come from |
| AI in dev | `remoteBindings: false` in `apps/rti/vite.config.ts`; `/api/transcribe` is mocked in e2e |

---

## 4. Lighthouse

Not in CI. The PLAN.md target is "Lighthouse mobile ≥ 95 performance and 100 accessibility on every route, measured three times". Recorded runs (all local `vite preview`, 3 runs per route):

| PR | Pages | Perf uncompressed | Perf with local compression proxy | A11y |
|---|---|---|---|---|
| #42 | MedPrice `/`, `/?q=…`, `/m/23` | 85–86 | 97 (gzip) | 100 |
| #47 | RTI `/`, `/draft`, `/cases`, `/act`, `/act/s7(1)` | 77–98 | 96–98 (brotli) | 100 |
| #48 | RTI `/?lang=te`, `/draft?lang=hi` | 67–76 | 92–94 (brotli) | 100 |

Edge compression and edge timings: **NOT VERIFIED** (not deployed).

---

## 5. Flaky-test policy

What the repo does today (from #44 / #47), written down as the policy:

1. A test that fails on main without a code change gets an issue named after the test (example: #44, "Flaky e2e: rti draft-privacy test").
2. Find the root cause; do not add retries or longer timeouts to hide it. #44's cause was Vite re-optimising `pdf-lib`/`fontkit` mid-click on a cold cache; fixed with `optimizeDeps.include` in `apps/rti/vite.config.ts` (#47).
3. Known wrong behaviour that is not yet fixed is kept as `test.fails` with a comment, not deleted or skipped (`act.test.ts:49`).
4. Local failures caused by the environment (network outage, a stuck worker process) are reported as such and are not counted as product failures when CI on the same commit is green. Example: the 4 local timeouts on 82a6697 (see PROJECT_AUDIT.md §4).
5. Playwright retries are not configured (`playwright.config.ts` has no `retries`), so a flaky test shows up as red rather than passing on retry.

---

## 6. Not covered

| Gap | Why it matters |
|---|---|
| Real devices (Android, iPhone) | Voice recording formats, push notifications, PDF download and IndexedDB behaviour differ on phones |
| Safari and Firefox | CI runs Chromium only; iOS Safari `audio/mp4` is mocked in `rti-i18n.spec.ts`, not recorded |
| Live-site smoke tests | Nothing deployed; #15 / #20 define a live sweep (routes, headers, console errors, deployed commit) |
| Durable Object alarms on Cloudflare | Tested in Node with a stand-in; free-plan alarms NOT VERIFIED (`docs/free-plan-checks.md` §5) |
| Workers AI in tests | Mocked; real Whisper only tried by hand (#48) |
| Production authority path accuracy | `authority.test.ts` evals `findAuthority()`, while `/` uses `suggest()` (PROJECT_AUDIT.md G2) |
| Hybrid search recall@5 per app | #5 still open |
| Lighthouse in CI | Local only |
| Load / rate-limit behaviour across isolates | Rate limits are per isolate; not tested beyond one process |
| Translation quality | String completeness is tested (`lang.test.ts`); meaning is not (AI-drafted, needs native review) |
