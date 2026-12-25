# Project audit

> **Moved, 2026-12-24 (#69):** MedPrice now lives in [nikshith-nooka/medprice](https://github.com/nikshith-nooka/medprice) and MP Tracker in [nikshith-nooka/mp-tracker](https://github.com/nikshith-nooka/mp-tracker). Parts of this document that describe `apps/medprice` or MP Tracker record the state before the move.

State of `main` at **82a6697** ("Telugu, Hindi and voice input (#48)"), checked on 2026-12-24.
Every row points to a file, a PR or a command. Anything not checked is marked **NOT VERIFIED** with the reason.

Related documents: [ARCHITECTURE.md](ARCHITECTURE.md), [IMPLEMENTATION_ROADMAP.md](IMPLEMENTATION_ROADMAP.md), [TECH_STACK.md](TECH_STACK.md), [QA_STRATEGY.md](QA_STRATEGY.md), [SECURITY.md](SECURITY.md), [DATA_SOURCES.md](DATA_SOURCES.md).

---

## 1. Summary

| Area | State |
|---|---|
| Apps | `apps/rti` (RTI Saathi) and `apps/medprice` (MedPrice): React Router v7 on Cloudflare Workers. `apps/home` (#49) and MP Tracker (#21) do not exist yet. |
| Live sites | **Not deployed.** `curl https://rti.nikshith.cv` and `curl https://medprice.nikshith.cv` both exit 6 ("Could not resolve host"), run 2026-12-24 08:00 UTC. Deploys wait for the owner's OK (#15, #20). |
| CI on main 82a6697 | Green: run 51532520672 — `node` (17/17 turbo tasks), `python` (26 passed), `e2e` (111 passed, 109 skipped). GitGuardian check also runs on PRs (e.g. PR #48). |
| Merged PRs | 21 (#22–#48; numbers 29, 30, 35, 36, 43, 44 are issues, not PRs). |
| Open issues | #5, #15, #16, #20, #21, #49, #50 |
| Remote branches left after merge | **0.** `git ls-remote --heads origin` lists only `main`. Nothing to delete. |

---

## 2. Merged PRs: what was delivered

"Verified" means the code on main was opened and read, not only the PR text. Test counts are from `grep -c "test(\|it("` or from the PR's own evidence where marked.

| PR | Issue fixed | Delivered (verified on main) | Tests covering it |
|---|---|---|---|
| #22 | #1 | `docs/PLAN.md`, README link and "not an official government site" line | None (docs) |
| #23 | #7 | `docs/sources.md` (13 sources with VERIFIED / NOT VERIFIED), `data/raw/rti-act-2005.txt`. SHA-256 of the txt is `6556ed59…b009` (`shasum -a 256` run for this audit; matches `data/rti-act.json` meta) | None (docs and data) |
| #24 | #2 | npm workspaces + Turborepo (`package.json`, `turbo.json`), strict TS (`tsconfig.base.json`), ESLint flat config, Prettier, `.github/workflows/ci.yml` with `node` and `python` jobs | CI itself |
| #25 | Part of #5 (issue still open) | `packages/search/index.ts`: `schema`, `toMatch`, `keyword` (D1 FTS5 BM25), `semantic` (bge-m3 + Vectorize), `fuse` (RRF), `rerank` (bge-reranker-base), `search` (hybrid with keyword-only fallback), `recallAtK`. **No app calls `search`, `semantic` or `rerank`; see gap G1.** | `packages/search/index.test.ts` (29 tests, node:sqlite FTS5, mocked AI/Vectorize) |
| #26 | #3 | `spikes/free-plan/` (not a workspace, not in CI) and `docs/free-plan-checks.md`: D1 FTS5, Vectorize + bge-m3, reranker, Whisper PASS on the free plan via `wrangler dev --remote`; Durable Object alarm NOT VERIFIED on the free plan. D1 and Vectorize `civic-spike` resources left in the owner's account | Manual run, output in the doc |
| #27 | #4 (refs #16) | `packages/ingest/civic_ingest/{source,pdf_table,checks,__main__}.py`; `data/jan-aushadhi.json` with 2,111 rows (source title says 2,110; extra row s_no 2111 "Insulin Pen") | `packages/ingest/tests/test_jan_aushadhi.py`, `test_row_count.py` |
| #28 | #6 | `packages/ui` (Button, Field, Dialog, Toast, SkipLink, VisuallyHidden, `useReducedMotion`, `startViewTransition`), self-hosted OFL fonts in each app's `public/fonts`, `packages/push` (VAPID Web Push + `Reminders` Durable Object) | `packages/ui/index.test.ts`, `contrast.test.ts` (9 tests total); `packages/push/index.test.ts`; `e2e/ui-demo.spec.ts` |
| #31 | #8 | `civic_ingest/rti_act.py` → `data/rti-act.json` (31 sections, 2 schedules, 209 units with citations); `apps/rti/app/lib/act.ts` | `packages/ingest/tests/test_rti_act.py` (golden text); `apps/rti/app/lib/act.test.ts` (7, one `test.fails`, see G5) |
| #32 | #30 | `packages/push/index.ts`: `MAX_ATTEMPTS = 24`, hourly `RETRY_MS`, `attempts` column with guarded `ALTER TABLE` | `packages/push/index.test.ts` (9 tests) |
| #33 | #17 | `apps/medprice/app/lib/composition.ts` (parser), `match.ts` (ranking, Levenshtein typos), `eval/strip-queries.json` (100 developer-written queries) | `composition.test.ts`, `match.test.ts` (floors: parse ≥ 2,058 of 2,111; held-out top-1 45/50, top-5 47/50 per PR) |
| #34 | #29 | `e2e` job in `ci.yml`: build, Playwright Chromium, `npm run e2e`, HTML report artifact on failure | CI itself |
| #37 | #9 | `civic_ingest/rti_authorities.py` → `data/public-authorities.json` (2,923 distinct; page states 2,932; 2,922 / 2,931 after the PR #78 refresh); `apps/rti/app/lib/authority.ts` (keyword table in en/hi/te, `findAuthority`); `apps/rti/eval/problems.json` (50 developer-written) | `test_rti_authorities.py`; `authority.test.ts` (6; eval of `findAuthority`, see G2) |
| #38 | #10 | `apps/rti/app/lib/templates.ts`, `draft.ts` (`buildDraft`, every sentence tied to Act units / Rules r.3–5) | `draft.test.ts` (14 `test` calls; 46 cases per PR, parametrised) |
| #39 | #35 | `civic_ingest/rti_act_corrections.py` (9 reviewed corrections, each must match exactly once); `data/rti-act.json` regenerated | `test_rti_act.py` |
| #40 | #12 | `deadlines.ts` (s7(1) 30 days, 48 h proviso, s5(2) +5 days, s19(1)), `appeal.ts`, `workers/reminders.ts` (`POST/DELETE /api/reminders`, `do`/`cron` backends), `public/sw.js`, `push-client.ts`, wrangler DO binding + cron | `deadlines.test.ts` (11), `appeal.test.ts` (12), `workers/reminders.test.ts` (13), `sw.test.ts` (2) |
| #41 | #11 | `pdf.ts` (pdf-lib + fontkit 3, Noto WOFF subsets, Hindi/Telugu shaping), `store.ts` (raw IndexedDB, export/import JSON) | `pdf.test.ts` (6), `store.test.ts` (3, fake-indexeddb), `e2e/draft-privacy.spec.ts` |
| #42 | #18, #19 | MedPrice `/` (GET search, works without JS) and `/m/:drugCode` (404 for unknown codes), blister design, nonce CSP in `apps/medprice/workers/app.ts` | `format.test.ts`, `medicines.server.test.ts`, `e2e/medprice.spec.ts` (incl. axe) |
| #45 | #43 | `compositions.generated.json` (precomputed parse), index built at Worker start, static server-build import in `apps/medprice/workers/app.ts` | `medicines.server.parse.test.ts` (request path calls `parse` 0 times), file snapshot in `composition.test.ts` |
| #46 | #36 | `apps/medprice/app/lib/query.ts` (Devanagari/Telugu table, romanised words, 22 synonyms), sound-alike and one-word-left-out matching in `match.ts`, `eval/indic-queries.json` (60) | `match.test.ts` |
| #47 | #14, #44 | All RTI pages in the "government file" design; `/` POST action → `authority.server.ts` `suggest()`; `/cases`, `/cases/:id`, `/cases/:id/appeal`, `/act`, `/act/:unit`, `/about`, 404; CSP nonce in `apps/rti/workers/app.ts`; inlined CSS; `optimizeDeps` fix for the flaky test (#44) in `apps/rti/vite.config.ts` | `authority.server.test.ts` (3), `case.test.ts` (2), `e2e/rti-pages.spec.ts` (incl. 44 axe runs per PR) |
| #48 | #13 | `apps/rti/app/i18n/{en,hi,te,lang}.ts` (hi/te marked "AI-drafted", 262 strings in `docs/translations-review.md`); `lang` cookie set in the Worker; Speak button (`components/speak.tsx`); `workers/transcribe.ts` (Whisper, hardened); `"ai"` binding in `apps/rti/wrangler.jsonc` | `lang.test.ts` (7), `workers/transcribe.test.ts` (12), `e2e/rti-i18n.spec.ts` |

### Main CI history during the merges

From `gh run list --branch main`: runs for #41, #42 and #46 failed and several were cancelled by newer pushes (`concurrency: cancel-in-progress`). The #46 failure was the `e2e` job: `draft-privacy.spec.ts` timed out waiting for the PDF download (run 51523127883). Root cause and fix are in #47 (issue #44). The last two runs on main (#47, #48) are green.

---

## 3. Open issues and milestones

From `gh issue list` and `gh api repos/…/milestones` on 2026-12-24. No milestone has a due date.

| Milestone | Open issues | Notes |
|---|---|---|
| M1: Repository audit and foundation | #50 (this audit) | |
| M2: RTI Saathi completion | none | All RTI build issues (#8–#14) are closed; deploy is in M7 |
| M3: MedPrice completion | #16 | Data is in `data/jan-aushadhi.json` (2,111 rows); the issue's "exactly 2,110 rows" no longer matches the source (see G7) |
| M4: MP Tracker development | #21 | Paused: data licence (TCPD) and sansad.in permission |
| M5: Shared infrastructure | #5, #49 | #5: per-app recall@5 sets in CI not done; #49: `apps/home` not started on main |
| M6: Testing and security | none | Gaps in [QA_STRATEGY.md](QA_STRATEGY.md) §6 and [SECURITY.md](SECURITY.md) §8 have no issues yet |
| M7: Production deployment | #15, #20 | Wait for the owner's OK |

---

## 4. Baseline on 82a6697

| Check | Result | Where run |
|---|---|---|
| `npm ci` | OK | Coordinator, local Mac (scratch copy) |
| `typecheck`, `lint`, `format:check`, `build` | exit 0 | Coordinator, local Mac |
| Unit tests (vitest) | medprice 27 passed (5 files); rti 185 passed + 1 expected fail (13 files); push 9; search 29; ui 9 | Coordinator, local Mac; same counts in CI run 51532520672 for push/medprice/search |
| Python ingest (pytest) | **26 passed** in 0.08 s | This audit: Python 3.11.15 venv, `pip install -e ".[test]" && pytest -q` in `packages/ingest`. CI run 51532520672 also shows 26 passed |
| Playwright e2e, local | 107 passed, 4 failed, 109 skipped, 37 min | Coordinator, local Mac. The 4 failures were timeouts during a local network outage, plus "worker-0 process did not exit within 300000ms… force-killed". **Local-environment failures** |
| Playwright e2e, CI | 111 passed, 109 skipped | CI run 51532520672 (main). The 109 skips are each spec's `test.skip` for the other app's project plus the `SCREENSHOTS=1`-only block |
| Live sites | Do not resolve (curl exit 6) | This audit |

---

## 5. Gaps and technical debt

| # | Finding | Evidence | Impact |
|---|---|---|---|
| G1 | **The hybrid search path is not used in production.** Neither app binds `VECTORIZE`, a D1 database or (for MedPrice) `AI`. `@civic/search` `search()`, `semantic()` and `rerank()` are called only in `packages/search/index.test.ts`. `keyword()` is called only by `findAuthority()` in `apps/rti/app/lib/authority.ts`, which no route calls. `actStatements()` in `act.ts` is also unused by routes. | `apps/rti/wrangler.jsonc` (bindings: `AI`, `REMINDERS`, cron; no `d1_databases`, no `vectorize`); `apps/medprice/wrangler.jsonc` (no bindings); `grep -rn "findAuthority\|actStatements" apps` | PLAN.md §3 lists D1 + Vectorize + reranker as the stack; the shipped code does not use them. Hindi/Telugu meaning search in RTI rests on the hand-written keyword table only. |
| G2 | **What RTI uses in production:** `/` POST action → `suggest()` in `apps/rti/app/lib/authority.server.ts`: the hand-written table, then authorities whose every name word appears in the problem (in-memory over the 2,923 names; 2,922 after PR #78). No BM25. The eval in `authority.test.ts` measures `findAuthority()` (table + BM25), not `suggest()`. | Measured for this audit with a scratch vitest file calling `suggest()` on `apps/rti/eval/problems.json`: **dev top-1 25/25, top-3 25/25; held-out top-1 23/25, top-3 23/25.** `findAuthority()` per its test: held-out top-1 ≥ 24, top-3 25 | The production path is one held-out case worse at top-1 and two worse at top-3 than the tested path, and its score is not locked by a test. |
| G3 | **What MedPrice uses in production:** its own matcher, `apps/medprice/app/lib/match.ts` over an in-memory index built at Worker start from `data/jan-aushadhi.json` + `compositions.generated.json` (`medicines.server.ts`). No D1, no Vectorize, no AI. | `apps/medprice/app/lib/medicines.server.ts`, `apps/medprice/wrangler.jsonc` | Works within the 10 ms CPU limit per #45's local measurements; edge CPU NOT VERIFIED (not deployed). |
| G4 | **Performance target not met in recorded runs.** PLAN.md §6: "Lighthouse mobile ≥ 95 performance … on every route, measured three times". Recorded local scores (Lighthouse 12, `vite preview`): MedPrice 85–86 uncompressed, 97 behind a local gzip proxy (#42); RTI English 77–98 uncompressed, 96–98 behind a local brotli proxy (#47); RTI `/?lang=te` 94 and `/draft?lang=hi` 92 with brotli (#48). | PR bodies #42, #47, #48 | Hindi/Telugu RTI pages are below 95 even with compression. Nothing measured on Cloudflare's edge (NOT VERIFIED: not deployed). Lighthouse is not in CI (see QA_STRATEGY.md). |
| G5 | Known search miss kept as an expected failure: `"time limit to reply"` does not return s7(1) in the top 3 from FTS5 over the Act. | `apps/rti/app/lib/act.test.ts:49` (`test.fails`) | Only matters if Act search ships; `/act` currently lists sections without search. |
| G6 | Durable Object alarms are **NOT VERIFIED on the free plan**; reminders also need VAPID keys (`wrangler secret put`) and `VITE_VAPID_PUBLIC_KEY` at build time, neither of which exists yet. Until then "Remind me" shows a plain "not available" message. | `docs/free-plan-checks.md` §5; `apps/rti/app/lib/push-client.ts:19`; `apps/rti/wrangler.jsonc` | Reminders are untested end to end on a real phone. The cron + D1 fallback exists in code but needs a D1 database created. |
| G7 | Issue #16's done criterion ("Exactly 2,110 rows") contradicts the verified source, which has 2,111 rows (row 2111 "Insulin Pen"). No CI test asserts drug-code uniqueness on the committed JSON; uniqueness is recorded only in `meta.duplicate_drug_codes` by the CLI. | `data/jan-aushadhi.json` meta; `python3` check for this audit: 2,111 rows, 2,111 unique codes; `apps/medprice/app/lib/format.test.ts:20` checks only the count | Issue cannot close as written. |
| G8 | PLAN.md items not built: weekly data-refresh GitHub Action, Lighthouse CI, Hono, Drizzle, Motion library, offline service worker / installable PWA (`apps/rti/public/sw.js` handles only `push` and `notificationclick`; no web manifest in either app). | `.github/workflows/` has only `ci.yml`; `grep -rln "hono\|drizzle\|from \"motion" apps packages` → nothing | PLAN.md overstates the stack. See TECH_STACK.md. |
| G9 | Hindi and Telugu UI strings are AI-drafted and unreviewed; voice input tested only on the developer machine. | Header of `apps/rti/app/i18n/hi.ts`, `te.ts`; `docs/translations-review.md`; PR #48 | Needs native-speaker review and a real-phone test before release. |
| G10 | Rate limits are per isolate (in-memory fixed window), so they are best-effort. | `fixedWindow()` in `apps/rti/workers/reminders.ts` (ponytail comment) | See SECURITY.md §4. |
| G11 | `data/public-authorities.json` had 2,923 ids but 2,920 distinct names (2,922 and 2,919 after PR #78; still 3 repeats); `authority.server.ts` maps name → ministry with a `Map`, so for a repeated name the last ministry wins. | `python3` check for this audit; `apps/rti/app/lib/authority.server.ts:11` | Minor: a suggestion could show the wrong ministry for 3 names. NOT VERIFIED which names. |
| G12 | e2e runs against `react-router dev`, not the built Worker. MedPrice's production CSP (`style-src 'self'`) differs from dev (`'unsafe-inline'`), so the production header is not exercised by e2e. | `playwright.config.ts` `webServer.command`; `apps/medprice/workers/app.ts` `securityHeaders(nonce, dev)` | A CSP regression in production output could pass CI. **Fixed after this audit in #58** (`playwright.prod.config.ts`, CI job `e2e-prod`). |
| G13 | Free-plan spike resources (D1 `civic-spike`, Vectorize `civic-spike`) are still in the owner's Cloudflare account. | `docs/free-plan-checks.md` "Resources created (left in place)" | Removal is the owner's call. |

---

## 6. Recommended follow-ups

None of these are done in this PR (it adds only the seven documents). Files outside `docs/PROJECT_AUDIT.md` … `docs/DATA_SOURCES.md` are owned by the coordinator session.

| # | Follow-up | Owner | Suggested place |
|---|---|---|---|
| 1 | Decide on G1: either wire D1 + Vectorize into RTI (authority and Act search) or record in PLAN.md that v1 ships keyword-table + exact-name matching only. Update #5's scope to match. | Coordinator / owner | `docs/PLAN.md` §2–§3, #5 |
| 2 | Add a test that locks `suggest()` accuracy on `apps/rti/eval/problems.json` (the production path), at the numbers in G2. | Coordinator | `apps/rti/app/lib/authority.server.test.ts` |
| 3 | Update #16's done criterion to 2,111 rows (as `meta.checked_rows`) and add a CI assertion for unique drug codes, then close #16. | Coordinator | `apps/medprice/app/lib/format.test.ts` or `packages/ingest/tests` |
| 4 | Run e2e (or at least a header check) against the built Worker (`wrangler dev` on `build/server`) so the production CSP is tested. | Coordinator | `playwright.config.ts`, `ci.yml` |
| 5 | Add Lighthouse to CI or a scripted local run with recorded output; re-measure on the edge after deploy. | Coordinator | `ci.yml` |
| 6 | Add dependency update/scan config (e.g. Dependabot or `npm audit` in CI). Today only the GitGuardian app check runs. **Done in #58.** | Coordinator | `.github/` |
| 7 | README status column says "Being built" for both apps; once deployed, update it and link these docs. | Coordinator | `README.md` |
| 8 | PLAN.md §2 says `packages/search` is "hybrid search: D1 FTS5 + Vectorize + reranker" and §3 lists Hono, Drizzle, Motion, Lighthouse CI, weekly refresh, offline PWA. Mark which are deferred. | Coordinator | `docs/PLAN.md` |
| 9 | Owner actions: deploy OKs (#15, #20), VAPID keys via `wrangler secret put`, DO alarm check on the free plan, PMBI permission email, TCPD licence, native-speaker review, real-phone voice test, review `templates.ts` wording and the "48 h + 5 days" choice (#40), decide on spike resources. | Owner | See IMPLEMENTATION_ROADMAP.md |
| 10 | Add `fetched_on` to `data/rti-act.json` meta (it has `as_on` only), so all three data files carry the same provenance fields. | Coordinator | `packages/ingest/civic_ingest/rti_act.py` |

---

## 7. NOT VERIFIED in this audit

| Item | Reason |
|---|---|
| Any behaviour on Cloudflare's edge (CPU per request, compression, headers as served, DO alarms) | Not deployed |
| Local e2e myself | Not re-run; coordinator's run and CI run used |
| Which 3 authority names repeat (G11) and whether any appears in a suggestion | Not traced |
| Whisper accuracy in Hindi/Telugu beyond PR #48's own notes | No real-phone test |
