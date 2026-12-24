import { expect, test } from "vitest";
import { caseDeadlines, daysUntil } from "./case";
import type { Case } from "./store";

const filed = (filedOn: string, filedVia?: Case["filedVia"]) =>
  ({ filedOn, filedVia, authority: { name: "X", ministry: "" } }) as Case & {
    filedOn: string;
  };

test("a case filed on 1 January is due on 31 January; 5 more days via an APIO", () => {
  expect(caseDeadlines(filed("2027-01-01")).replyDueOn).toBe("2027-01-31");
  expect(caseDeadlines(filed("2027-01-01", "apio")).replyDueOn).toBe(
    "2027-02-05",
  );
});

test("days until counts India calendar days", () => {
  // 23:00 UTC on 31 Dec is already 1 Jan in India.
  const now = new Date("2026-12-31T23:00:00Z");
  expect(daysUntil("2027-01-31", now)).toBe(30);
  expect(daysUntil("2027-01-01", now)).toBe(0);
  expect(daysUntil("2026-12-30", now)).toBe(-2);
});
