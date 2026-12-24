// Reply and first-appeal deadlines for an RTI application. Pure: no network,
// no storage; runs on the device. Every rule below quotes data/rti-act.json.
//
// Dates are India calendar dates ("YYYY-MM-DD", Asia/Kolkata). India Standard
// Time is UTC+05:30 all year (no daylight saving), so a fixed offset is exact
// and the device's own time zone never matters.
//
// The Act does not say whether the day of filing counts. We count from the day
// after filing (day 1 = the next day), so a 30-day period from 1 January ends
// on 31 January. A period ends at the end of its last day, India time.

export type FiledVia = "pio" | "apio" | "online";

export interface CaseInput {
  /** When the application was filed (taken as received by the authority). */
  filedAt: Date;
  /** Given straight to the PIO, through an Assistant PIO, or online. */
  via: FiledVia;
  /** The information concerns the life or liberty of a person. */
  lifeOrLiberty: boolean;
  /** India date the reply was received, if one was. */
  replyOn?: string;
}

export type Status =
  "waiting" | "reply overdue" | "appeal window open" | "appeal window closed";

export interface Deadlines {
  filedOn: string;
  /** Last moment for the reply (exclusive): end of the last day, or 48 hours. */
  replyDueAt: Date;
  /** India date of replyDueAt's last day. */
  replyDueOn: string;
  /** Last India date to file the first appeal. */
  appealLastDay: string;
  /** The Act's unit ids each date rests on. */
  cites: string[];
}

/** Shown with every date. */
export const COUNTING_NOTE =
  "Counted from the day after filing, in calendar days, India time.";

export const STATUS_TEXT: Record<Status, string> = {
  waiting: "Waiting for a reply",
  "reply overdue":
    "Reply overdue. No decision in time is a refusal (section 7(2)); you can file a first appeal",
  "appeal window open": "You can file a first appeal",
  "appeal window closed":
    "Appeal window closed (late appeal possible with sufficient cause — s19(1) proviso)",
};

const DAY = 86_400_000;
const IST = 5.5 * 3_600_000;

/** India calendar date of an instant. */
export function istDate(t: Date): string {
  return new Date(t.getTime() + IST).toISOString().slice(0, 10);
}

/** A calendar date plus n days (UTC arithmetic: no time zone, no DST). */
export function addDays(date: string, n: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date))
    throw new RangeError(`bad date ${date}`);
  const t = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== date)
    throw new RangeError(`bad date ${date}`);
  return new Date(t + n * DAY).toISOString().slice(0, 10);
}

/** 00:00 India time on a date. */
export function istStart(date: string): Date {
  return new Date(Date.parse(`${addDays(date, 0)}T00:00:00Z`) - IST);
}

/** 09:00 India time on a date: when a "due today" reminder is sent. */
export function istMorning(date: string): Date {
  return new Date(istStart(date).getTime() + 9 * 3_600_000);
}

/** End (exclusive) of an India date. */
const istEnd = (date: string) => istStart(addDays(date, 1));

export function deadlines(c: CaseInput): Deadlines {
  if (Number.isNaN(c.filedAt.getTime())) throw new RangeError("bad filedAt");
  const filedOn = istDate(c.filedAt);
  if (c.replyOn && addDays(c.replyOn, 0) < filedOn)
    throw new RangeError("reply before filing");
  const cites: string[] = [];
  let replyDueAt: Date;

  if (c.lifeOrLiberty) {
    // s7(1) proviso: "Provided that where the information sought for concerns
    // the life or liberty of a person, the same shall be provided within
    // forty-eight hours of the receipt of the request."
    replyDueAt = new Date(c.filedAt.getTime() + 48 * 3_600_000);
    cites.push("s7(1)");
  } else {
    // s7(1): "... and in any case within thirty days of the receipt of the
    // request, either provide the information ... or reject the request ..."
    replyDueAt = istEnd(addDays(filedOn, 30));
    cites.push("s7(1)");
  }

  if (c.via === "apio") {
    // s5(2) proviso: "Provided that where an application for information or
    // appeal is given to a Central Assistant Public Information Officer or a
    // State Assistant Public Information Officer, as the case may be, a period
    // of five days shall be added in computing the period for response
    // specified under sub-section (1) of section 7."
    // The 48 hours are in the proviso to s7(1), so they get the 5 days too.
    replyDueAt = new Date(replyDueAt.getTime() + 5 * DAY);
    cites.push("s5(2)");
  }

  // The last day is the day the period ends in; an exclusive end at midnight
  // means the day before.
  const replyDueOn = istDate(new Date(replyDueAt.getTime() - 1));

  return {
    filedOn,
    replyDueAt,
    replyDueOn,
    appealLastDay: appealLastDay(replyDueOn, c.replyOn),
    cites: [...cites, "s19(1)"],
  };
}

/**
 * s19(1): "Any person who, does not receive a decision within the time
 * specified in sub-section (1) ... of section 7, or is aggrieved by a decision
 * ... may within thirty days from the expiry of such period or from the
 * receipt of such a decision prefer an appeal ..."
 */
function appealLastDay(replyDueOn: string, replyOn?: string): string {
  return addDays(replyOn ?? replyDueOn, 30);
}

export function status(c: CaseInput, now: Date = new Date()): Status {
  const d = deadlines(c);
  // s19(1) proviso: "Provided that such officer may admit the appeal after the
  // expiry of the period of thirty days if he or she is satisfied that the
  // appellant was prevented by sufficient cause from filing the appeal in time."
  if (now >= istEnd(d.appealLastDay)) return "appeal window closed";
  if (c.replyOn) return "appeal window open";
  // s7(2): "... fails to give decision on the request for information within
  // the period specified under sub-section (1), ... shall be deemed to have
  // refused the request."
  return now >= d.replyDueAt ? "reply overdue" : "waiting";
}
