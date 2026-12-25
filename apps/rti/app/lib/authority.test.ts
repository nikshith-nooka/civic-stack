/// <reference types="node" />
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { type D1Like, keyword, schema } from "@civic/search";
import { describe, expect, test } from "vitest";
import { findAuthority, fromTable, RULES, STATE_MESSAGE } from "./authority";

const root = new URL("../../../../", import.meta.url);
const data = JSON.parse(
  readFileSync(new URL("data/public-authorities.json", root), "utf8"),
) as { authorities: { id: number; name: string }[] };
const names = new Set(data.authorities.map((a) => a.name));
const evalSet = JSON.parse(
  readFileSync(new URL("apps/rti/eval/problems.json", root), "utf8"),
) as {
  problems: { id: number; split: string; text: string; answer: string }[];
};

/** D1-shaped wrapper over an in-memory FTS5 table of every authority name. */
function authoritiesDb(): D1Like {
  const db = new DatabaseSync(":memory:");
  db.exec(schema("authorities"));
  const insert = db.prepare("INSERT INTO authorities (id, text) VALUES (?, ?)");
  for (const a of data.authorities) insert.run(String(a.id), a.name);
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
const db = authoritiesDb();
const find = (q: string) => keyword(db, "authorities", q, 20);

test("every name in the table is in the rtionline list verbatim", () => {
  const missing = RULES.flatMap(([, ns]) => ns).filter(
    (n) => n !== "STATE" && !names.has(n),
  );
  expect(missing).toEqual([]);
});

test("every eval answer is in the list or STATE", () => {
  const bad = evalSet.problems.filter(
    (p) => p.answer !== "STATE" && !names.has(p.answer),
  );
  expect(bad).toEqual([]);
});

test("state matters say so instead of naming a central authority", async () => {
  expect(fromTable("ration card not issued")[0]).toBe("STATE");
  expect(await findAuthority("राशन कार्ड चाहिए", find)).toEqual([
    { kind: "state", message: STATE_MESSAGE },
  ]);
});

test("an authority named outright comes first, from search", async () => {
  const [first] = await findAuthority(
    "University of Hyderabad PhD admission list",
    find,
  );
  expect(first).toEqual({
    kind: "central",
    name: "University of Hyderabad",
    source: "search",
  });
});

/** Top-1 / top-3 accuracy on one split of the developer-written eval set. */
async function accuracy(split: string) {
  const ps = evalSet.problems.filter((p) => p.split === split);
  let top1 = 0;
  let top3 = 0;
  const misses: string[] = [];
  for (const p of ps) {
    const got = (await findAuthority(p.text, find, 3)).map((s) =>
      s.kind === "state" ? "STATE" : s.name,
    );
    if (got[0] === p.answer) top1++;
    if (got.includes(p.answer)) top3++;
    if (got[0] !== p.answer)
      misses.push(`#${p.id} ${p.text} → ${got.join(" | ")} (want ${p.answer})`);
  }
  console.log(
    `${split}: top-1 ${top1}/${ps.length}, top-3 ${top3}/${ps.length}` +
      (misses.length ? `\n  top-1 misses:\n  ${misses.join("\n  ")}` : ""),
  );
  return { top1, top3 };
}

// findAuthority() serves `/` only when the D1 binding exists (search.server.ts,
// #53); without it `/` uses suggest(), measured in authority.server.test.ts.
// Floors are the measured scores (dev after tuning, heldout scored once), so a
// rule change that loses a correct answer fails here.
describe("eval of findAuthority() with BM25 (the D1 path of `/`, #53)", () => {
  test("dev", async () => {
    expect(await accuracy("dev")).toEqual({ top1: 25, top3: 25 });
  });
  test("heldout", async () => {
    const { top1, top3 } = await accuracy("heldout");
    expect(top1).toBeGreaterThanOrEqual(24);
    expect(top3).toBeGreaterThanOrEqual(25);
  });
});
