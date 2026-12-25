# Tech stack

> **Moved, 2026-12-24 (#69):** MedPrice now lives in [nikshith-nooka/medprice](https://github.com/nikshith-nooka/medprice) and MP Tracker in [nikshith-nooka/mp-tracker](https://github.com/nikshith-nooka/mp-tracker). Parts of this document that describe `apps/medprice` or MP Tracker record the state before the move.

What `main` (82a6697) actually uses, from the `package.json` files, `packages/ingest/pyproject.toml`, `wrangler.jsonc` files and `.github/workflows/ci.yml`. The "why" column quotes or follows [PLAN.md](PLAN.md) §3 unless another source is named. Version ranges are as written in the manifests.

---

## 1. In use

| Layer | Choice (version range) | Where | Why |
|---|---|---|---|
| Monorepo | npm workspaces + Turborepo (`turbo ^2.11.17`), `packageManager npm@11.19.0` | root `package.json`, `turbo.json` | Shared packages, cached builds, `--affected` on PRs. "npm is already installed; pnpm is not" (PLAN.md) |
| Runtime | Node `>=22.12` (CI uses 22) | root `package.json` `engines`, `ci.yml` | Vitest 5 needs 22.12+ (#24) |
| Language | TypeScript `~6.0.3`, strict + `noUncheckedIndexedAccess` | `tsconfig.base.json` | Type errors caught in CI. Pinned below 6.1 for typescript-eslint (#24) |
| Web framework | React Router `^7.18.8` (framework mode, SSR), React `^19.3.1` | `apps/*/package.json` | Server rendering at the edge; pages read without JS. Kept on v7 as planned although v8 exists (#24) |
| Hosting | Cloudflare Workers via `@cloudflare/vite-plugin ^1.72.4`, `wrangler ^4.177.0` | `apps/*/wrangler.jsonc`, `vite.config.ts` | Free tier (PLAN.md §3 budget). Plugin kept on 1.x because 2.x drops `wrangler.jsonc` (#24) |
| Build | Vite `^8.4.5` | `apps/*/vite.config.ts` | Required by React Router dev and the Cloudflare plugin |
| CSS | Tailwind CSS `^4.3.5` (`@tailwindcss/vite`) + plain CSS tokens per app | `apps/*/app/app.css`, `packages/ui/ui.css` | Per-app identity on shared primitives |
| Fonts | Self-hosted OFL woff2/woff (Anek Latin/Devanagari/Telugu, Noto Sans/Devanagari/Telugu/Serif, Schibsted Grotesk) | `apps/*/public/fonts` | No third-party font requests; licence files alongside (#28) |
| AI | Workers AI `@cf/openai/whisper-large-v3-turbo` | `apps/rti/workers/transcribe.ts` | Voice input in en/hi/te; free allowance 10,000 neurons/day (PLAN.md) |
| Reminders | SQLite-backed Durable Object + Web Push (`@block65/webcrypto-web-push ^2.0.0`) | `packages/push` | Exact-time alarms without a server; library uses WebCrypto only, so it runs on Workers (`packages/push/README.md`) |
| On-device storage | Raw IndexedDB (no library) | `apps/rti/app/lib/store.ts` | Personal data stays on the phone |
| PDF | `pdf-lib ^1.17.1` + `fontkit ^3.1.1` | `apps/rti/app/lib/pdf.ts` | PDF made in the browser; fontkit 3 because `@pdf-lib/fontkit` fails on the Noto fonts (#41) |
| Bot detection for streaming | `isbot ^5.2.6` | `apps/*/app/entry.server.tsx` | From the React Router Cloudflare template |
| Data ingest | Python `>=3.11`, `pypdf>=6`; stdlib `html.parser` | `packages/ingest/pyproject.toml` | "Python has the best PDF table tools" (PLAN.md) |
| Unit tests | Vitest `^5.1.2`; `fake-indexeddb`, `miniflare`, `pdfjs-dist` (dev, RTI) | root and `apps/rti/package.json` | |
| Python tests | pytest `>=8` | `pyproject.toml` | |
| E2E / a11y | Playwright `^1.66.1` (Chromium in CI), `@axe-core/playwright ^4.14.1` | `playwright.config.ts`, `e2e/` | axe at 390/1280 px, light/dark |
| Lint / format | ESLint `^10.17.0` + typescript-eslint + react-hooks; Prettier `^3.10.3` | `eslint.config.js`, `.prettierrc.json` | `*.md` and `data/*.json` excluded from Prettier (`.prettierignore`) |
| CI | GitHub Actions `ci.yml`: `node`, `e2e`, `python` jobs; GitGuardian app check on PRs | `.github/workflows/ci.yml`; `gh pr checks 48` | |

Library code present but not used by any route: `@civic/search` hybrid path (`@cf/baai/bge-m3`, `@cf/baai/bge-reranker-base`, Vectorize, D1 FTS5). See [PROJECT_AUDIT.md](PROJECT_AUDIT.md) G1.

---

## 2. In PLAN.md but not in the code

| PLAN.md item | State | Note |
|---|---|---|
| Hono for the API | Not used | Two small handlers dispatched by path in `apps/rti/workers/app.ts` |
| D1 + Drizzle ORM | Not used | No D1 binding; data is bundled JSON |
| Vectorize + bge-m3, reranker | Library only | Not bound in `wrangler.jsonc` |
| Motion library | Not used | `packages/ui/motion.ts` uses the View Transitions API and `matchMedia` directly |
| Offline service worker / installable PWA | Not built | `apps/rti/public/sw.js` handles push only |
| Lighthouse CI | Not in CI | Local runs recorded in PRs #42, #47, #48 |
| Weekly data refresh in GitHub Actions | Not built | Ingest is run by hand |

---

## 3. Suggested alternatives: keep or change

The owner's brief suggested FastAPI, PostgreSQL, Supabase, shadcn/ui, LangChain and similar tools, with the rule "keep working tech unless a migration has a measurable benefit". The brief itself is not in the repo; the items below are the ones named in the task for #50. No benchmarks were run for this comparison.

| Suggested | Current | Decision | Reason |
|---|---|---|---|
| FastAPI (Python API server) | Worker `fetch` handlers in TypeScript | **Keep current** | The only server APIs are `/api/reminders` and `/api/transcribe`, both inside the same Worker that renders pages. A FastAPI server needs always-on hosting, which the free-tier rule (PLAN.md §1) and Workers avoid. Python stays where it helps: offline ingest. |
| PostgreSQL | No server database; bundled JSON + Durable Object SQLite | **Keep current** | Reference data is 3 JSON files (≈ 0.13–0.4 MB each, `ls -la data/`); the only server-side records are reminders. If a database becomes necessary, D1 (SQLite) is the planned choice and its free tier was checked in #3. |
| Supabase | — | **Keep current (not adopted)** | Owner's standing rule: no Supabase; accounts and data on D1 + Worker. Also: no user accounts exist, and PLAN.md §1 says no personal data on the server. |
| shadcn/ui | `packages/ui` primitives (native `<dialog>`, `aria-*`) + Tailwind v4 | **Keep current** | Primitives already pass axe at 390/1280 light/dark in CI; each app has its own design (PLAN.md §6). Switching adds Radix dependencies with no measured gain. |
| LangChain | Direct `env.AI.run()` calls | **Keep current** | One model call (Whisper) in production; PLAN.md §1: "No model writes legal text", so there is no LLM chain to orchestrate. |
| Hosted vector DB / embeddings service | Vectorize + bge-m3 code in `packages/search` (unused) | **Keep current library; decide on use (#5)** | Free-plan checks passed in #3 (`docs/free-plan-checks.md`). Whether to wire it in is open, not a vendor question. |

Any other item from the brief: **NOT VERIFIED** (brief not available in the repo).
