# Implementation roadmap

> **Moved, 2026-12-24 (#69):** MedPrice now lives in [nikshith-nooka/medprice](https://github.com/nikshith-nooka/medprice) and MP Tracker in [nikshith-nooka/mp-tracker](https://github.com/nikshith-nooka/mp-tracker). Parts of this document that describe `apps/medprice` or MP Tracker record the state before the move.

Remaining work on `main` (82a6697), grouped by the GitHub milestones M1–M7. Issue numbers are existing issues; items marked "no issue" have none yet. No dates are given: nothing in the repo or the issues sets one, and no milestone has a due date (`gh api repos/nikshith-nooka/civic-stack/milestones`).

**Owner** marks items only the owner can do or approve.

---

## Summary

| Milestone | Open issues | Blocked on the owner? |
|---|---|---|
| M1: Repository audit and foundation | #50 | No |
| M2: RTI Saathi completion | none (build issues #8–#14 closed) | Yes, for release checks below |
| M3: MedPrice completion | #16 | Partly (PMBI permission for prices) |
| M4: MP Tracker development | #21 | Yes (data licence / permission) |
| M5: Shared infrastructure | #5, #49 | No (decision on #5 scope helps) |
| M6: Testing and security | none | No |
| M7: Production deployment | #15, #20 | **Yes** (deploy OK) |

---

## M1: Repository audit and foundation

| Item | Issue | Status | Owner needed |
|---|---|---|---|
| Engineering documents (this set) | #50 | In review | No |
| Apply PROJECT_AUDIT.md §6 follow-ups that touch PLAN.md / README | no issue | Not started | No (coordinator) |

## M2: RTI Saathi completion

All feature issues are closed. What is left before release:

| Item | Issue | Status | Owner needed |
|---|---|---|---|
| Native-speaker review of 262 Hindi/Telugu strings (`docs/translations-review.md`), then remove the "AI-drafted" note from `hi.ts` / `te.ts` | no issue | Not started | **Owner** (find reviewers) |
| Real-phone voice test (Android Chrome, iOS Safari) of Speak → `/api/transcribe` | no issue | Not started; needs a deploy | **Owner** |
| Review template wording in `apps/rti/app/lib/templates.ts` (file header: "review before release") | no issue | Not started | **Owner** |
| Confirm deadline choices from #40: s5(2) +5 days also applied to the 48-hour case; "online" treated as direct filing | no issue | Open question | **Owner** |
| Production authority path: lock `suggest()` accuracy in a test (PROJECT_AUDIT.md G2) | no issue | Not started | No |
| Lighthouse ≥ 95 on Hindi/Telugu pages (#48 recorded 92–94 locally with brotli) | no issue | Not met locally | No |

## M3: MedPrice completion

| Item | Issue | Status | Owner needed |
|---|---|---|---|
| Jan Aushadhi list: data is in `data/jan-aushadhi.json` (2,111 rows, codes unique). Issue's "exactly 2,110" needs updating to the verified 2,111, plus a CI uniqueness check | #16 | Data done; issue open | Owner/coordinator to accept the 2,111 count |
| Prices from pmbi.co.in Product & MRP list | no issue | Blocked: reuse needs permission by e-mail (`docs/sources.md` §6) | **Owner** (send PMBI permission e-mail) |
| NPPA ceiling prices | no issue | Blocked: nppaindia.nic.in DNS failure on 2026-12-24 (`docs/sources.md` §9) | No |
| 53 rows that do not parse into a salt with strength (#33) | no issue | Known, listed in PR #33 | No |

## M4: MP Tracker development

| Item | Issue | Status | Owner needed |
|---|---|---|---|
| Find a reachable dataset with a confirmed licence, or written permission | #21 | Paused | **Owner** (TCPD licence; sansad.in permission) |
| Decide v1 scope from the 2026-12-24 source check ([#21 comment](https://github.com/nikshith-nooka/civic-stack/issues/21#issuecomment-8025972713), summary in DATA_SOURCES.md §5): Rajya Sabha verbatim Q&A with the prescribed credit; Lok Sabha as metadata and links only | #21 | Decision pending | **Owner** (legal scope, including whether summaries count as "editing") |
| Permission requests: Lok Sabha Secretariat (text reuse), PRS (MP Track licence), optional Rajya Sabha clarification on summaries, optional TCPD | #21 | None sent | **Owner** |

## M5: Shared infrastructure

| Item | Issue | Status | Owner needed |
|---|---|---|---|
| Hybrid search: per-app question sets with recall@5 in CI; FTS5-only fallback. Library exists (#25); no app binds D1/Vectorize or calls `search()` | #5 | Library done; integration not started | Decision: wire it in or drop from v1 |
| Civic Stack home page (`apps/home`) | #49 | Not on main | Deploy needs **Owner** OK |
| VAPID key pair: `wrangler secret put VAPID_PRIVATE_KEY` / `VAPID_PUBLIC_KEY`, and `VITE_VAPID_PUBLIC_KEY` at build | no issue | Not done | **Owner** (Cloudflare account) |
| Durable Object alarm check on the free plan (or switch to `REMINDER_BACKEND = "cron"` with a D1 database) | no issue | NOT VERIFIED (`docs/free-plan-checks.md` §5) | **Owner** (needs a deploy) |
| Remove spike resources D1 `civic-spike` and Vectorize `civic-spike` | no issue | Left in place | **Owner** |

## M6: Testing and security

No issues yet. Candidates from [QA_STRATEGY.md](QA_STRATEGY.md) and [SECURITY.md](SECURITY.md):

| Item | Status |
|---|---|
| Run e2e or a header check against the built Worker, not only `react-router dev` | Done: `e2e/prod-headers.spec.ts` on the production builds (#58; homepage added in #59) |
| Lighthouse in CI or a scripted, recorded run | Not started |
| Dependency update / audit in CI | Not started |
| Live-site smoke test after deploy (routes, CSP, console errors) | Part of #15 / #20 done criteria |
| Real-device and Safari/Firefox coverage | Not started (CI runs Chromium only) |

## M7: Production deployment

| Item | Issue | Status | Owner needed |
|---|---|---|---|
| Deploy RTI Saathi to rti.nikshith.cv; live sweep: routes, CSP, console errors 0, deployed commit = main | #15 | Not deployed (DNS does not resolve, curl exit 6) | **Owner** OK |
| Deploy MedPrice to medprice.nikshith.cv; live sweep | #20 | Not deployed (curl exit 6) | **Owner** OK |
| Re-measure Lighthouse on the edge after deploy (all local numbers are NOT VERIFIED on the edge) | no issue | After deploy | No |

---

## Suggested order

1. #50 merged; follow-ups that change PLAN.md / README (coordinator).
2. Owner: VAPID keys and the deploy OK for #15 / #20; then DO alarm check, real-phone voice and push tests on the live site.
3. Native-speaker review and template/deadline review before calling RTI Saathi released.
4. #16 closed with the corrected count; #5 decided (integrate or defer).
5. #49 home page; #21 stays paused until a licence or permission exists.
