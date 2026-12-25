# RTI Saathi (`apps/rti`)

## Hybrid search

Office suggestions on `/` and the Act search on `/act` call `@civic/search`
`search()` when the Worker has a `DB` binding (`app/lib/search.server.ts`).
Production has `DB`, `VECTORIZE` and `AI` (D1 and Vectorize `civic-rti`,
created and loaded on 2026-12-25 with the steps below: 209 Act units, 2,922
offices, 3,131 vectors). Without `DB`, or if D1 fails, `/` uses `suggest()`
and `/act` uses word matching over the 209 units, and both pages show a
quiet "Matched by words only (…)" line with the reason.

| Bindings                  | What runs                                                                |
| ------------------------- | ------------------------------------------------------------------------ |
| none                      | built-in matching, reason "search index not connected (no DB binding)"   |
| `DB`                      | D1 FTS5 BM25, reason "VECTORIZE binding is missing"                      |
| `DB` + `VECTORIZE` + `AI` | BM25 + bge-m3 vectors, fused (RRF), top 20 reranked by bge-reranker-base |

If Workers AI or Vectorize fails (for example the daily free neurons are used
up), the page falls back to keyword results and shows the error as the reason.

### Setup steps (run once on 2026-12-25; for a rebuild into a new database)

From the repository root, logged in with `npx wrangler login`:

```sh
# 1. Build the SQL file and the texts to embed (writes apps/rti/build/search/, gitignored)
node apps/rti/scripts/search-index.ts

# 2. Create the D1 database and load it (once, into the new database)
npx wrangler d1 create civic-rti
npx wrangler d1 execute civic-rti --remote --file apps/rti/build/search/civic-rti.sql

# 3. Create the Vectorize index (bge-m3 vectors: 1024 dimensions, cosine)
npx wrangler vectorize create civic-rti --dimensions=1024 --metric=cosine

# 4. Embed the 3,132 texts with Workers AI (about 60–80 neurons, once).
#    Use an API token made from the "Workers AI" template.
CLOUDFLARE_ACCOUNT_ID=<account id> CLOUDFLARE_API_TOKEN=<token> \
  node apps/rti/scripts/search-index.ts --embed
npx wrangler vectorize insert civic-rti --file apps/rti/build/search/vectors.ndjson
```

5. In `apps/rti/wrangler.jsonc`, uncomment the `d1_databases` and `vectorize`
   lines and put in the `database_id` that step 2 printed. (If `REMINDERS_DB`
   is enabled too, both D1 bindings go in the same `d1_databases` array.)

The SQL file creates two FTS5 tables, `act` (209 units, id = unit id such as
`s7(1)`) and `authorities` (2,923 offices, id = rtionline id). The vectors use
the same ids, in the namespaces `act` and `authorities` of the one index. The
SQL file has no `DROP`: run it once, into a new database; running it again
adds duplicate rows.

Needs Node 22.18 or later (the script is TypeScript run by Node directly).

### What is measured and what is not

Keyword path, on node:sqlite FTS5 (`app/lib/search.server.test.ts`):

- Offices, `eval/problems.json` (developer-written, 25 dev / 25 held-out):
  dev top-1 25, top-3 25, recall@5 25; held-out top-1 24, top-3 25, recall@5 25.
  `suggest()` (what `/` serves today): dev 25 / 25 / 25, held-out 23 / 23 / 23.
- Act, `eval/act-questions.json` (developer-written, 16 dev / 16 held-out):
  recall@5 12/16 on dev and 12/16 on held-out, for both FTS5 and the
  built-in matching. "What is the time limit to reply" still misses `s7(1)`.

The embedding and rerank path is **NOT VERIFIED**: it needs Workers AI and
Vectorize, so it is tested only with fakes.

Free-plan neurons (10,000 a day), estimated from the rates measured in
`docs/free-plan-checks.md` (bge-m3 0.0774 neurons for 72 tokens, reranker
0.0237 for 84 tokens) and about 4 characters per token:

|                                                                          | Tokens         | Neurons |
| ------------------------------------------------------------------------ | -------------- | ------- |
| One-time embedding: 209 Act units                                        | ~18,000–22,000 | ~19–24  |
| One-time embedding: 2,923 offices (name + ministry)                      | ~35,000–50,000 | ~37–54  |
| One Act search: query embedding + rerank of 20 units (~105 tokens each)  | ~2,300         | ~0.67   |
| One office search: query embedding + rerank of 20 names (~9 tokens each) | ~430           | ~0.13   |

`/` searches only when the keyword table gives fewer than three offices and
the problem is not a State matter, so many problems cost nothing.
