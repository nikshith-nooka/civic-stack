import { readFile } from "node:fs/promises";
import { PDFDocument, PDFName, PDFDict } from "pdf-lib";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { expect, test } from "vitest";
import { buildDraft, type DraftInput } from "./draft";
import { draftToPdf } from "./pdf";

const loadFont = (f: string) =>
  readFile(new URL(`../../public/fonts/${f}`, import.meta.url));

const TELUGU = "రోడ్డు మరమ్మతు పనుల ఆదేశాల ప్రతులు";
const HINDI = "सड़क मरम्मत के कार्य आदेशों की प्रतियाँ";

const input: DraftInput = {
  applicant: {
    name: "A. Applicant",
    address: "1 Example Street\nTestville 000000",
    bpl: false,
  },
  authority: { name: "Example Office", ministry: "Ministry of Examples" },
  subject: "Road repair records",
  questions: [TELUGU, HINDI, "First line\nsecond line of the same question"],
  format: "copy",
  feeMode: "ipo",
  date: "24 December 2026",
};

async function textOf(bytes: Uint8Array) {
  const pdf = await getDocument({ data: bytes.slice() }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const c = await (await pdf.getPage(i)).getTextContent();
    pages.push(c.items.map((t) => ("str" in t ? t.str : "")).join(""));
  }
  return { numPages: pdf.numPages, text: pages.join("\n") };
}

async function fontNames(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes);
  const names = new Set<string>();
  for (const p of doc.getPages()) {
    const fonts = p.node.Resources()?.lookup(PDFName.of("Font"), PDFDict);
    for (const ref of fonts?.values() ?? []) {
      const f = doc.context.lookup(ref, PDFDict);
      names.add(f.get(PDFName.of("BaseFont"))!.toString());
    }
  }
  return [...names];
}

test("A4, one page, subset fonts for each script used", async () => {
  const bytes = await draftToPdf(buildDraft(input), loadFont);
  const doc = await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBe(1);
  const { width, height } = doc.getPage(0).getSize();
  expect([Math.round(width), Math.round(height)]).toEqual([595, 842]);

  const names = await fontNames(bytes);
  for (const family of [
    "NotoSans-Regular",
    "NotoSansDevanagari",
    "NotoSansTelugu",
  ])
    expect(
      names.some((n) => n.includes(family)),
      family,
    ).toBe(true);
  // Subset: the fonts alone are over 150 kB.
  expect(bytes.length).toBeLessThan(40_000);
});

test("Telugu and Hindi text survives, no replacement characters", async () => {
  const { text } = await textOf(await draftToPdf(buildDraft(input), loadFont));
  // Extraction gives glyphs in visual order (vowel signs and reph move), so
  // compare each word's characters, not their order. Devanagari ligatures such
  // as ों map back imperfectly, so for Hindi compare letters, not vowel signs.
  const words = (s: string, keep: (c: string) => boolean = () => true) =>
    s
      .replace(/\d+\./g, " ")
      .split(/\s+/)
      .map((w) => [...w].filter(keep).sort().join(""))
      .filter(Boolean);
  expect(words(text)).toEqual(expect.arrayContaining(words(TELUGU)));
  const letter = (c: string) => /[\u0904-\u0939]/.test(c);
  expect(words(text, letter)).toEqual(
    expect.arrayContaining(words(HINDI, letter)),
  );
  expect(text).not.toMatch(/[?\uFFFD]/);
});

test("layout: numbered questions, fee, signature, provisions, notice last", async () => {
  const { text } = await textOf(await draftToPdf(buildDraft(input), loadFont));
  for (const s of [
    "1.",
    "2.",
    "3.First line",
    "ten rupees",
    "Yours faithfully,",
    "Date: 24 December 2026",
    "Provisions referred to",
    "Right to Information Act, 2005, s. 7(1)",
  ])
    expect(text.replace(/ /g, "")).toContain(s.replace(/ /g, ""));
  expect(text).not.toMatch(/\b4\./); // the two-line question is one item
  expect(text.replace(/\s/g, "")).toMatch(/checkitbeforeyousendit\.$/);
});

test("a long draft flows onto more pages; Latin-only drafts embed only Latin fonts", async () => {
  const long = {
    ...input,
    questions: Array(40).fill(
      "A question long enough to wrap onto a second line of the page, with more words.",
    ),
  };
  const bytes = await draftToPdf(buildDraft(long), loadFont);
  expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThan(1);
  const names = await fontNames(bytes);
  expect(
    names.some((n) => n.includes("Telugu") || n.includes("Devanagari")),
  ).toBe(false);
});
