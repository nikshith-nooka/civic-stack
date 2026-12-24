import { describe, expect, test } from "vitest";
import { act } from "./act";
import { buildDraft, type DraftInput, toPlainText } from "./draft";
import { RULES, T, WARN } from "./templates";

// Rules citations allowed by docs/sources.md (row 2: RTI Rules 2012, r. 3–5).
const ALLOWED_RULES = [
  "Right to Information Rules, 2012, r. 3",
  "Right to Information Rules, 2012, r. 4",
  "Right to Information Rules, 2012, r. 5",
];
const unitIds = new Set(act.units.map((u) => u.id));
const citations = new Set(act.units.map((u) => u.citation));

const base: DraftInput = {
  applicant: {
    name: "A. Applicant",
    address: "1 Example Street\nExample Town 000000",
    phone: "00000 00000",
    email: "applicant@example.org",
    bpl: false,
  },
  authority: { name: "Example Office", ministry: "Ministry of Examples" },
  subject: "Road repair records for Example Ward",
  questions: [
    "Copies of the work orders for road repair in Example Ward, 2025.",
    "The amount paid to each contractor  for that work.",
  ],
  period: { from: "1 April 2025", to: "31 March 2026" },
  format: "copy",
  feeMode: "ipo",
  date: "24 December 2026",
};

const cases: [string, DraftInput][] = [
  ["central, IPO, copies", base],
  [
    "central, online, electronic",
    { ...base, feeMode: "online", format: "electronic" },
  ],
  [
    "central, DD, inspection",
    { ...base, feeMode: "dd", format: "inspection", period: undefined },
  ],
  [
    "BPL",
    {
      ...base,
      feeMode: "bpl",
      applicant: {
        ...base.applicant,
        bpl: true,
        bplCertificateRef: "BPL/0000/1",
      },
    },
  ],
  [
    "BPL without reference",
    { ...base, feeMode: "bpl", applicant: { ...base.applicant, bpl: true } },
  ],
  ["state", { ...base, authority: { state: true } }],
  [
    "state BPL",
    {
      ...base,
      authority: { state: true },
      applicant: { ...base.applicant, bpl: true },
    },
  ],
  ["fee mode BPL but not BPL", { ...base, feeMode: "bpl" }],
];

/** Every string the applicant typed, longest first. */
function inputs(i: DraftInput): string[] {
  const a = i.applicant;
  const all = [
    a.name,
    a.address,
    a.phone,
    a.email,
    a.bplCertificateRef,
    "name" in i.authority ? i.authority.name : undefined,
    "name" in i.authority ? i.authority.ministry : undefined,
    i.subject,
    ...i.questions,
    i.period?.from,
    i.period?.to,
    i.date,
  ];
  return all
    .filter((s): s is string => !!s)
    .sort((x, y) => y.length - x.length);
}

describe.each(cases)("%s", (_, input) => {
  const draft = buildDraft(input);

  test("every cites id exists in data/rti-act.json", () => {
    const ids = draft.blocks.flatMap((b) => b.cites ?? []);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(unitIds, id).toContain(id);
  });

  test("every Rules citation is in the allowed list", () => {
    for (const r of draft.blocks.flatMap((b) => b.rules ?? []))
      expect(ALLOWED_RULES).toContain(r);
  });

  test("the applicant's text appears verbatim", () => {
    const text = draft.blocks.map((b) => b.text).join("\n");
    for (const s of inputs(input)) expect(text).toContain(s);
  });

  test("every line is a template sentence, the applicant's input or a citation", () => {
    const templates = new Set(
      Object.values(T).map((t) => t.text.replace(/\{\w+\}/g, "")),
    );
    const allowed = new Set([
      ...templates,
      ...citations,
      ...Object.values(RULES),
    ]);
    for (const b of draft.blocks) {
      let rest = b.text;
      for (const s of inputs(input)) rest = rest.split(s).join("");
      for (const line of rest.split("\n").filter(Boolean))
        expect(allowed, `${b.kind}: ${JSON.stringify(line)}`).toContain(line);
    }
  });

  test("a not-legal-advice notice is last", () => {
    expect(draft.blocks.at(-1)).toEqual({
      kind: "notice",
      text: T.notice.text,
    });
  });
});

test("citation block lists exactly the sections and Rules used", () => {
  const d = buildDraft(base);
  const c = d.blocks.find((b) => b.kind === "citation")!;
  const used = d.blocks.filter((b) => b.kind !== "citation");
  expect(new Set(c.cites)).toEqual(new Set(used.flatMap((b) => b.cites ?? [])));
  expect(c.rules).toEqual([RULES.r3, RULES.r4]);
  expect(c.text).toContain("Right to Information Act, 2005, s. 7(1)");
});

test("grievance-style questions get warnings, not blocks", () => {
  const d = buildDraft({
    ...base,
    questions: [
      "Why was my application rejected?",
      "When will the road be repaired?",
      "Details of action taken against the engineer.",
      "Copies of the file notings.",
    ],
  });
  expect(d.warnings.filter((w) => w.startsWith("Question 1 "))).toHaveLength(1);
  expect(
    d.warnings.some((w) => w.startsWith('Question 2 asks "when will"')),
  ).toBe(true);
  expect(
    d.warnings.some((w) => w.startsWith("Question 3 asks for action")),
  ).toBe(true);
  expect(d.warnings.some((w) => w.startsWith("Question 4"))).toBe(false);
  expect(toPlainText(d)).toContain("Why was my application rejected?");
});

test("more than 500 words → warning; 500-ish words → none", () => {
  expect(buildDraft(base).warnings).not.toContain(WARN.words);
  const long = buildDraft({ ...base, questions: ["word ".repeat(500).trim()] });
  expect(long.warnings).toContain(WARN.words);
});

test("BPL: no fee sentence, cites r. 5 and needs the certificate reference", () => {
  const input = cases.find(([n]) => n === "BPL")![1];
  const d = buildDraft(input);
  const text = toPlainText(d);
  expect(text).not.toMatch(/ten rupees|two rupees/);
  expect(text).toContain("Certificate reference: BPL/0000/1");
  expect(d.blocks.flatMap((b) => b.rules ?? [])).toContain(RULES.r5);
  expect(d.warnings).not.toContain(WARN.bplNoRef);

  const noRef = buildDraft(
    cases.find(([n]) => n === "BPL without reference")![1],
  );
  expect(noRef.warnings).toContain(WARN.bplNoRef);
  expect(toPlainText(noRef)).not.toContain("Certificate reference");

  expect(buildDraft({ ...base, feeMode: "bpl" }).warnings).toContain(
    WARN.bplMismatch,
  );
});

test("state authority: State PIO, no central Rules, warning", () => {
  const d = buildDraft({ ...base, authority: { state: true } });
  const text = toPlainText(d);
  expect(d.warnings).toContain(WARN.state);
  expect(text).toContain(T.toState.text);
  expect(text).not.toContain(T.toCentral.text);
  expect(text).not.toMatch(/ten rupees|two rupees/);
  expect(d.blocks.flatMap((b) => b.rules ?? [])).toEqual([]);
});

test("toPlainText numbers the questions", () => {
  const text = toPlainText(buildDraft(base));
  expect(text).toContain(`1. ${base.questions[0]}`);
  expect(text).toContain(`2. ${base.questions[1]}`);
  console.log(text);
});

test("a question with a line break stays one numbered item", () => {
  const text = toPlainText(
    buildDraft({ ...base, questions: ["First line\nsecond line", "Next"] }),
  );
  expect(text).toContain("1. First line\n   second line\n2. Next");
  expect(text).not.toContain("3. ");
});
