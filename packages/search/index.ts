/** Trims, lowercases and collapses whitespace in a search query. */
export function normalizeQuery(query: string): string {
  return query.trim().toLowerCase().replace(/\s+/g, " ");
}

// Minimal shapes of the Cloudflare bindings this package uses. The real
// D1Database, Ai and VectorizeIndex from `wrangler types` satisfy them, and
// tests can pass fakes without pulling in @cloudflare/workers-types.
export interface D1Like {
  prepare(sql: string): {
    bind(...values: unknown[]): {
      all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
    };
  };
}
export interface AiLike {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  run(model: any, inputs: any): Promise<unknown>;
}
export interface VectorizeLike {
  query(
    vector: number[],
    options: { topK: number; namespace?: string },
  ): Promise<{ matches: { id: string; score: number }[] }>;
}

export interface Hit {
  id: string;
  text: string;
  score: number;
}

const EMBED_MODEL = "@cf/baai/bge-m3";
const RERANK_MODEL = "@cf/baai/bge-reranker-base";
const MAX_TERMS = 32;

function ident(table: string): string {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(table)) {
    throw new Error(`Invalid table name: ${table}`);
  }
  return table;
}

/**
 * SQL for the FTS5 table. `categories` adds Unicode marks (M*) to the token
 * characters: without it unicode61 splits Hindi and Telugu words at every
 * vowel sign (अधिकार → अध | क | र). Insert `id` as TEXT: it is matched
 * against Vectorize ids, which are strings.
 */
export function schema(table: string): string {
  return `CREATE VIRTUAL TABLE IF NOT EXISTS ${ident(table)} USING fts5(id UNINDEXED, text, tokenize = "unicode61 remove_diacritics 2 categories 'L* N* Co M*'")`;
}

/** A SQL string literal: quotes doubled; NUL is refused (SQLite stops there). */
function literal(s: string): string {
  if (s.includes("\0")) throw new Error("NUL in SQL text");
  return `'${s.replaceAll("'", "''")}'`;
}

/**
 * A SQL file (for `wrangler d1 execute --file`) with {@link schema} and one
 * INSERT per row, for loading once into a new database. Files cannot carry
 * bound parameters, so every value is a quoted literal.
 */
export function sqlDump(
  table: string,
  rows: { id: string; text: string }[],
): string {
  const t = ident(table);
  return [
    `${schema(t)};`,
    ...rows.map(
      (r) =>
        `INSERT INTO ${t} (id, text) VALUES (${literal(r.id)}, ${literal(r.text)});`,
    ),
    "",
  ].join("\n");
}

/**
 * Turns user text into a safe FTS5 MATCH expression: only letters, marks and
 * digits survive, each word is double-quoted and the words are OR-ed so BM25
 * ranks partial matches. Returns "" when nothing searchable is left.
 */
export function toMatch(query: string): string {
  const words = query.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return words
    .slice(0, MAX_TERMS)
    .map((w) => `"${w}"`)
    .join(" OR ");
}

/** BM25 keyword search over an FTS5 table made with {@link schema}. */
export async function keyword(
  db: D1Like,
  table: string,
  query: string,
  k: number,
): Promise<Hit[]> {
  const match = toMatch(query);
  if (!match) return [];
  const t = ident(table);
  // bm25() is lower-is-better; negate so every Hit score is higher-is-better.
  const { results } = await db
    .prepare(
      `SELECT id, text, -bm25(${t}) AS score FROM ${t} WHERE ${t} MATCH ?1 ORDER BY bm25(${t}) LIMIT ?2`,
    )
    .bind(match, k)
    .all<Hit>();
  return results.map((r) => ({ ...r, id: String(r.id) }));
}

/** Embeds the query with bge-m3 and returns the nearest vector ids. */
export async function semantic(
  env: { AI: AiLike },
  index: VectorizeLike,
  query: string,
  k: number,
  namespace?: string,
): Promise<{ id: string; score: number }[]> {
  const out = (await env.AI.run(EMBED_MODEL, { text: [query] })) as {
    data?: number[][];
  };
  const vector = out.data?.[0];
  if (!vector) throw new Error(`${EMBED_MODEL} returned no embedding`);
  const { matches } = await index.query(
    vector,
    namespace ? { topK: k, namespace } : { topK: k },
  );
  return matches.map(({ id, score }) => ({ id, score }));
}

/** Reciprocal rank fusion: score(id) = Σ 1 / (k + rank), rank from 1. */
export function fuse(
  lists: string[][],
  k = 60,
): { id: string; score: number }[] {
  const scores = new Map<string, number>();
  for (const list of lists) {
    list.forEach((id, i) => {
      scores.set(id, (scores.get(id) ?? 0) + 1 / (k + i + 1));
    });
  }
  return [...scores]
    .map(([id, score]) => ({ id, score }))
    .sort((a, b) => b.score - a.score);
}

/** Re-orders docs by bge-reranker-base relevance to the query. */
export async function rerank(
  env: { AI: AiLike },
  query: string,
  docs: { id: string; text: string }[],
  topN = 20,
): Promise<Hit[]> {
  const top = docs.slice(0, topN);
  if (top.length === 0) return [];
  const out = (await env.AI.run(RERANK_MODEL, {
    query,
    contexts: top.map((d) => ({ text: d.text })),
  })) as { response?: { id: number; score: number }[] };
  if (!out.response) throw new Error(`${RERANK_MODEL} returned no response`);
  return out.response
    .flatMap(({ id, score }) => {
      const doc = top[id];
      return doc ? [{ id: doc.id, text: doc.text, score }] : [];
    })
    .sort((a, b) => b.score - a.score);
}

export type SearchResult =
  | { results: Hit[]; mode: "hybrid" }
  | { results: Hit[]; mode: "keyword-only"; reason: string };

/**
 * Keyword + semantic → RRF → rerank the top 20 → top k. If Workers AI or
 * Vectorize fails (e.g. the daily free neurons are used up) the keyword
 * results are returned with mode "keyword-only" and the reason. D1 errors
 * are not caught: without keyword search there is nothing to fall back to.
 */
export async function search(
  env: { AI: AiLike; VECTORIZE?: VectorizeLike },
  opts: {
    db: D1Like;
    table: string;
    query: string;
    k?: number;
    /** Vectorize namespace, when one index holds several corpora. */
    namespace?: string;
  },
): Promise<SearchResult> {
  const { db, table, query, k = 5, namespace } = opts;
  const pool = 20;
  const vectorize = env.VECTORIZE;
  const [kw, sem] = await Promise.all([
    keyword(db, table, query, pool),
    vectorize
      ? semantic(env, vectorize, query, pool, namespace).then(
          (hits) => ({ hits }),
          (e: unknown) => ({ error: describe(e) }),
        )
      : Promise.resolve({ error: "VECTORIZE binding is missing" }),
  ]);
  const keywordOnly = (reason: string): SearchResult => ({
    results: kw.slice(0, k),
    mode: "keyword-only",
    reason,
  });
  if ("error" in sem) return keywordOnly(sem.error);

  const fused = fuse([kw.map((h) => h.id), sem.hits.map((h) => h.id)]).slice(
    0,
    pool,
  );
  if (fused.length === 0) return { results: [], mode: "hybrid" };
  const texts = await textsFor(
    db,
    table,
    fused.map((f) => f.id),
  );
  const docs = fused.flatMap(({ id }) => {
    const text = texts.get(id);
    return text === undefined ? [] : [{ id, text }];
  });
  try {
    return {
      results: (await rerank(env, query, docs, pool)).slice(0, k),
      mode: "hybrid",
    };
  } catch (e) {
    return keywordOnly(describe(e));
  }
}

// ponytail: id is UNINDEXED so this scans the FTS table; fine for a few
// thousand rows, add a side table keyed by id if a corpus grows past that.
async function textsFor(
  db: D1Like,
  table: string,
  ids: string[],
): Promise<Map<string, string>> {
  const t = ident(table);
  const marks = ids.map((_, i) => `?${i + 1}`).join(", ");
  const { results } = await db
    .prepare(`SELECT id, text FROM ${t} WHERE id IN (${marks})`)
    .bind(...ids)
    .all<{ id: string; text: string }>();
  return new Map(results.map((r) => [String(r.id), r.text]));
}

function describe(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/** Share of gold ids found in the first k results (one question). */
export function recallAtK(results: string[], gold: string[], k = 5): number {
  if (gold.length === 0) throw new Error("gold must list at least one id");
  const top = new Set(results.slice(0, k));
  return gold.filter((id) => top.has(id)).length / gold.length;
}
