import "fake-indexeddb/auto";
import { expect, test } from "vitest";
import type { DraftInput } from "./draft";
import { exportAll, get, importAll, list, newCase, put, remove } from "./store";

const input: DraftInput = {
  applicant: { name: "A. Applicant", address: "1 Example Street", bpl: false },
  authority: { name: "Example Office", ministry: "Ministry of Examples" },
  subject: "Example",
  questions: ["One"],
  format: "copy",
  feeMode: "ipo",
  date: "24 December 2026",
};

test("put, get, list newest first, delete", async () => {
  const a = { ...newCase(input), updatedAt: "2026-12-01T00:00:00.000Z" };
  const b = { ...newCase(input), updatedAt: "2026-12-02T00:00:00.000Z" };
  await put(a);
  await put(b);
  expect(await get(a.id)).toEqual(a);
  expect((await list()).map((c) => c.id)).toEqual([b.id, a.id]);

  await put({
    ...a,
    filedOn: "2026-12-03",
    updatedAt: "2026-12-03T00:00:00.000Z",
  });
  expect((await get(a.id))?.filedOn).toBe("2026-12-03");
  expect((await list())[0]?.id).toBe(a.id);

  await remove(a.id);
  await remove(b.id);
  expect(await list()).toEqual([]);
});

test("export then import restores everything; newer local copies win", async () => {
  const a = newCase(input);
  const b = newCase({ ...input, subject: "Second" });
  await put(a);
  await put(b);
  const file = await exportAll();

  await remove(a.id);
  const newer = {
    ...b,
    input: { ...b.input, subject: "Edited" },
    updatedAt: "2999-01-01T00:00:00.000Z",
  };
  await put(newer);

  expect(await importAll(file)).toBe(1);
  expect(await get(a.id)).toEqual(a);
  expect((await get(b.id))?.input.subject).toBe("Edited");
});

test("import rejects files that are not backups", async () => {
  await expect(importAll("{}")).rejects.toThrow("Not an RTI Saathi backup");
  await expect(
    importAll(JSON.stringify({ app: "rti", version: 1, cases: [{ id: 1 }] })),
  ).rejects.toThrow("damaged");
  await expect(importAll("not json")).rejects.toThrow();
});
