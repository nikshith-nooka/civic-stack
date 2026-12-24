import { readFileSync } from "node:fs";
import { REMINDER_KINDS } from "@civic/push";
import { expect, test } from "vitest";

/** Runs public/sw.js against a fake `self`; returns its push handler's output. */
function load() {
  const handlers: Record<string, (e: unknown) => void> = {};
  const shown: { title: string; options: NotificationOptions }[] = [];
  const self = {
    addEventListener: (t: string, h: (e: unknown) => void) => (handlers[t] = h),
    registration: {
      showNotification: async (title: string, options: NotificationOptions) =>
        void shown.push({ title, options }),
    },
  };
  new Function(
    "self",
    readFileSync(`${import.meta.dirname}/../../public/sw.js`, "utf8"),
  )(self);
  const push = async (data: string | null) => {
    let wait: Promise<unknown> = Promise.resolve();
    handlers.push!({
      data: data === null ? null : { json: () => JSON.parse(data) },
      waitUntil: (p: Promise<unknown>) => (wait = p),
    });
    await wait;
    return shown.pop()!;
  };
  return push;
}

test("each kind shows its own text, chosen on the device", async () => {
  const push = load();
  const texts = new Set<string>();
  for (const kind of REMINDER_KINDS) {
    const n = await push(JSON.stringify({ id: "r1", kind }));
    expect(n.title).toBe("RTI Saathi");
    expect(n.options.body).not.toBe("You have an RTI reminder");
    expect(n.options.tag).toBe("r1");
    texts.add(n.options.body!);
  }
  expect(texts.size).toBe(REMINDER_KINDS.length);
  expect(
    (await push(JSON.stringify({ id: "r", kind: "rti-reply-due" }))).options
      .body,
  ).toBe("Your RTI reply is due today");
});

test("unknown kind, no data or bad data → a general text", async () => {
  const push = load();
  for (const data of [JSON.stringify({ kind: "__proto__" }), null, "not json"])
    expect((await push(data)).options.body).toBe("You have an RTI reminder");
});
