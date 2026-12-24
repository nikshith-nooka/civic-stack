// The application as an A4 PDF, made on the device with pdf-lib. Fonts are the
// app's own OFL files from /fonts (subset on embed), so Hindi and Telugu text
// the applicant types renders as typed. Large: import this module lazily.
import { create, registerFormat, registerShaper } from "fontkit/core";
import { WOFFFont } from "fontkit/formats/WOFFFont";
import { IndicShaper } from "fontkit/shapers/IndicShaper";
import { PDFDocument, type PDFFont, type PDFPage, grayscale } from "pdf-lib";
import type { Block, Draft } from "./draft";

// fontkit 3, not @pdf-lib/fontkit: the old fork fails on these Noto fonts
// (WOFF2 subsetting, GPOS anchors). pdf-lib wants fontkit 1's encodeStream().
registerFormat(WOFFFont);
registerShaper(IndicShaper);
const fontkit = {
  create(data: Uint8Array) {
    const font = create(data) as ReturnType<typeof create> & {
      createSubset(): object;
    };
    const createSubset = font.createSubset.bind(font);
    font.createSubset = () => {
      const subset = createSubset() as { encode(): Uint8Array };
      return Object.assign(subset, {
        encodeStream() {
          const stream = {
            on(event: string, cb: (b?: Uint8Array) => void) {
              if (event === "data") cb(subset.encode());
              if (event === "end") cb();
              return stream;
            },
          };
          return stream;
        },
      });
    };
    return font;
  },
};

// WOFF 1 copies of the site's woff2 files (fontTools, flavor change only):
// fontkit cannot subset WOFF2's transformed glyf table.
export const FONT_FILES = {
  regular: "noto-sans-latin-400-normal.woff",
  bold: "noto-sans-latin-600-normal.woff",
  devanagari: "noto-sans-devanagari-devanagari-400-normal.woff",
  telugu: "noto-sans-telugu-telugu-400-normal.woff",
} as const;

export type LoadFont = (file: string) => Promise<ArrayBuffer | Uint8Array>;

const fromSite: LoadFont = async (file) => {
  const res = await fetch(`/fonts/${file}`);
  if (!res.ok) throw new Error(`font ${file}: ${res.status}`);
  return res.arrayBuffer();
};

const DEVANAGARI = /\p{Script=Devanagari}/u;
const TELUGU = /\p{Script=Telugu}/u;

const [W, H] = [595.28, 841.89]; // A4 in points
const M = 50; // margin, about 18 mm
const SIZE = 10.5;
const LEAD = 1.4;

/** A font with the code points it covers. */
interface Face {
  font: PDFFont;
  has: Set<number>;
}

/** Fallback chain: the first face is the style's own, the rest cover scripts. */
type Faces = [Face, ...Face[]];

interface Run {
  text: string;
  face: Face;
}

/** Splits text into runs, each drawn in one face. Stays in the current face while it has the glyph. */
function runs(text: string, faces: Faces): Run[] {
  const out: Run[] = [];
  let last: Run | undefined;
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    const face =
      last && (last.face.has.has(cp) || ch === " ")
        ? last.face
        : (faces.find((f) => f.has.has(cp)) ?? faces[0]);
    if (last?.face === face) last.text += ch;
    else out.push((last = { text: ch, face }));
  }
  return out;
}

const width = (text: string, faces: Faces, size: number) =>
  runs(text, faces).reduce(
    (w, r) => w + r.face.font.widthOfTextAtSize(r.text, size),
    0,
  );

const graphemes = (s: string) =>
  [
    ...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s),
  ].map((g) => g.segment);

/** Greedy word wrap; a word wider than the line is broken between graphemes. */
function wrap(text: string, faces: Faces, size: number, max: number) {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/ +/)) {
      const next = line ? `${line} ${word}` : word;
      if (width(next, faces, size) <= max) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      for (const g of width(word, faces, size) > max ? graphemes(word) : [word])
        if (line && width(line + g, faces, size) > max) {
          lines.push(line);
          line = g;
        } else line += g;
    }
    lines.push(line);
  }
  return lines;
}

export async function draftToPdf(
  draft: Draft,
  loadFont: LoadFont = fromSite,
): Promise<Uint8Array> {
  const all = draft.blocks.map((b) => b.text).join("\n");
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit as never);
  doc.setTitle("RTI application");
  doc.setCreator("RTI Saathi");

  const embed = async (file: string): Promise<Face> => {
    const font = await doc.embedFont(new Uint8Array(await loadFont(file)), {
      subset: true,
    });
    return { font, has: new Set(font.getCharacterSet()) };
  };
  // Only the scripts the draft uses are fetched and embedded.
  const [regular, bold, ...scripts] = await Promise.all([
    embed(FONT_FILES.regular),
    embed(FONT_FILES.bold),
    ...(DEVANAGARI.test(all) ? [embed(FONT_FILES.devanagari)] : []),
    ...(TELUGU.test(all) ? [embed(FONT_FILES.telugu)] : []),
  ]);
  const body: Faces = [regular, ...scripts];
  const strong: Faces = [bold, ...scripts];

  let page: PDFPage = doc.addPage([W, H]);
  let y = H - M;

  const line = (
    text: string,
    { faces = body, size = SIZE, x = M, color = grayscale(0), num = "" } = {},
  ) => {
    if (y - size * LEAD < M) {
      page = doc.addPage([W, H]);
      y = H - M;
    }
    y -= size * LEAD;
    if (num) page.drawText(num, { x: M, y, size, font: faces[0].font, color });
    for (const r of runs(text, faces)) {
      page.drawText(r.text, { x, y, size, font: r.face.font, color });
      x += r.face.font.widthOfTextAtSize(r.text, size);
    }
  };
  const para = (text: string, opts: Parameters<typeof line>[1] = {}) => {
    const x = opts.x ?? M;
    for (const l of wrap(
      text,
      opts.faces ?? body,
      opts.size ?? SIZE,
      W - M - x,
    ))
      line(l, opts);
  };
  const gap = (pt = SIZE * 0.55) => (y -= pt);

  const draw: Record<Block["kind"], (b: Block) => void> = {
    heading: (b) => para(b.text, { faces: strong, size: 13 }),
    address: (b) => para(b.text),
    para: (b) => para(b.text),
    list: (b) =>
      (b.items ?? [b.text]).forEach((q, i) => {
        wrap(q, body, SIZE, W - 2 * M - 22).forEach((l, j) =>
          line(l, { x: M + 22, num: j ? "" : `${i + 1}.` }),
        );
        gap(SIZE * 0.3);
      }),
    signature: (b) => {
      const [closing = "", ...rest] = b.text.split("\n");
      para(closing);
      gap(SIZE * 3); // room to sign
      para(rest.join("\n"));
    },
    citation: (b) => {
      const [title = "", ...rest] = b.text.split("\n");
      para(title, { faces: strong, size: 9 });
      for (const r of rest) para(r, { size: 8.5 });
    },
    notice: (b) => {
      // At the foot of the last page.
      const size = 8.5;
      const lines = wrap(b.text, body, size, W - 2 * M);
      const h = lines.length * size * LEAD;
      if (y - h < M) {
        page = doc.addPage([W, H]);
        y = H - M;
      }
      y = M + h;
      for (const l of lines) line(l, { size, color: grayscale(0.35) });
    },
  };

  for (const b of draft.blocks) {
    if (b.kind === "citation" || b.kind === "signature") gap(SIZE);
    draw[b.kind](b);
    gap();
  }
  return doc.save();
}
