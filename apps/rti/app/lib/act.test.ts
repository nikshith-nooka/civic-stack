/// <reference types="node" />
import { DatabaseSync } from "node:sqlite";
import { type D1Like, keyword } from "@civic/search";
import { describe, expect, test } from "vitest";
import { act, actStatements, getUnit } from "./act";

const db = new DatabaseSync(":memory:");
for (const s of actStatements("act")) db.prepare(s.sql).run(...s.params);
const d1: D1Like = {
  prepare: (sql) => ({
    bind: (...values) => ({
      all: async <T>() => ({
        results: db.prepare(sql).all(...(values as string[])) as T[],
      }),
    }),
  }),
};

async function rank(query: string, match: (id: string) => boolean) {
  const ids = (await keyword(d1, "act", query, 20)).map((h) => h.id);
  const r = ids.findIndex(match) + 1; // 0 = not in the top 20
  console.log(`${JSON.stringify(query)}: rank ${r}; top 5 ${ids.slice(0, 5)}`);
  return r;
}

test("data covers 31 sections and 2 schedules", () => {
  expect(act.meta).toMatchObject({ sections: 31, schedules: 2 });
  expect(getUnit("s7(1)")?.citation).toBe(
    "Right to Information Act, 2005, s. 7(1)",
  );
  expect(getUnit("nope")).toBeUndefined();
});

test("every unit is in the FTS table", () => {
  const { n } = db.prepare("SELECT count(*) AS n FROM act").get() as {
    n: number;
  };
  expect(n).toBe(act.units.length);
});

test("an unsafe table name is refused", () => {
  expect(() => actStatements("act; DROP TABLE x")).toThrow();
});

describe("keyword search over the Act", () => {
  // Known failure, kept visible: s7(1) says "within thirty days of the
  // receipt of the request" and has none of these words, so BM25 alone does
  // not return it (not in the top 20). `test.fails` turns red once it passes.
  test.fails('"time limit to reply" → s7(1) in the top 3', async () => {
    const r = await rank("time limit to reply", (id) => id === "s7(1)");
    expect(r).toBeGreaterThan(0);
    expect(r).toBeLessThanOrEqual(3);
  });

  test('"appeal" → a s19 unit in the top 3', async () => {
    const r = await rank("appeal", (id) => id.startsWith("s19("));
    expect(r).toBeGreaterThan(0);
    expect(r).toBeLessThanOrEqual(3);
  });

  test('"fee" → s6(1) or s7 in the top 5', async () => {
    const r = await rank("fee", (id) => id === "s6(1)" || id.startsWith("s7("));
    expect(r).toBeGreaterThan(0);
    expect(r).toBeLessThanOrEqual(5);
  });
});
