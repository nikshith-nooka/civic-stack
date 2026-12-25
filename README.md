# Civic Stack

Free tools that turn official Indian government documents into something you can use on a phone, built on Cloudflare's free tier. This repository holds RTI Saathi, which helps you write and track a Right to Information application, and the Civic Stack homepage.

[RTI Saathi (live)](https://rti.nikshith.cv) · [Civic Stack homepage (live)](https://civic.nikshith.cv) · [![CI](https://github.com/nikshith-nooka/civic-stack/actions/workflows/ci.yml/badge.svg)](https://github.com/nikshith-nooka/civic-stack/actions/workflows/ci.yml)

Not an official government site. Nothing here is legal or medical advice.

<img src="docs/screenshots/rti-1280-light.png" alt="RTI Saathi's first page, where you describe your problem" width="720">

## What is in this repository

| App or package | Path | What it is |
| --- | --- | --- |
| RTI Saathi | [`apps/rti`](apps/rti) | Write an RTI application, make the PDF on your phone, and track the deadlines. Live at [rti.nikshith.cv](https://rti.nikshith.cv). |
| Civic Stack homepage | [`apps/home`](apps/home) | One page that lists the tools, the data sources and the privacy rules. Live at [civic.nikshith.cv](https://civic.nikshith.cv). |
| `@civic/search` | [`packages/search`](packages/search) | Keyword search (D1 FTS5, BM25) with optional vector search and reranking. |
| `@civic/ui` | [`packages/ui`](packages/ui) | Shared components, styles and motion helpers, with colour-contrast tests. |
| `@civic/push` | [`packages/push`](packages/push) | Web Push and the `Reminders` Durable Object that sends deadline reminders. |
| `civic-ingest` | [`packages/ingest`](packages/ingest) | Python code that turns government PDFs and pages into the JSON in `data/`, with row-count checks. |

Two related tools live in their own repositories:

- **MedPrice** finds the generic Jan Aushadhi medicine for what is printed on your strip: [nikshith-nooka/medprice](https://github.com/nikshith-nooka/medprice), live at [medprice.nikshith.cv](https://medprice.nikshith.cv).
- **MP Tracker** covers what MPs asked in Parliament and what the government answered. It is being built in [nikshith-nooka/mp-tracker](https://github.com/nikshith-nooka/mp-tracker).

## What RTI Saathi does

- You describe your problem in your own words, typed or spoken, and it suggests the central public authority to write to, from the 2,922 listed on RTI Online.
- It writes the application from fixed templates. Every legal point cites a section of the Right to Information Act, 2005 (as on 18 November 2025) or a rule of the Right to Information Rules, 2012. No AI model writes the legal text.
- It makes the PDF on your phone. Drafts and filed applications are kept in the browser on your device, not on a server.
- It counts the 30-day reply deadline and the first-appeal deadline, drafts the first appeal, and sends a push reminder if you ask for one.
- You can read and search the full text of the Act, section by section.
- The interface is in English, Hindi and Telugu. The application itself stays in English, because it goes to the officer.

The Hindi and Telugu text was drafted by AI and is still under review by a native speaker. The app says so when you switch language, and the strings to check are in [docs/translations-review.md](docs/translations-review.md).

## How it works

Both apps are React Router 7 apps that run on Cloudflare Workers. The table is read from the `package.json` and `wrangler.jsonc` files; [docs/TECH_STACK.md](docs/TECH_STACK.md) has the full list with reasons.

| Part | What is used |
| --- | --- |
| Apps | React 19, React Router 7, Vite 8, Tailwind CSS 4, TypeScript |
| Hosting | Cloudflare Workers (`civic-rti`, `civic-home`) |
| Drafts and cases | IndexedDB in the browser (`apps/rti/app/lib/store.ts`) |
| PDF | `pdf-lib` and `fontkit`, in the browser |
| Search | D1 FTS5 (BM25), Vectorize with `@cf/baai/bge-m3` vectors, `@cf/baai/bge-reranker-base` reranking |
| Voice input | Workers AI, `@cf/openai/whisper-large-v3-turbo` |
| Reminders | Web Push (VAPID) from a SQLite-backed Durable Object |
| Offline | A service worker (`apps/rti/public/sw.js`) |
| Data ingest | Python 3.11 or later, `pypdf` |
| Tests | Vitest, Playwright with axe, pytest, Lighthouse CI |

```text
data/*.json  <--  packages/ingest (reads the official PDF and the RTI Online list)
     |
     v
apps/rti (Worker)
     |--  /                 suggest an office  -->  @civic/search (D1, Vectorize, Workers AI)
     |--  /act              search the Act     -->  @civic/search
     |--  /api/transcribe   voice input        -->  Workers AI (Whisper)
     |--  /api/reminders    deadlines          -->  @civic/push Durable Object  -->  push to the phone
     v
browser: drafts in IndexedDB, PDF made with pdf-lib, service worker for offline use
```

If the search index is not connected, or Workers AI or Vectorize fails, the pages fall back to built-in word matching and say so on the page. The details, and the steps to build the index, are in [apps/rti/README.md](apps/rti/README.md).

## Results

These are the numbers recorded in the repository. The evaluation sets are small and were written by the developer.

| What | Measured on | Result |
| --- | --- | --- |
| Office suggestion, keyword search (FTS5) | `apps/rti/eval/problems.json`, 25 dev and 25 held-out problems | Held-out: top-1 24/25, top-3 25/25, recall@5 25/25. Dev: 25/25 on all three. |
| Office suggestion, built-in matching (`suggest()`) | The same set | Held-out: 23/25 on all three. Dev: 25/25 on all three. |
| Act search, keyword | `apps/rti/eval/act-questions.json`, 16 dev and 16 held-out questions | Recall@5 12/16 on dev and 12/16 on held-out. |

Caveats that go with these numbers:

- The embedding and rerank path is **not verified** by these evaluations. It needs Workers AI and Vectorize, so the tests run it only with fakes.
- "What is the time limit to reply" still misses section 7(1) in Act search. A test marked as an expected failure records this.
- RTI Online states a total of 2,931 public authorities. Its list has 2,922 distinct ones, and that is what the app uses.

The source for these numbers, with the free-plan cost estimates, is [apps/rti/README.md](apps/rti/README.md). What was measured on Cloudflare's free plan is in [docs/free-plan-checks.md](docs/free-plan-checks.md).

## Run it locally

You need Node 22.12 or later (22.18 or later for the search-index script) and npm.

```sh
git clone https://github.com/nikshith-nooka/civic-stack.git
cd civic-stack
npm ci

npm run dev -w @civic/rti     # RTI Saathi
npm run dev -w @civic/home    # the homepage
```

Vite prints the local address. Voice input and reminders need a Cloudflare login and keys; see [packages/push/README.md](packages/push/README.md) for the reminder keys.

The checks that CI runs:

```sh
npm run format:check
npm run typecheck
npm run lint
npm test
npm run build

npx playwright install chromium
npm run e2e          # accessibility (axe) and page tests on the dev servers
npm run e2e:prod     # security headers and offline use on the production builds
```

The Python ingest package has its own tests:

```sh
pip install -e "packages/ingest[test]"
pytest packages/ingest
```

## Project layout

```text
apps/
  rti/          RTI Saathi: routes, templates, i18n, Worker, eval sets
  home/         the Civic Stack homepage
packages/
  search/       @civic/search: keyword, vector and rerank search
  ui/           @civic/ui: shared components and styles
  push/         @civic/push: Web Push and the Reminders Durable Object
  ingest/       civic-ingest (Python): sources to data/*.json, source check
data/           rti-act.json, public-authorities.json, raw extracted text
docs/           plan, architecture, sources, security, QA, screenshots
e2e/            Playwright tests
spikes/         free-plan checks (not part of the build)
```

## Documentation

- [docs/PLAN.md](docs/PLAN.md): the build plan
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the code fits together
- [docs/TECH_STACK.md](docs/TECH_STACK.md): what is used and why
- [docs/sources.md](docs/sources.md) and [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md): every source and its reuse terms
- [docs/SECURITY.md](docs/SECURITY.md): security behaviour and how to report a problem
- [docs/QA_STRATEGY.md](docs/QA_STRATEGY.md): how it is tested
- [docs/PROJECT_AUDIT.md](docs/PROJECT_AUDIT.md) and [docs/IMPLEMENTATION_ROADMAP.md](docs/IMPLEMENTATION_ROADMAP.md): the state of the project and the remaining work
- [docs/free-plan-checks.md](docs/free-plan-checks.md): what was measured on Cloudflare's free plan
- [docs/translations-review.md](docs/translations-review.md): the Hindi and Telugu strings to review

Several of these documents describe an earlier commit, from before MedPrice and MP Tracker moved out and before the apps went live. Each one names the commit it describes.

## Data and licences

| Data | Source | Reuse terms recorded in [docs/sources.md](docs/sources.md) |
| --- | --- | --- |
| `data/rti-act.json`: 31 sections and 2 schedules | Right to Information Act, 2005 (amended), PDF from the Department of Personnel and Training, as on 18 November 2025 | The text of a statute. The site has no policy page. |
| `data/public-authorities.json`: 2,922 authorities | RTI Online (rtionline.gov.in), Department of Personnel and Training | Free reuse without permission, with the source acknowledged. |
| Fee amounts in the templates | Right to Information Rules, 2012 | See row 2 of `docs/sources.md`. |

Each data file keeps its source address and a SHA-256 hash. `python -m civic_ingest.source_check` downloads the sources again and compares them; see [packages/ingest/README.md](packages/ingest/README.md).

The fonts (Noto Sans, Noto Sans Devanagari, Noto Sans Telugu, Noto Serif and Bricolage Grotesque) are under the SIL Open Font License.

## Limitations

- The office list covers central public authorities only. For a State matter the app tells you to file with the State's Public Information Officer, whose own rules set the fee.
- The template wording was written by the developer and is not legal advice. Read the application before you send it.
- The Hindi and Telugu text is AI-drafted and under review.
- The evaluation sets are small (50 problems and 32 Act questions) and developer-written.
- The vector and rerank search path is tested only with fakes.
- Workers AI on the free plan has a daily limit. When it runs out, search falls back to keywords and voice input asks you to type.
- The source check is run by hand, because GitHub's runners cannot reach the two government sites.

## Licence

This repository does not have a licence file yet.
