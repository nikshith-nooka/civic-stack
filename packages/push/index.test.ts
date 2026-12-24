import { expect, test } from "vitest";
import { isDue } from "./index";

test("isDue is false before and true at the due time", () => {
  const due = new Date("2027-01-30T00:00:00Z");
  expect(isDue(due, new Date("2027-01-29T23:59:59Z"))).toBe(false);
  expect(isDue(due, due)).toBe(true);
});
