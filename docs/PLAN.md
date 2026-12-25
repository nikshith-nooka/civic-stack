# civic-stack build plan

> **Moved, 2026-12-24 (#69):** MedPrice now lives in [nikshith-nooka/medprice](https://github.com/nikshith-nooka/medprice) and MP Tracker in [nikshith-nooka/mp-tracker](https://github.com/nikshith-nooka/mp-tracker). Parts of this document that describe `apps/medprice` or MP Tracker record the state before the move.

Two civic tools for everyday use, built on Cloudflare's free tier:

- **RTI Saathi** (`rti.nikshith.cv`) drafts a Right to Information application, makes the PDF on your phone and reminds you of every deadline.
- **MedPrice** (`medprice.nikshith.cv`) finds the generic Jan Aushadhi medicine for what is printed on your strip.

A third app, **MP Tracker**, is paused until its data is available (#21).

Neither app is an official government site, and every page says so.

Written 2026-12-24.

---

## 1. Rules for this repo

| Rule | What it means here |
|---|---|
| Every change reaches `main` through a pull request | Issue → branch `fix/<n>-<name>` → PR "Fixes #n" → CI green → squash-merge → branch deleted |
| Deploys only from `main`, only with the owner's OK | Before/after screenshots first |
| No deletions without a yes | Any deleted file or feature is listed in the PR and waits for the owner |
| Free tier only | Anything that needs a card or a paid plan stops and gets a free alternative |
| No secrets in git | Only `wrangler secret put` |
| No fake data, no made-up numbers | Every metric comes from a run that is shown; anything not checked is marked **NOT VERIFIED** |
| No personal data on the server | RTI drafts and medicine lists stay on the device; the server keeps only a push subscription and a due date |
| No model writes legal text | RTI drafts are templates plus quoted sections of the Act |

---

## 2. Repo layout

```
civic-stack/
  apps/
    rti/          RTI Saathi: React Router v7 on a Worker
    medprice/     MedPrice: React Router v7 on a Worker
  packages/
    ui/           shared primitives, fonts, motion helpers (each app sets its own tokens)
    search/       hybrid search: D1 FTS5 + Vectorize + reranker
    ingest/       Python: government PDFs → versioned JSON with row-count checks
    push/         Web Push + Durable Object reminders
  data/           ingested JSON, each file with source URL, fetch date and PDF SHA-256
  docs/           this plan, sources.md, free-plan-checks.md
```

---

## 3. Tech stack

| Layer | Choice | Why this one |
|---|---|---|
| Monorepo | npm workspaces + Turborepo | Shared packages, cached builds, CI rebuilds only what changed. npm is already installed; pnpm is not. |
| Language | TypeScript strict; Python 3.11 for ingest | Type errors caught in CI; Python has the best PDF table tools |
| Web | React Router v7 (framework mode) on Cloudflare Workers | Server rendering at the edge: fast first paint, works without JS for reading |
| API | Hono inside the same Worker | Small, typed routes |
| Database | Cloudflare D1 + Drizzle ORM | SQLite with FTS5 for keyword search; schema and migrations in code |
| Meaning search | Vectorize + `@cf/baai/bge-m3` | Multilingual embeddings, so Hindi and Telugu queries match English text |
| Reranking | `@cf/baai/bge-reranker-base` | Re-orders the top 20 hits by relevance |
| Voice | `@cf/openai/whisper-large-v3-turbo` | Speak instead of type |
| Reminders | Durable Objects (SQLite) with alarms + Web Push (VAPID) | Exact-time notifications without a server running all day |
| Offline | Service worker + IndexedDB, installable PWA | Works with weak signal; personal data stays on the phone |
| PDF | `pdf-lib` in the browser | The application PDF is made on the device |
| UI | Tailwind CSS v4, Motion, View Transitions API, CSS scroll-driven animation | The same level of finish as the GovMed and GovReason redesigns |
| Tests | Vitest, Playwright, axe-core, Lighthouse CI | Unit, end-to-end, accessibility and speed checks on every PR |
| Data refresh | GitHub Actions (weekly) | Re-runs ingest and fails if the row count changes unexpectedly |

### Free-plan budget (from Cloudflare's docs, read 2026-12-23)

| Product | Free allowance | Our expected use |
|---|---|---|
| Workers | 100,000 requests/day, 10 ms CPU per request | Well under, for a student project |
| D1 | 5 M rows read/day, 100 k written/day, 500 MB per database | RTI Act ≈ hundreds of rows; medicines 2,110 rows |
| Vectorize | 5 M stored dimensions, 30 M queried dimensions/month | bge-m3 is 1,024 dims → ≈ 4,800 vectors stored, ≈ 29,000 searches/month |
| Workers AI | 10,000 neurons/day | bge-m3 1,075 neurons per million tokens; reranker 283; Whisper turbo ≈ 47 per audio minute |
| Durable Objects | SQLite-backed only; 100 k requests/day | Reminders |
| Cron Triggers | 5 per account | Weekly data checks |

Checked in #3, see [free-plan-checks.md](free-plan-checks.md): D1 FTS5, Vectorize + bge-m3, the reranker and Whisper turbo all work on the free plan with no payment method asked for. Durable Object alarms work locally but are **NOT VERIFIED** on the free plan (`wrangler dev --remote` no longer supports Durable Objects); fallback is a Cron Trigger.

---

## 4. Data sources and licence status

| Source | Used by | What we know | Status |
|---|---|---|---|
| PIB annexure: list of 2,110 generic medicines under PMBJP till 31.12.2025 | MedPrice | 97-page PDF; drug code, generic name, unit size; **no prices**. 2,108 of 2,110 rows parse with a first pass. | Content VERIFIED; PIB reuse terms NOT VERIFIED (#7) |
| pmbi.co.in Product & MRP list | MedPrice (prices) | 2,453 products. Copyright page: may be reproduced "after taking proper permission by sending a mail to us". | Prices **not shown** until permission is granted |
| NPPA ceiling prices | MedPrice (later) | 935 formulations as on 1.12.2025 (PIB). nppaindia.nic.in did not respond on 2026-12-23. | NOT VERIFIED |
| rtionline.gov.in | RTI Saathi | 2,931 central public authorities (stated total, 2026-12-25). Policy: may be reproduced free of charge without specific permission, with the source acknowledged; no framing. | VERIFIED |
| RTI Act 2005 as amended (rti.dopt.gov.in PDF, as on 18 Nov 2025) | RTI Saathi | 31 sections, 2 schedules. Section 7(1): reply within 30 days; section 19(1): first appeal within 30 days. Text in data/raw/rti-act-2005.txt. India Code terms unreadable (page is built in the browser). | Text VERIFIED; India Code terms NOT VERIFIED |
| RTI Rules 2012 (Gazette, 31 July 2012, CIC copy) | RTI Saathi | Rule 3: fee of ten rupees; rule 4: two rupees a page for copies; rule 5: no fee below the poverty line with a certificate. Later amendments not yet checked. | VERIFIED |
| Telangana State Information Commission | RTI Saathi (later) | Site did not respond on 2026-12-23. | NOT VERIFIED; state RTI is out of scope for v1 |
| TCPD-IPD (Lok Sabha Question Hour, 1999–2019) | MP Tracker | Sites did not respond; licence unconfirmed. | Paused (#21) |
| sansad.in (Lok Sabha) | MP Tracker | Privacy policy: contents "may not be reproduced partially or fully, without due permission". | VERIFIED: permission needed |

The full table with verbatim quotes lives in `docs/sources.md` (#7).

---

## 5. Order of work

```
A  Foundation             #2 → (#3, #4, #5, #6, #7 in parallel)
B  RTI Saathi             #8 → #9 → #10 → #11 → #12 → #13 → #14 → #15 (deploy)
C  MedPrice               #16 → #17 → #18 → #19 → #20 (deploy)
D  MP Tracker             #21, paused
```

B and C start once #2 is merged and run in parallel. B needs #5, #6 and #7 before #9, #12 and #8 respectively; C needs #4 before #16 and #5 before #17.

| Step | Issues | Estimate |
|---|---|---|
| A: Foundation | #2–#7 | 3–4 days |
| B: RTI Saathi | #8–#14 | ≈ 1.5 weeks, alongside C |
| C: MedPrice without prices | #16–#19 | ≈ 1 week, alongside B |
| Live checks, screenshots, owner's OK, deploy | #15, #20 | 1–2 days |

---

## 6. Design direction

Each app has its own identity, built from the objects of its world. Both share `packages/ui` primitives, focus styles and motion rules, but nothing else.

### RTI Saathi: office stationery

The subject is a paper application moving through a government office. The look comes from the stationery of that office: the coloured papers that forms, slips and note sheets are printed on, the carbon paper between them, ballpoint ink, the violet rubber stamp and red tape. Each part of the site is on its own paper, and the index tabs at the top carry the same colours.

| Token | Hex (light) | Role |
|---|---|---|
| Inland blue | `#A9D4F3` | Page background of Write (`/`, `/draft`): the blue of an inland letter |
| Receipt pink | `#F8BCCB` | Page background of My applications (`/cases`), and the office slip on the home page: the pink of an acknowledgement slip |
| Note-sheet green | `#BBE2B6` | Page background of The Act (`/act`), and the four facts on the home page: the green of a file's note sheet |
| Cover buff | `#E5C98C` | Page background of About and anything else: the buff of a file cover |
| Letter white | `#FCFCF7` | Every sheet you write on: forms, the draft, inputs, the calendar |
| Carbon paper | `#211D42` | The strips above and below the page, and the desk under the draft |
| Carbon | `#1B1838` | Body text |
| Ballpoint | `#1A379E` | Text links, the applicant's own words in the draft |
| Stamp violet | `#55239A` | Stamps (ready to file, draft, case status) and primary actions |
| Red tape | `#971616` | Overdue states, delete, the margin rule on note sheets |

Dark mode keeps the same four papers as deep tones. `packages/ui/contrast.test.ts` checks every ink on every paper in both schemes.

- **Type:** Anek (Ek Type, OFL) ExtraBold for headings, in its Latin, Devanagari and Telugu cuts, so the headline has the same voice in all three languages; Noto Sans, Noto Sans Devanagari and Noto Sans Telugu for body text and for the draft (the PDF uses the same files); Noto Serif only for quoted sections of the Act, so the law reads differently from the app.
- **Layout:** left-aligned throughout. The home page is the question, set very large, then the white sheet you answer it on; the suggested office comes back as a pink slip torn along its perforation, and the four facts sit on a green note sheet. The draft is a sheet of paper on carbon paper on the left, with the questions that build it on the right; on a phone the sheet slides up from the bottom. Each part of the draft highlights as its question is answered.
- **Signature moment:** when the draft is complete, a violet stamp lands on the sheet with a slight press and ink spread. Reduced motion shows the stamp without the press.
- **Deadline view:** a tear-off desk calendar counting down the 30 days, with the case's status stamped beside it; overdue turns red-tape red.
- **Not used, on purpose:** emblems, seals, the flag, or anything that looks like an official site.

### MedPrice: the blister strip

The subject is the medicine strip in your hand: foil, a printed composition, and an MRP you can't judge.

| Token | Hex | Role |
|---|---|---|
| White | `#FFFFFF` | Page |
| Foil | `#D9DDE3` | Cards that read as blister foil, with a subtle sheen on hover |
| Ink navy | `#14213D` | Text |
| Generic green | `#0F7B4F` | Jan Aushadhi availability, primary action |
| MRP red | `#C0392B` | Struck-through brand prices (once prices are allowed) |

- **Type:** Schibsted Grotesk with tabular numerals for strengths and prices; the composition is set the way it is printed on a strip, so people recognise it.
- **Layout:** one search box asking "What's printed on your strip?"; results are blister "pockets" in a grid, one per strength and form, so "same salt, other strengths" is visible at a glance.
- **Signature moment:** choosing a result pops it out of its blister pocket into the detail view (View Transitions). Reduced motion uses a cross-fade.

### Shared quality floor

- Mobile first, tested at 390 px and 1280 px, light and dark.
- Visible keyboard focus, skip link, `prefers-reduced-motion` respected everywhere.
- Lighthouse mobile ≥ 95 performance and 100 accessibility on every route, measured three times; axe 0 violations.
- Self-hosted OFL fonts, preloaded, metric-matched fallbacks (no layout shift).
- Strict CSP with no inline scripts that lack a hash.

---

## 7. Definition of done for each PR

- [ ] Fixes exactly one issue, and the PR says which
- [ ] CI green: typecheck, lint, unit, e2e, axe, Lighthouse where a page changed
- [ ] Evidence in the PR: commands and their real output, screenshots for UI changes
- [ ] No secrets, no deletions without a listed yes, no new paid service
- [ ] Squash-merged by the reviewer, branch deleted
