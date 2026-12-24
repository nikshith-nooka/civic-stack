import { expect, test } from "vitest";
import { normalizeQuery } from "./index";

test("normalizeQuery trims, lowercases and collapses spaces", () => {
  expect(normalizeQuery("  Paracetamol   500 MG ")).toBe("paracetamol 500 mg");
});
