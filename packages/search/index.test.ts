/// <reference types="node" />
import { DatabaseSync } from "node:sqlite";
import { describe, expect, test } from "vitest";
import {
  type AiLike,
  type D1Like,
  fuse,
  keyword,
  normalizeQuery,
  recallAtK,
  schema,
  search,
  sqlDump,
  toMatch,
} from "./index";

test("normalizeQuery trims, lowercases and collapses spaces", () => {
  expect(normalizeQuery("  Paracetamol   500 MG ")).toBe("paracetamol 500 mg");
});

/** D1-shaped wrapper over an in-memory node:sqlite database. */
function d1(rows: [string, string][]): D1Like {
  const db = new DatabaseSync(":memory:");
  db.exec(schema("docs"));
  const insert = db.prepare("INSERT INTO docs (id, text) VALUES (?, ?)");
  for (const [id, text] of rows) insert.run(id, text);
  return {
    prepare: (sql) => ({
      bind: (...values) => ({
        all: async <T>() => ({
          results: db.prepare(sql).all(...(values as string[])) as T[],
        }),
      }),
    }),
  };
}

const corpus: [string, string][] = [
  ["en-fee", "The application fee for information is ten rupees"],
  ["en-appeal", "A first appeal lies within thirty days of the reply"],
  ["hi-right", "सूचना का अधिकार अधिनियम नागरिकों को सूचना देता है"],
  ["hi-fee", "आवेदन शुल्क दस रुपये है"],
  ["te-right", "సమాచార హక్కు చట్టం పౌరులకు సమాచారం ఇస్తుంది"],
  ["te-appeal", "మొదటి అప్పీలు ముప్పై రోజుల్లో చేయాలి"],
];

describe("toMatch", () => {
  test.each([
    ['" OR 1=1', '"OR" OR "1" OR "1"'],
    ["NEAR(", '"NEAR"'],
    ["*", ""],
    ['fee "unbalanced', '"fee" OR "unbalanced"'],
    ["", ""],
    ["   ", ""],
    ["col:value -x ^y", '"col" OR "value" OR "x" OR "y"'],
    ["अधिकार", '"अधिकार"'],
    ["హక్కు చట్టం", '"హక్కు" OR "చట్టం"'],
  ])("%j → %j", (input, expected) => {
    expect(toMatch(input)).toBe(expected);
  });

  test("caps the number of terms", () => {
    expect(toMatch("a ".repeat(100)).split(" OR ")).toHaveLength(32);
  });

  test("hostile input runs as a plain FTS5 query", async () => {
    const db = d1(corpus);
    for (const q of ['" OR 1=1', "NEAR(", "*", '"', "fee) OR (x", "'; DROP"]) {
      await expect(keyword(db, "docs", q, 5)).resolves.toBeInstanceOf(Array);
    }
  });
});

describe("sqlDump", () => {
  test("loads into SQLite with hostile text kept verbatim", async () => {
    const rows = [
      { id: "s7(1)", text: 'it\'s "quoted"; DROP TABLE x; --\nline two' },
      { id: "8", text: "सूचना का अधिकार" },
    ];
    const db = new DatabaseSync(":memory:");
    db.exec(sqlDump("docs", rows));
    expect(db.prepare("SELECT id, text FROM docs").all()).toEqual(
      rows.map((r) => ({ ...r })),
    );
  });

  test("refuses NUL and unsafe table names", () => {
    expect(() => sqlDump("docs", [{ id: "a", text: "x\0y" }])).toThrow("NUL");
    expect(() => sqlDump("docs;", [])).toThrow("Invalid table name");
  });
});

test("schema rejects unsafe table names", () => {
  expect(() => schema("docs; DROP TABLE x")).toThrow("Invalid table name");
});

describe("keyword (FTS5 BM25 on node:sqlite)", () => {
  const db = d1(corpus);
  test.each([
    ["English", "appeal days", "en-appeal"],
    ["Hindi", "सूचना अधिकार", "hi-right"],
    ["Hindi", "शुल्क", "hi-fee"],
    ["Telugu", "హక్కు చట్టం", "te-right"],
    ["Telugu", "అప్పీలు", "te-appeal"],
  ])("%s: %s ranks %s first", async (_lang, q, id) => {
    const hits = await keyword(db, "docs", q, 5);
    expect(hits[0]?.id).toBe(id);
    expect(hits[0]?.score).toBeGreaterThan(0);
  });

  test("nothing searchable returns no rows", async () => {
    expect(await keyword(db, "docs", "***", 5)).toEqual([]);
  });
});

describe("fuse", () => {
  test("sums 1/(k+rank) across lists", () => {
    const [a, b, c] = fuse([
      ["a", "b"],
      ["b", "c"],
    ]);
    expect(b).toEqual({ id: "a", score: 1 / 61 });
    expect(a).toEqual({ id: "b", score: 1 / 62 + 1 / 61 });
    expect(c).toEqual({ id: "c", score: 1 / 62 });
  });

  test("respects k", () => {
    expect(fuse([["x"]], 1)).toEqual([{ id: "x", score: 1 / 2 }]);
  });

  test("empty lists fuse to nothing", () => {
    expect(fuse([[], []])).toEqual([]);
  });
});

describe("search", () => {
  const db = d1(corpus);
  const vectorize = {
    query: async () => ({
      matches: [
        { id: "te-appeal", score: 0.9 },
        { id: "en-appeal", score: 0.8 },
      ],
    }),
  };
  const ai: AiLike = {
    run: async (model, input) => {
      if (model === "@cf/baai/bge-m3") return { data: [[0.1, 0.2]] };
      // Reverse the given order so the test can see the reranker was used.
      const n = (input as { contexts: unknown[] }).contexts.length;
      return {
        response: Array.from({ length: n }, (_, i) => ({ id: i, score: i })),
      };
    },
  };

  test("hybrid: fuses keyword and vector hits, then reranks", async () => {
    const out = await search(
      { AI: ai, VECTORIZE: vectorize },
      { db, table: "docs", query: "appeal", k: 5 },
    );
    expect(out.mode).toBe("hybrid");
    // Fused order is en-appeal (both lists), te-appeal; the fake reranker flips it.
    expect(out.results.map((r) => r.id)).toEqual(["te-appeal", "en-appeal"]);
    expect(out.results[0]?.text).toContain("అప్పీలు");
  });

  test("falls back to keyword-only with the reason when AI throws", async () => {
    const out = await search(
      {
        AI: {
          run: async () => {
            throw new Error("4006: daily free allocation of neurons used up");
          },
        },
        VECTORIZE: vectorize,
      },
      { db, table: "docs", query: "appeal" },
    );
    expect(out).toEqual({
      mode: "keyword-only",
      reason: "4006: daily free allocation of neurons used up",
      results: [expect.objectContaining({ id: "en-appeal" })],
    });
  });

  test("falls back when the reranker fails after embedding worked", async () => {
    const out = await search(
      {
        AI: {
          run: async (model) => {
            if (model === "@cf/baai/bge-m3") return { data: [[0.1]] };
            throw new Error("reranker down");
          },
        },
        VECTORIZE: vectorize,
      },
      { db, table: "docs", query: "appeal" },
    );
    expect(out).toMatchObject({
      mode: "keyword-only",
      reason: "reranker down",
    });
  });

  test("falls back when Vectorize is missing or throws", async () => {
    const missing = await search(
      { AI: ai },
      { db, table: "docs", query: "fee" },
    );
    expect(missing).toMatchObject({
      mode: "keyword-only",
      reason: "VECTORIZE binding is missing",
    });
    const broken = await search(
      {
        AI: ai,
        VECTORIZE: {
          query: async () => {
            throw new Error("index not found");
          },
        },
      },
      { db, table: "docs", query: "fee" },
    );
    expect(broken).toMatchObject({
      mode: "keyword-only",
      reason: "index not found",
    });
  });

  test("passes the namespace to Vectorize", async () => {
    const seen: unknown[] = [];
    await search(
      {
        AI: ai,
        VECTORIZE: {
          query: async (_v, options) => {
            seen.push(options);
            return { matches: [] };
          },
        },
      },
      { db, table: "docs", query: "fee", namespace: "act" },
    );
    expect(seen).toEqual([{ topK: 20, namespace: "act" }]);
  });

  test("D1 errors are not swallowed", async () => {
    await expect(
      search(
        { AI: ai, VECTORIZE: vectorize },
        { db, table: "missing", query: "fee" },
      ),
    ).rejects.toThrow("no such table");
  });
});

describe("recallAtK", () => {
  test("counts gold ids in the top k", () => {
    expect(recallAtK(["a", "b", "c"], ["a", "c"], 2)).toBe(0.5);
    expect(recallAtK(["x", "a"], ["a"])).toBe(1);
    expect(recallAtK([], ["a"])).toBe(0);
  });

  test("rejects an empty gold set", () => {
    expect(() => recallAtK(["a"], [])).toThrow();
  });
});
