import { describe, expect, test } from "vitest";
import { act } from "./act";
import {
  addDays,
  COUNTING_NOTE,
  type CaseInput,
  deadlines,
  istDate,
  istMorning,
  status,
} from "./deadlines";

/** An instant given as India wall-clock time. */
const ist = (s: string) => new Date(`${s}+05:30`);
const at = (date: string, time = "11:00") => ist(`${date}T${time}:00`);
const direct = (date: string, more: Partial<CaseInput> = {}): CaseInput => ({
  filedAt: at(date),
  via: "pio",
  lifeOrLiberty: false,
  ...more,
});

test("every cited unit exists in data/rti-act.json", () => {
  const ids = new Set(act.units.map((u) => u.id));
  for (const c of [
    direct("2027-01-01"),
    direct("2027-01-01", { via: "apio", lifeOrLiberty: true }),
  ])
    for (const id of deadlines(c).cites) expect(ids).toContain(id);
});

test("the counting rule is stated for the UI", () => {
  expect(COUNTING_NOTE).toMatch(/^Counted from the day after filing/);
});

describe("30 days, counted from the day after filing", () => {
  test.each([
    ["2027-01-01", "2027-01-31"],
    ["2027-01-31", "2027-03-02"], // month end into a short February
    ["2027-02-28", "2027-03-30"],
    ["2028-01-30", "2028-02-29"], // 2028 is a leap year
    ["2028-02-29", "2028-03-30"],
    ["2027-01-30", "2027-03-01"], // 2027 is not
    ["2027-12-15", "2028-01-14"], // year end
    ["2027-12-31", "2028-01-30"],
    ["2027-03-14", "2027-04-13"], // US/EU DST changes do not matter
    ["2027-10-31", "2027-11-30"],
  ])("filed %s → reply due by end of %s", (filed, due) => {
    const d = deadlines(direct(filed));
    expect(d.replyDueOn).toBe(due);
    expect(d.replyDueAt).toEqual(ist(`${addDays(due, 1)}T00:00:00`));
    expect(d.appealLastDay).toBe(addDays(due, 30));
  });

  test("filed just before midnight IST is still that India day", () => {
    const d = deadlines({
      ...direct("x"),
      filedAt: ist("2027-01-31T23:59:00"),
    });
    expect(d.filedOn).toBe("2027-01-31");
    expect(d.replyDueOn).toBe("2027-03-02");
    // ...which is 18:29 UTC, i.e. still 31 Jan in UTC too; and 00:10 IST is 30 Jan UTC.
    expect(
      deadlines({ ...direct("x"), filedAt: ist("2027-02-01T00:10:00") })
        .filedOn,
    ).toBe("2027-02-01");
  });

  test("online is the same as direct", () => {
    expect(deadlines(direct("2027-01-01", { via: "online" })).replyDueOn).toBe(
      "2027-01-31",
    );
  });

  test("through an APIO: five days added (s5(2) proviso)", () => {
    const d = deadlines(direct("2027-01-31", { via: "apio" }));
    expect(d.replyDueOn).toBe("2027-03-07");
    expect(d.cites).toContain("s5(2)");
    expect(deadlines(direct("2028-01-25", { via: "apio" })).replyDueOn).toBe(
      "2028-02-29",
    );
  });
});

describe("life or liberty: 48 hours from receipt", () => {
  test("exactly 48 hours, across month end and leap day", () => {
    const filedAt = ist("2028-02-28T15:30:00");
    const d = deadlines({ ...direct("x"), filedAt, lifeOrLiberty: true });
    expect(d.replyDueAt).toEqual(ist("2028-03-01T15:30:00"));
    expect(d.replyDueOn).toBe("2028-03-01");
    expect(d.appealLastDay).toBe("2028-03-31");
  });

  test("through an APIO: 48 hours + 5 days", () => {
    const d = deadlines({
      ...direct("x"),
      filedAt: ist("2027-12-30T10:00:00"),
      lifeOrLiberty: true,
      via: "apio",
    });
    expect(d.replyDueAt).toEqual(ist("2028-01-06T10:00:00"));
  });
});

test("appeal window runs from the reply when one was received", () => {
  const d = deadlines(direct("2027-01-01", { replyOn: "2027-01-20" }));
  expect(d.appealLastDay).toBe("2027-02-19");
  expect(() =>
    deadlines(direct("2027-01-01", { replyOn: "2026-12-31" })),
  ).toThrow();
  expect(() =>
    deadlines(direct("2027-01-01", { replyOn: "2027-02-30" })),
  ).toThrow();
});

describe("status", () => {
  const c = direct("2027-01-01"); // due by end of 31 Jan; appeal by end of 2 Mar
  test.each([
    ["2027-01-31T23:59:59", "waiting"],
    ["2027-02-01T00:00:00", "reply overdue"],
    ["2027-03-02T23:59:59", "reply overdue"],
    ["2027-03-03T00:00:00", "appeal window closed"],
  ])("at %s IST → %s", (now, s) => {
    expect(status(c, ist(now))).toBe(s);
  });

  test("with a reply", () => {
    const r = { ...c, replyOn: "2027-01-10" };
    expect(status(r, ist("2027-01-10T12:00:00"))).toBe("appeal window open");
    expect(status(r, ist("2027-02-09T23:59:59"))).toBe("appeal window open");
    expect(status(r, ist("2027-02-10T00:00:00"))).toBe("appeal window closed");
  });
});

test("the device's time zone does not change any result", () => {
  const before = process.env.TZ;
  const run = () =>
    [
      deadlines(direct("2027-03-13", { via: "apio" })),
      deadlines(direct("2027-10-30")),
      istDate(ist("2027-03-14T02:30:00")),
      istMorning("2027-11-07").toISOString(),
    ].map((x) => JSON.stringify(x));
  try {
    process.env.TZ = "Asia/Kolkata";
    const india = run();
    for (const tz of [
      "America/New_York",
      "Europe/London",
      "Pacific/Kiritimati",
      "UTC",
    ]) {
      process.env.TZ = tz;
      expect(run()).toEqual(india);
    }
  } finally {
    process.env.TZ = before;
  }
});

test("istMorning is 09:00 India time", () => {
  expect(istMorning("2028-02-29").toISOString()).toBe(
    "2028-02-29T03:30:00.000Z",
  );
});
