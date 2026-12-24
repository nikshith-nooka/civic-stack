import { expect, test } from "vitest";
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
