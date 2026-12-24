// A saved case as the deadline rules see it. Pure.
import { type CaseInput, deadlines, istDate, istStart } from "./deadlines";
import type { Case } from "./store";

export const caseInput = (c: Case & { filedOn: string }): CaseInput => ({
  filedAt: istStart(c.filedOn),
  via: c.filedVia ?? "pio",
  // ponytail: no 48-hour (life or liberty) cases in the UI yet; they need a
  // filing time, not just a date.
  lifeOrLiberty: false,
  replyOn: c.replyOn,
});

/** Whole days from today (India time) to an India date; negative when past. */
export function daysUntil(date: string, now = new Date()): number {
  return Math.round(
    (Date.parse(`${date}T00:00:00Z`) -
      Date.parse(`${istDate(now)}T00:00:00Z`)) /
      86_400_000,
  );
}

export const caseDeadlines = (c: Case & { filedOn: string }) =>
  deadlines(caseInput(c));

/** What the case is about, for lists and headings. */
export const subjectOf = (c: Case) => c.input.subject.trim();
export const officeOf = (c: Case) =>
  "state" in c.authority ? "" : c.authority.name;
