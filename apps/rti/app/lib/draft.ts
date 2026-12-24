// Builds an RTI application from fixed template sentences (templates.ts) and
// the applicant's own words. Pure: no network, no storage; runs on the device.
import { GRIEVANCE, T, type Rule, type Template, WARN } from "./templates";
import { getUnit } from "./act";

export interface DraftInput {
  applicant: {
    name: string;
    address: string;
    phone?: string;
    email?: string;
    bpl: boolean;
    bplCertificateRef?: string;
  };
  authority: { name: string; ministry: string } | { state: true };
  subject: string;
  questions: string[];
  period?: { from: string; to: string };
  format: "copy" | "inspection" | "electronic";
  feeMode: "ipo" | "dd" | "online" | "bpl";
  date: string;
}

export interface Block {
  kind:
    | "heading"
    | "address"
    | "para"
    | "list"
    | "citation"
    | "signature"
    | "notice";
  text: string;
  /** List blocks only: one entry per question, which may contain line breaks. */
  items?: string[];
  cites?: string[];
  rules?: Rule[];
}

export interface Draft {
  blocks: Block[];
  warnings: string[];
}

/** Template text with `{slot}`s filled from the applicant's input. */
function fill(t: Template, slots: Record<string, string>): string {
  return t.text.replace(/\{(\w+)\}/g, (_, k: string) => {
    if (slots[k] === undefined) throw new Error(`no value for {${k}}`);
    return slots[k];
  });
}

/** Lines of one block; cites and rules are the union of the templates used. */
export function block(
  kind: Block["kind"],
  lines: (Template | string)[],
): Block {
  const texts = lines.map((l) => (typeof l === "string" ? l : l.text));
  const b: Block = { kind, text: texts.join("\n") };
  if (kind === "list") b.items = texts;
  const ts = lines.filter((l): l is Template => typeof l !== "string");
  const cites = [...new Set(ts.flatMap((t) => t.cites ?? []))];
  const rules = [...new Set(ts.flatMap((t) => t.rules ?? []))];
  if (cites.length) b.cites = cites;
  if (rules.length) b.rules = rules;
  return b;
}

/** A template line whose slots are filled; keeps its cites. */
export const filled = (
  t: Template,
  slots: Record<string, string>,
): Template => ({
  ...t,
  text: fill(t, slots),
});

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

export function buildDraft(input: DraftInput): Draft {
  const { applicant: a, authority } = input;
  const warnings: string[] = [];
  const state = "state" in authority;
  const bpl = a.bpl;

  const to: (Template | string)[] = [T.to];
  if (state) {
    to.push(T.toState);
    warnings.push(WARN.state);
  } else {
    to.push(T.toCentral, authority.name, authority.ministry);
  }

  const from: (Template | string)[] = [T.from, a.name, a.address];
  if (a.phone) from.push(filled(T.phone, { phone: a.phone }));
  if (a.email) from.push(filled(T.email, { email: a.email }));

  const blocks: Block[] = [
    block("heading", [T.title]),
    block("address", to),
    block("address", from),
    block("para", [filled(T.subject, { subject: input.subject })]),
    block("para", [T.opening]),
  ];

  if (input.questions.length) blocks.push(block("list", input.questions));
  else warnings.push(WARN.noQuestions);
  input.questions.forEach((q, i) => {
    for (const g of GRIEVANCE)
      if (g.pattern.test(q)) warnings.push(`Question ${i + 1} ${g.warning}`);
  });

  if (input.period)
    blocks.push(block("para", [filled(T.period, input.period)]));

  blocks.push(
    block("para", [
      {
        copy: T.formatCopy,
        inspection: T.formatInspection,
        electronic: T.formatElectronic,
      }[input.format],
    ]),
  );

  if (bpl) {
    const lines: Template[] = [state ? T.bplState : T.bpl];
    if (a.bplCertificateRef)
      lines.push(filled(T.bplRef, { ref: a.bplCertificateRef }));
    else warnings.push(WARN.bplNoRef);
    blocks.push(block("para", lines));
  } else if (input.feeMode === "bpl") {
    warnings.push(WARN.bplMismatch);
  } else {
    blocks.push(
      block("para", [
        state
          ? T.feeState
          : { ipo: T.feeIpo, dd: T.feeDd, online: T.feeOnline }[input.feeMode],
      ]),
    );
    if (input.format === "copy" && !state)
      blocks.push(block("para", [T.copyFee]));
  }

  blocks.push(block("para", [T.noReason]), block("para", [T.replyTime]));

  // Rule 3's 500 words: the body of the application, not the addresses.
  const body = blocks.filter((b) => b.kind !== "address");
  if (words(body.map((b) => b.text).join(" ")) > 500) warnings.push(WARN.words);

  blocks.push(
    block("signature", [
      T.closing,
      a.name,
      filled(T.date, { date: input.date }),
    ]),
  );

  return { blocks: withCitations(blocks), warnings };
}

/** Appends the citation block (every section and Rule used) and the notice. */
export function withCitations(blocks: Block[]): Block[] {
  const ids = [...new Set(blocks.flatMap((b) => b.cites ?? []))];
  const rules = [...new Set(blocks.flatMap((b) => b.rules ?? []))];
  blocks.push({
    kind: "citation",
    text: [
      T.provisions.text,
      ...ids.map((id) => getUnit(id)!.citation),
      ...rules,
    ].join("\n"),
    cites: ids,
    ...(rules.length ? { rules } : {}),
  });
  blocks.push(block("notice", [T.notice]));

  return blocks;
}

/** Plain text of a draft: the preview and tests. */
export function toPlainText(draft: Draft): string {
  return draft.blocks
    .map((b) =>
      b.items
        ? b.items
            .map((q, i) => `${i + 1}. ${q.replace(/\n/g, "\n   ")}`)
            .join("\n")
        : b.text,
    )
    .join("\n\n");
}
