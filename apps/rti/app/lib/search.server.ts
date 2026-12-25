// Hybrid search for `/` (offices) and `/act` (#53). With the DB binding:
// @civic/search search() over D1 FTS5, plus Vectorize + Workers AI when those
// bindings exist too. Without DB (today: no Cloudflare resources yet) the
// pages keep the built-in matching. Either way the caller gets the mode, and
// the reason when it is keyword-only, so the page can say so.
import {
  type AiLike,
  type D1Like,
  type Hit,
  search,
  type VectorizeLike,
} from "@civic/search";
import { act, getUnit, unitText } from "./act";
import { findAuthority, words } from "./authority";
import { type Found, ministry, suggest } from "./authority.server";

/**
 * D1 table names; also the Vectorize namespaces in the one civic-rti index.
 * scripts/search-index.ts builds both from the same names.
 */
export const TABLES = { act: "act", authorities: "authorities" } as const;
type Table = (typeof TABLES)[keyof typeof TABLES];

export interface SearchBindings {
  DB?: D1Like;
  VECTORIZE?: VectorizeLike;
  AI?: AiLike;
}

export type Mode =
  { mode: "hybrid" } | { mode: "keyword-only"; reason: string };

export const NO_DB = "search index not connected (no DB binding)";
export const DB_FAILED = "search index unavailable";
/** The page gets a plain reason; the database's own error goes to the log. */
const dbFailed = (e: unknown) => {
  console.error("search index failed:", e);
  return DB_FAILED;
};

const missingAi: AiLike = {
  run: () => Promise.reject(new Error("AI binding is missing")),
};

async function find(
  env: SearchBindings & { DB: D1Like },
  table: Table,
  query: string,
  k: number,
): Promise<{ hits: Hit[]; mode: Mode }> {
  const out = await search(
    { AI: env.AI ?? missingAi, VECTORIZE: env.VECTORIZE },
    { db: env.DB, table, query, k, namespace: table },
  );
  return {
    hits: out.results,
    mode:
      out.mode === "hybrid"
        ? { mode: "hybrid" }
        : { mode: "keyword-only", reason: out.reason },
  };
}

/**
 * Offices for a problem. No DB: suggest(), unchanged. With DB:
 * findAuthority() with search() over the names; `mode` is undefined when the
 * table alone answered and nothing was searched.
 */
export async function suggestOffices(
  problem: string,
  env: SearchBindings,
  k = 3,
): Promise<{ found: Found[]; mode?: Mode }> {
  const db = env.DB;
  if (!db)
    return {
      found: suggest(problem, k),
      mode: { mode: "keyword-only", reason: NO_DB },
    };
  let mode: Mode | undefined;
  let got;
  try {
    got = await findAuthority(
      problem,
      async (q) => {
        const out = await find({ ...env, DB: db }, TABLES.authorities, q, 20);
        mode = out.mode;
        return out.hits;
      },
      k,
    );
  } catch (e) {
    // D1 itself failed (not just AI/Vectorize, which search() already
    // handles): answer as if there were no index, and say why.
    return {
      found: suggest(problem, k),
      mode: { mode: "keyword-only", reason: dbFailed(e) },
    };
  }
  return {
    found: got.map((s) =>
      s.kind === "state"
        ? s
        : { kind: "central", name: s.name, ministry: ministry(s.name) },
    ),
    mode,
  };
}

export interface ActHit {
  id: string;
  citation: string;
  heading: string;
  snippet: string;
}

/** Units of the Act for a question, best first. */
export async function searchAct(
  query: string,
  env: SearchBindings,
  k = 5,
): Promise<{ hits: ActHit[]; mode: Mode }> {
  const builtIn = (reason: string) => ({
    hits: inMemory(query, k).map((id) => ({ id })),
    mode: { mode: "keyword-only", reason } as Mode,
  });
  const ids = env.DB
    ? await find({ ...env, DB: env.DB }, TABLES.act, query, k).catch((e) =>
        builtIn(dbFailed(e)),
      )
    : builtIn(NO_DB);
  return {
    hits: ids.hits.flatMap(({ id }) => {
      const u = getUnit(id);
      return u
        ? [
            {
              id,
              citation: u.citation,
              heading: u.heading,
              snippet:
                u.text.length > 220 ? `${u.text.slice(0, 220)}…` : u.text,
            },
          ]
        : [];
    }),
    mode: ids.mode,
  };
}

// ponytail: IDF-weighted word overlap over 209 units, for when there is no
// D1 yet; FTS5 BM25 (and the hybrid path) replace it once DB is bound.
let memo: { units: { id: string; w: Set<string> }[]; idf: Map<string, number> };
function inMemory(query: string, k: number): string[] {
  if (!memo) {
    const units = act.units.map((u) => ({
      id: u.id,
      w: new Set(words(unitText(u))),
    }));
    const df = new Map<string, number>();
    for (const { w } of units)
      for (const x of w) df.set(x, (df.get(x) ?? 0) + 1);
    const idf = new Map(
      [...df].map(([x, n]) => [x, Math.log(units.length / n)]),
    );
    memo = { units, idf };
  }
  const { units, idf } = memo;
  const q = [...new Set(words(query))];
  return units
    .map(({ id, w }) => ({
      id,
      s: q.reduce((sum, x) => sum + (w.has(x) ? (idf.get(x) ?? 0) : 0), 0),
    }))
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, k)
    .map((r) => r.id);
}
