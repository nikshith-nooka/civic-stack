// Builds a first appeal under section 19(1) from fixed template sentences
// (templates.ts, `A`) and the appellant's own words. Pure: runs on the device.
import { getUnit } from "./act";
import { block, type Block, type Draft, filled, withCitations } from "./draft";
import { A, APPEAL_WARN, type Ground, T, type Template } from "./templates";

export interface AppealInput {
  appellant: { name: string; address: string; phone?: string; email?: string };
  /** The public authority, as the appellant writes it. */
  authority: string;
  application: { date: string; subject: string; reference?: string };
  reply?: { date: string; reference?: string };
  grounds: Ground[];
  /** Unit id the reply cited when refusing, e.g. "s8(1)(j)". */
  refusedUnder?: string;
  details?: string;
  /** Filed after the thirty days: the appellant's reason (s19(1) proviso). */
  lateReason?: string;
  date: string;
}

export function buildAppeal(input: AppealInput): Draft {
  const { appellant: a, application: app, reply } = input;
  const warnings: string[] = [];
  const grounds = new Set(input.grounds);

  const from: (Template | string)[] = [T.from, a.name, a.address];
  if (a.phone) from.push(filled(T.phone, { phone: a.phone }));
  if (a.email) from.push(filled(T.email, { email: a.email }));

  const facts: Template[] = [
    filled(A.application, { date: app.date }),
    filled(A.applicationSubject, { subject: app.subject }),
  ];
  if (app.reference)
    facts.push(filled(A.applicationRef, { ref: app.reference }));
  if (reply) {
    facts.push(filled(A.reply, { date: reply.date }));
    if (reply.reference)
      facts.push(filled(A.replyRef, { ref: reply.reference }));
  }

  const lines: Template[] = [];
  if (grounds.has("no-reply")) {
    lines.push(A.noReply);
    if (reply) warnings.push(APPEAL_WARN.noReplyWithReply);
  }
  if (grounds.has("incomplete")) lines.push(A.incomplete);
  if (grounds.has("refused")) {
    const unit = input.refusedUnder && getUnit(input.refusedUnder);
    if (!unit) throw new Error(`unknown section ${input.refusedUnder}`);
    lines.push({
      ...filled(A.refused, { section: unit.citation }),
      cites: [unit.id, ...A.refused.cites],
    });
  }
  if (grounds.has("fee")) lines.push(A.fee);
  if (!lines.length) warnings.push(APPEAL_WARN.noGrounds);

  const blocks: Block[] = [
    block("heading", [A.title]),
    block("address", [T.to, A.toFaa, input.authority]),
    block("address", from),
    block("para", [filled(A.subject, { date: app.date })]),
    block("para", facts),
    block("para", [A.opening]),
  ];
  if (lines.length) blocks.push(block("list", lines));
  if (input.details) blocks.push(block("para", [A.details, input.details]));
  blocks.push(
    block("para", [
      A.prayer,
      ...(grounds.has("no-reply") ? [A.freeOfCharge] : []),
    ]),
  );
  if (input.lateReason)
    blocks.push(block("para", [filled(A.late, { reason: input.lateReason })]));
  blocks.push(
    block("para", [A.encloseApplication, ...(reply ? [A.encloseReply] : [])]),
    block("signature", [
      T.closing,
      a.name,
      filled(T.date, { date: input.date }),
    ]),
  );

  return { blocks: withCitations(blocks), warnings };
}
