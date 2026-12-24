import { describe, expect, test } from "vitest";
import { act } from "./act";
import { type AppealInput, buildAppeal } from "./appeal";
import { toPlainText } from "./draft";
import { A, APPEAL_WARN, T } from "./templates";

const unitIds = new Set(act.units.map((u) => u.id));
const citations = new Set(act.units.map((u) => u.citation));

const base: AppealInput = {
  appellant: {
    name: "A. Applicant",
    address: "1 Example Street\nExample Town 000000",
    phone: "00000 00000",
    email: "applicant@example.org",
  },
  authority: "Example Office, Ministry of Examples",
  application: {
    date: "1 January 2027",
    subject: "Road repair records for Example Ward",
    reference: "EXMPL/R/2027/00001",
  },
  grounds: ["no-reply"],
  date: "10 February 2027",
};

const withReply: AppealInput = {
  ...base,
  reply: { date: "20 January 2027", reference: "EX/RTI/1" },
  grounds: ["incomplete", "refused", "fee"],
  refusedUnder: "s8(1)(j)",
  details: "Item 2 was not answered. The  reply said  it was personal.",
};

const cases: [string, AppealInput][] = [
  ["no reply", base],
  ["reply, three grounds, details", withReply],
  [
    "late, minimal",
    {
      ...base,
      appellant: { name: "B", address: "Somewhere" },
      application: { date: "2 Jan 2027", subject: "Ration card status" },
      lateReason: "I was in hospital from 1 to 20 March.",
    },
  ],
  ["no grounds", { ...base, grounds: [] }],
];

/** Every string the appellant typed, longest first, plus unit citations. */
function inputs(i: AppealInput): string[] {
  const a = i.appellant;
  return [
    a.name,
    a.address,
    a.phone,
    a.email,
    i.authority,
    i.application.date,
    i.application.subject,
    i.application.reference,
    i.reply?.date,
    i.reply?.reference,
    i.details,
    i.lateReason,
    i.date,
  ]
    .filter((s): s is string => !!s)
    .sort((x, y) => y.length - x.length);
}

describe.each(cases)("%s", (_, input) => {
  const appeal = buildAppeal(input);

  test("every cites id exists in data/rti-act.json", () => {
    const ids = appeal.blocks.flatMap((b) => b.cites ?? []);
    expect(ids).toContain("s19(1)");
    for (const id of ids) expect(unitIds, id).toContain(id);
  });

  test("no RTI Rules are cited", () => {
    expect(appeal.blocks.flatMap((b) => b.rules ?? [])).toEqual([]);
  });

  test("the appellant's text appears verbatim", () => {
    const text = appeal.blocks.map((b) => b.text).join("\n");
    for (const s of inputs(input)) expect(text).toContain(s);
  });

  test("every line is a template sentence, the appellant's input or a citation", () => {
    const templates = new Set(
      [...Object.values(A), ...Object.values(T)].map((t) =>
        t.text.replace(/\{\w+\}/g, ""),
      ),
    );
    // Citations are allowed whole lines and, for a refusal, inside a sentence.
    const strip = [...inputs(input), ...citations].sort(
      (x, y) => y.length - x.length,
    );
    for (const b of appeal.blocks) {
      let rest = b.text;
      for (const s of strip) rest = rest.split(s).join("");
      for (const line of rest.split("\n").filter(Boolean))
        expect(templates, `${b.kind}: ${JSON.stringify(line)}`).toContain(line);
    }
  });

  test("a not-legal-advice notice is last", () => {
    expect(appeal.blocks.at(-1)).toEqual({
      kind: "notice",
      text: T.notice.text,
    });
  });
});

test("no reply: deemed refusal (s7(2)) and free of charge (s7(6))", () => {
  const d = buildAppeal(base);
  const text = toPlainText(d);
  expect(text).toContain(A.noReply.text);
  expect(text).toContain(A.freeOfCharge.text);
  const c = d.blocks.find((b) => b.kind === "citation")!;
  expect(c.cites).toEqual(
    expect.arrayContaining(["s7(1)", "s7(2)", "s7(6)", "s19(1)"]),
  );
  expect(d.warnings).toEqual([]);
});

test("refused: names the section picked, cites it and s19(5)", () => {
  const d = buildAppeal(withReply);
  const text = toPlainText(d);
  expect(text).toContain(
    "The Public Information Officer refused the information, citing Right to Information Act, 2005, s. 8(1)(j). Under section 19(5)",
  );
  expect(d.blocks.flatMap((b) => b.cites ?? [])).toEqual(
    expect.arrayContaining(["s8(1)(j)", "s19(5)", "s7(3)"]),
  );
  expect(text).not.toContain(A.freeOfCharge.text);
  expect(text).toContain(A.encloseReply.text);
  expect(() => buildAppeal({ ...withReply, refusedUnder: "s99" })).toThrow();
  expect(() =>
    buildAppeal({ ...withReply, refusedUnder: undefined }),
  ).toThrow();
});

test("late appeal states the reason under the s19(1) proviso", () => {
  const d = buildAppeal({ ...base, lateReason: "I was unwell." });
  expect(toPlainText(d)).toContain(
    "This appeal is filed after thirty days. I was prevented from filing it in time by: I was unwell.",
  );
});

test("warnings", () => {
  expect(buildAppeal({ ...base, grounds: [] }).warnings).toEqual([
    APPEAL_WARN.noGrounds,
  ]);
  expect(
    buildAppeal({ ...base, reply: { date: "5 Jan 2027" } }).warnings,
  ).toEqual([APPEAL_WARN.noReplyWithReply]);
});

test("plain text", () => {
  console.log(toPlainText(buildAppeal(withReply)));
});
