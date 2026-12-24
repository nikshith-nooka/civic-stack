import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { STATE_MESSAGE } from "../lib/authority";
import { COUNTING_NOTE, STATUS_TEXT } from "../lib/deadlines";
import { APPEAL_WARN, GRIEVANCE, WARN } from "../lib/templates";
import { en, type Key } from "./en";
import { hi } from "./hi";
import {
  langCookie,
  langFrom,
  libText,
  longDate,
  translate,
  type Lang,
} from "./lang";
import { te } from "./te";

const keys = Object.keys(en).sort();
const slots = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

test.each([
  ["hi", hi],
  ["te", te],
] as const)("%s has every key of en.ts, no more, same {slots}", (_, d) => {
  expect(Object.keys(d).sort()).toEqual(keys);
  for (const k of keys as Key[]) {
    expect(d[k].trim(), k).not.toBe("");
    expect(slots(d[k]), k).toEqual(slots(en[k]));
  }
});

test.each(["hi.ts", "te.ts"])("%s is marked AI-drafted", (f) => {
  expect(readFileSync(new URL(f, import.meta.url), "utf8")).toMatch(
    /^\/\/ AI-drafted translation — needs review by a native speaker before release\./,
  );
});

test("docs/translations-review.md lists every string in all three languages", () => {
  const doc = readFileSync(
    new URL("../../../../docs/translations-review.md", import.meta.url),
    "utf8",
  );
  expect(doc).toMatch(/AI-drafted translation — needs review/);
  const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
  for (const k of keys as Key[])
    expect(doc, k).toContain(
      `| \`${k}\` | ${cell(en[k])} | ${cell(hi[k])} | ${cell(te[k])} |`,
    );
});

test("lib.* keys repeat lib/'s English word for word", () => {
  expect([en["lib.why"], en["lib.whenWill"], en["lib.actionAgainst"]]).toEqual(
    GRIEVANCE.map((g) => g.warning),
  );
  expect(en["lib.words"]).toBe(WARN.words);
  expect(en["lib.noQuestions"]).toBe(WARN.noQuestions);
  expect(en["lib.bplNoRef"]).toBe(WARN.bplNoRef);
  expect(en["lib.bplMismatch"]).toBe(WARN.bplMismatch);
  expect(en["lib.state"]).toBe(WARN.state);
  expect(en["lib.noGrounds"]).toBe(APPEAL_WARN.noGrounds);
  expect(en["lib.noReplyWithReply"]).toBe(APPEAL_WARN.noReplyWithReply);
  expect(en["lib.stateMatter"]).toBe(STATE_MESSAGE);
  expect(en["lib.counting"]).toBe(COUNTING_NOTE);
  expect(Object.values(STATUS_TEXT)).toEqual([
    en["lib.status.waiting"],
    en["lib.status.overdue"],
    en["lib.status.open"],
    en["lib.status.closed"],
  ]);
});

const tr = (lang: Lang) => (k: Key, v?: Record<string, string | number>) =>
  translate(lang, k, v);

test("libText: lib/'s English in the interface language", () => {
  expect(libText(tr("en"), WARN.state)).toBe(WARN.state);
  expect(libText(tr("hi"), WARN.state)).toBe(hi["lib.state"]);
  expect(libText(tr("te"), `Question 2 ${GRIEVANCE[0]!.warning}`)).toBe(
    `ప్రశ్న 2: ${te["lib.why"]}`,
  );
  expect(libText(tr("en"), `Question 2 ${GRIEVANCE[0]!.warning}`)).toBe(
    `Question 2 ${GRIEVANCE[0]!.warning}`,
  );
  expect(libText(tr("hi"), "Something new")).toBe("Something new");
});

test("translate fills {slots}", () => {
  expect(translate("hi", "draft.question", { n: 3 })).toBe("सवाल 3");
  expect(translate("te", "case.daysLeft", { n: 12 })).toBe("ఇంకా 12 రోజులు");
});

test("longDate in each language, digits stay digits", () => {
  expect(longDate("2026-12-24")).toBe("24 December 2026");
  expect(longDate("2026-12-24", "hi")).toBe("24 दिसंबर 2026");
  expect(longDate("2026-12-24", "te")).toBe("24 డిసెంబర్, 2026");
});

const req = (url: string, cookie?: string) =>
  new Request(url, { headers: cookie ? { Cookie: cookie } : {} });

test("langFrom: ?lang= wins, then the cookie, then English", () => {
  expect(langFrom(req("https://x/"))).toBe("en");
  expect(langFrom(req("https://x/?lang=te"))).toBe("te");
  expect(langFrom(req("https://x/", "a=1; lang=hi"))).toBe("hi");
  expect(langFrom(req("https://x/?lang=te", "lang=hi"))).toBe("te");
  expect(langFrom(req("https://x/?lang=fr", "lang=xx"))).toBe("en");
  expect(langFrom(req("https://x/", "notlang=hi"))).toBe("en");
});

test("langCookie: only for a valid ?lang=, Lax, Secure on https", () => {
  expect(langCookie(new URL("https://x/"))).toBeUndefined();
  expect(langCookie(new URL("https://x/?lang=de"))).toBeUndefined();
  expect(langCookie(new URL("https://x/draft?lang=te"))).toBe(
    "lang=te; Path=/; Max-Age=31536000; SameSite=Lax; HttpOnly; Secure",
  );
  expect(langCookie(new URL("http://localhost:5174/?lang=hi"))).toBe(
    "lang=hi; Path=/; Max-Age=31536000; SameSite=Lax; HttpOnly",
  );
});
