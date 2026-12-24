import { describe, expect, test } from "vitest";
import evalSet from "../../eval/problems.json";
import { suggest } from "./authority.server";
import { STATE_MESSAGE } from "./authority";

test("table answers carry their ministry from the rtionline list", () => {
  const [first] = suggest("My EPF withdrawal is pending");
  expect(first).toEqual({
    kind: "central",
    name: "Employees Provident Fund Organisation",
    ministry: expect.stringMatching(/Labour/),
  });
});

test("a state matter gets the state message alone", () => {
  expect(suggest("my ration card was cancelled")).toEqual([
    { kind: "state", message: STATE_MESSAGE },
  ]);
});

test("an office named in full is found without a table rule", () => {
  expect(
    suggest("Comptroller and Auditor General of India audit report")[0],
  ).toMatchObject({ name: "Comptroller and Auditor General of India" });
  expect(suggest("zzzz qqqq")).toEqual([]);
});

// The eval of what `/` actually serves. Floors are the measured scores;
// suggest() has not been tuned on heldout.
describe("eval of suggest() (apps/rti/eval/problems.json)", () => {
  const { problems } = evalSet as {
    problems: { id: number; split: string; text: string; answer: string }[];
  };
  for (const [split, want] of [
    ["dev", { top1: 25, top3: 25 }],
    ["heldout", { top1: 23, top3: 23 }],
  ] as const) {
    test(split, () => {
      const ps = problems.filter((p) => p.split === split);
      let top1 = 0;
      let top3 = 0;
      for (const p of ps) {
        const got = suggest(p.text).map((s) =>
          s.kind === "state" ? "STATE" : s.name,
        );
        if (got[0] === p.answer) top1++;
        if (got.includes(p.answer)) top3++;
        else
          console.log(`${split} miss #${p.id} ${p.text} → ${got.join(" | ")}`);
      }
      console.log(
        `suggest() ${split}: top-1 ${top1}/${ps.length}, top-3 ${top3}/${ps.length}`,
      );
      expect(top1).toBeGreaterThanOrEqual(want.top1);
      expect(top3).toBeGreaterThanOrEqual(want.top3);
    });
  }
});
