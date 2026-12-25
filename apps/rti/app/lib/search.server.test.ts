/// <reference types="node" />
import { DatabaseSync } from "node:sqlite";
import { type AiLike, type D1Like, recallAtK, sqlDump } from "@civic/search";
import { describe, expect, test } from "vitest";
import actSet from "../../eval/act-questions.json";
import officeSet from "../../eval/problems.json";
import pa from "../../../../data/public-authorities.json";
import { corpus, embedAll } from "../../scripts/search-index";
import { act, unitText } from "./act";
import { suggest } from "./authority.server";
import {
  NO_DB,
  searchAct,
  type SearchBindings,
  suggestOffices,
  TABLES,
} from "./search.server";

// The D1 stand-in is loaded from the same SQL file the owner would load
// (scripts/search-index.ts), so the file is tested too.
const rows = corpus();
const sqlite = new DatabaseSync(":memory:");
for (const table of Object.values(TABLES))
  sqlite.exec(
    sqlDump(
      table,
      rows.filter((r) => r.table === table),
    ),
  );
const DB: D1Like = {
  prepare: (sql) => ({
    bind: (...values) => ({
      all: async <T>() => ({
        results: sqlite.prepare(sql).all(...(values as string[])) as T[],
      }),
    }),
  }),
};

test("the SQL file holds every unit and every office", () => {
  const count = (t: string) =>
    (sqlite.prepare(`SELECT count(*) AS n FROM ${t}`).get() as { n: number }).n;
  expect(count("act")).toBe(209);
  expect(count("authorities")).toBe(pa.meta.parsed_total);
  expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length); // one id space
  expect(new Set(rows.map((r) => r.table))).toEqual(
    new Set(Object.values(TABLES)),
  );
  expect(rows.filter((r) => r.table === "act").map((r) => r.text)).toEqual(
    act.units.map(unitText),
  );
});

test("embedAll batches and keeps ids and namespaces in order", async () => {
  const lines = ["a", "b", "c"].map((id) => ({
    id,
    namespace: "act",
    text: id,
  }));
  const sizes: number[] = [];
  const out = await embedAll(
    lines,
    async (texts) => (
      sizes.push(texts.length),
      texts.map((t) => [t.charCodeAt(0)])
    ),
    2,
  );
  expect(sizes).toEqual([2, 1]);
  expect(out).toEqual([
    { id: "a", namespace: "act", values: [97] },
    { id: "b", namespace: "act", values: [98] },
    { id: "c", namespace: "act", values: [99] },
  ]);
  await expect(embedAll(lines, async () => [])).rejects.toThrow("0 vectors");
});

describe("bindings absent (today)", () => {
  test("offices: exactly suggest(), marked keyword-only", async () => {
    for (const p of [
      "My EPF withdrawal is pending",
      "my ration card was cancelled",
      "zzzz qqqq",
    ])
      expect(await suggestOffices(p, {})).toEqual({
        found: suggest(p),
        mode: { mode: "keyword-only", reason: NO_DB },
      });
  });

  test("Act: in-memory matching, with citations", async () => {
    const out = await searchAct("second appeal ninety days", {});
    expect(out.mode).toEqual({ mode: "keyword-only", reason: NO_DB });
    expect(out.hits[0]).toMatchObject({
      id: "s19(3)",
      citation: "Right to Information Act, 2005, s. 19(3)",
    });
    expect((await searchAct("***", {})).hits).toEqual([]);
  });
});

describe("bindings present (fake DB, Vectorize, AI)", () => {
  const calls: { model: string; namespace?: string }[] = [];
  const env: SearchBindings = {
    DB,
    VECTORIZE: {
      query: async (_v, o) => {
        calls.push({ model: "vectorize", namespace: o.namespace });
        // Meaning-based neighbours the keywords miss.
        return o.namespace === "act"
          ? { matches: [{ id: "s7(1)", score: 0.9 }] }
          : { matches: [{ id: "110", score: 0.9 }] }; // CAG
      },
    },
    AI: {
      run: async (model: string, input: { contexts?: unknown[] }) => {
        calls.push({ model });
        if (model === "@cf/baai/bge-m3") return { data: [[0.1]] };
        // Reranker: keep the fused order.
        return {
          response: (input.contexts ?? []).map((_, i) => ({
            id: i,
            score: 1 - i / 100,
          })),
        };
      },
    } as AiLike,
  };

  test("Act: hybrid finds s7(1) for 'time limit to reply'", async () => {
    calls.length = 0;
    const out = await searchAct("time limit to reply", env);
    expect(out.mode).toEqual({ mode: "hybrid" });
    expect(out.hits.map((h) => h.id)).toContain("s7(1)");
    expect(calls).toEqual([
      { model: "@cf/baai/bge-m3" },
      { model: "vectorize", namespace: "act" },
      { model: "@cf/baai/bge-reranker-base" },
    ]);
  });

  test("offices: searches only when the table leaves room", async () => {
    calls.length = 0;
    const out = await suggestOffices("audit of government accounts", env);
    expect(out.mode).toEqual({ mode: "hybrid" });
    expect(out.found).toContainEqual({
      kind: "central",
      name: "Comptroller and Auditor General of India",
      ministry: expect.any(String),
    });
    expect(calls).toContainEqual({
      model: "vectorize",
      namespace: "authorities",
    });

    calls.length = 0; // a state matter is answered without searching
    expect(
      (await suggestOffices("my ration card was cancelled", env)).mode,
    ).toBeUndefined();
    expect(calls).toEqual([]);
  });

  test("AI failure falls back to keyword-only with the reason", async () => {
    const out = await searchAct("appeal", {
      ...env,
      AI: { run: () => Promise.reject(new Error("4006: neurons used up")) },
    });
    expect(out.mode).toEqual({
      mode: "keyword-only",
      reason: "4006: neurons used up",
    });
    expect(out.hits[0]?.id).toMatch(/^s19\(/);
  });

  test("DB alone: keyword-only, says what is missing", async () => {
    expect((await searchAct("appeal", { DB })).mode).toEqual({
      mode: "keyword-only",
      reason: "VECTORIZE binding is missing",
    });
    expect(
      (await searchAct("appeal", { DB, VECTORIZE: env.VECTORIZE })).mode,
    ).toEqual({ mode: "keyword-only", reason: "AI binding is missing" });
  });
});

// Keyword path of the hybrid code (DB bound, no Vectorize) on node:sqlite FTS5,
// next to what `/` serves today. The embedding + rerank path needs Workers AI
// and is NOT measured here. Floors are the measured scores.
describe("eval: offices (eval/problems.json)", () => {
  const { problems } = officeSet as {
    problems: { id: number; split: string; text: string; answer: string }[];
  };
  const name = (s: { kind: string; name?: string }) =>
    s.kind === "state" ? "STATE" : s.name!;
  for (const [split, want] of [
    ["dev", { top1: 25, top3: 25, at5: 25 }],
    ["heldout", { top1: 24, top3: 25, at5: 25 }],
  ] as const) {
    test(split, async () => {
      const ps = problems.filter((p) => p.split === split);
      const score = { top1: 0, top3: 0, at5: 0 };
      const today = { top1: 0, top3: 0, at5: 0 };
      for (const p of ps) {
        const got = (await suggestOffices(p.text, { DB }, 5)).found.map(name);
        const old = suggest(p.text, 5).map(name);
        for (const [s, g] of [
          [score, got],
          [today, old],
        ] as const) {
          if (g[0] === p.answer) s.top1++;
          if (g.slice(0, 3).includes(p.answer)) s.top3++;
          if (g.includes(p.answer)) s.at5++;
        }
      }
      console.log(
        `offices ${split} (n=${ps.length}) keyword path: ${JSON.stringify(score)}; suggest(): ${JSON.stringify(today)}`,
      );
      expect(score.top1).toBeGreaterThanOrEqual(want.top1);
      expect(score.top3).toBeGreaterThanOrEqual(want.top3);
      expect(score.at5).toBeGreaterThanOrEqual(want.at5);
    });
  }
});

describe("eval: Act questions (eval/act-questions.json)", () => {
  const { questions } = actSet as {
    questions: { id: number; split: string; text: string; gold: string[] }[];
  };
  for (const [split, want] of [
    ["dev", { fts: 12, mem: 12 }],
    ["heldout", { fts: 12, mem: 12 }],
  ] as const) {
    test(split, async () => {
      const qs = questions.filter((q) => q.split === split);
      let fts = 0;
      let mem = 0;
      const misses: string[] = [];
      for (const q of qs) {
        const a = (await searchAct(q.text, { DB })).hits.map((h) => h.id);
        const b = (await searchAct(q.text, {})).hits.map((h) => h.id);
        fts += recallAtK(a, q.gold);
        mem += recallAtK(b, q.gold);
        if (recallAtK(a, q.gold) < 1)
          misses.push(`#${q.id} ${q.text} → ${a.join(" ")} (want ${q.gold})`);
      }
      console.log(
        `act ${split} (n=${qs.length}) recall@5: FTS5 keyword ${fts.toFixed(1)}, in-memory ${mem.toFixed(1)}\n  FTS5 misses:\n  ${misses.join("\n  ")}`,
      );
      expect(fts).toBeGreaterThanOrEqual(want.fts);
      expect(mem).toBeGreaterThanOrEqual(want.mem);
    });
  }
});

test("a failing D1 falls back to built-in matching and says why", async () => {
  const broken: D1Like = {
    prepare: () => ({
      bind: () => ({
        all: () => Promise.reject(new Error("no such table: authorities")),
      }),
    }),
  };
  const problem = officeSet.problems[0]!.text;
  expect(await suggestOffices(problem, { DB: broken })).toEqual({
    found: suggest(problem, 3),
    mode: {
      mode: "keyword-only",
      reason: "search index failed (no such table: authorities)",
    },
  });
  const act = await searchAct("second appeal ninety days", { DB: broken });
  expect(act.mode).toEqual({
    mode: "keyword-only",
    reason: "search index failed (no such table: authorities)",
  });
  expect(act.hits).toEqual(
    (await searchAct("second appeal ninety days", {})).hits,
  );
});
