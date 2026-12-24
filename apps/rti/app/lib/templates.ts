/**
 * Template wording written by the developer; review before release.
 *
 * Every fixed sentence that can appear in an RTI draft is in this file and
 * nowhere else. `cites` are unit ids from data/rti-act.json; `rules` are
 * RTI Rules, 2012 references from docs/sources.md (row 2). A `{slot}` is
 * filled with the applicant's own input, unchanged.
 */

export const RULES = {
  r3: "Right to Information Rules, 2012, r. 3", // fee of rupees ten; ≤ 500 words
  r4: "Right to Information Rules, 2012, r. 4", // rupees two a page
  r5: "Right to Information Rules, 2012, r. 5", // below poverty line exemption
} as const;

export type Rule = (typeof RULES)[keyof typeof RULES];

export interface Template {
  text: string;
  cites?: string[];
  rules?: Rule[];
}

export const T = {
  title: {
    text: "Application for information under section 6(1) of the Right to Information Act, 2005",
    cites: ["s6(1)"],
  },
  to: { text: "To" },
  toCentral: {
    text: "The Central Public Information Officer",
    cites: ["s6(1)(a)"],
  },
  toState: {
    text: "The State Public Information Officer",
    cites: ["s6(1)(a)"],
  },
  from: { text: "From" },
  phone: { text: "Phone: {phone}" },
  email: { text: "Email: {email}" },
  subject: { text: "Subject: {subject}" },
  opening: {
    text: "I am a citizen of India and request the following information under section 6(1) of the Right to Information Act, 2005.",
    cites: ["s3", "s6(1)"],
  },
  period: { text: "The information sought is for the period {from} to {to}." },
  formatCopy: {
    text: "I request copies of the documents and records.",
    cites: ["s2(j)", "s7(9)"],
  },
  formatInspection: {
    text: "I request inspection of the documents and records.",
    cites: ["s2(j)", "s7(9)"],
  },
  formatElectronic: {
    text: "I request the information in electronic form.",
    cites: ["s2(j)", "s7(9)"],
  },
  feeIpo: {
    text: "I enclose the application fee of ten rupees by Indian Postal Order.",
    cites: ["s6(1)"],
    rules: [RULES.r3],
  },
  feeDd: {
    text: "I enclose the application fee of ten rupees by demand draft.",
    cites: ["s6(1)"],
    rules: [RULES.r3],
  },
  feeOnline: {
    text: "I have paid the application fee of ten rupees online.",
    cites: ["s6(1)"],
    rules: [RULES.r3],
  },
  // State Rules set their own fee, so no amount and no central Rule.
  feeState: {
    text: "I enclose the application fee as prescribed.",
    cites: ["s6(1)"],
  },
  bpl: {
    text: "I am below the poverty line and enclose a copy of my certificate, so no fee is payable.",
    cites: ["s7(5)"],
    rules: [RULES.r5],
  },
  bplState: {
    text: "I am below the poverty line and enclose a copy of my certificate, so no fee is payable.",
    cites: ["s7(5)"],
  },
  bplRef: { text: "Certificate reference: {ref}" },
  copyFee: {
    text: "I will pay for copies at two rupees a page once told the amount.",
    cites: ["s7(3)"],
    rules: [RULES.r4],
  },
  noReason: {
    text: "I am not required to give a reason for this request.",
    cites: ["s6(2)"],
  },
  replyTime: {
    text: "Please reply within thirty days of receiving this application.",
    cites: ["s7(1)"],
  },
  closing: { text: "Yours faithfully," },
  date: { text: "Date: {date}" },
  provisions: { text: "Provisions referred to" },
  notice: {
    text: "Not legal advice. This draft uses fixed wording and the section numbers of the Right to Information Act, 2005; check it before you send it.",
  },
} satisfies Record<string, Template>;

/** Plain suggestions for questions that read as grievances. */
export const GRIEVANCE: { pattern: RegExp; warning: string }[] = [
  {
    pattern: /\bwhy\b/i,
    warning:
      'asks "why". The Act gives access to records, not explanations. Ask for the file notings, letters or orders that record the decision.',
  },
  {
    pattern: /\bwhen will\b/i,
    warning:
      'asks "when will". Ask for the current status and the file notings on it.',
  },
  {
    pattern: /\baction taken against\b/i,
    warning:
      "asks for action against someone. Ask for copies of any action taken report or order instead.",
  },
];

export const WARN = {
  words:
    "The application has more than 500 words. Rule 3 says it should ordinarily not contain more than five hundred words; shorten the questions.",
  noQuestions: "Add at least one question.",
  bplNoRef:
    "Add the reference of your below poverty line certificate and attach a copy, or the fee will be charged.",
  bplMismatch:
    "Fee mode is below poverty line, but the applicant is not marked as below poverty line.",
  state:
    "This goes to the State Public Information Officer. The central RTI Rules, 2012 do not apply; the State's own rules set the fee and how to pay it.",
} as const;
