// The interface language: English, Hindi or Telugu. Chosen with ?lang= (the
// links in the header), remembered in a "lang" cookie, read by the root loader
// on the server so the first HTML is already in that language with the right
// <html lang>. Components get the strings with useT().
import { useMemo } from "react";
import { useRouteLoaderData } from "react-router";
import { en, type Key } from "./en";
import { hi } from "./hi";
import { te } from "./te";

export type { Key };
export const LANGS = ["en", "hi", "te"] as const;
export type Lang = (typeof LANGS)[number];
/** Each language's name in its own script, for the switch. */
export const LANG_NAME: Record<Lang, string> = {
  en: "English",
  hi: "हिन्दी",
  te: "తెలుగు",
};
const DICT: Record<Lang, Record<Key, string>> = { en, hi, te };
const LOCALE: Record<Lang, string> = { en: "en-IN", hi: "hi-IN", te: "te-IN" };

export type Vars = Record<string, string | number>;
export type T = (key: Key, vars?: Vars) => string;

export const isLang = (x: unknown): x is Lang => LANGS.includes(x as Lang);

/** The string for `key` in `lang`, with `{name}` slots filled from `vars`. */
export function translate(lang: Lang, key: Key, vars: Vars = {}): string {
  return DICT[lang][key].replace(/\{(\w+)\}/g, (m, k: string) =>
    k in vars ? String(vars[k]) : m,
  );
}

const COOKIE = "lang";
const YEAR = 365 * 86_400;

/** ?lang= wins, then the cookie, then English. */
export function langFrom(request: Request): Lang {
  const q = new URL(request.url).searchParams.get("lang");
  if (isLang(q)) return q;
  const c = /(?:^|;\s*)lang=([a-z]+)/.exec(
    request.headers.get("Cookie") ?? "",
  )?.[1];
  return isLang(c) ? c : "en";
}

/** The Set-Cookie that remembers ?lang=, if the address has a valid one. */
export function langCookie(url: URL): string | undefined {
  const q = url.searchParams.get("lang");
  if (!isLang(q)) return undefined;
  const secure = url.protocol === "https:" ? "; Secure" : "";
  return `${COOKIE}=${q}; Path=/; Max-Age=${YEAR}; SameSite=Lax; HttpOnly${secure}`;
}

export function useLang(): Lang {
  const d = useRouteLoaderData("root") as { lang?: unknown } | undefined;
  return isLang(d?.lang) ? d.lang : "en";
}

/** t() in the page's language; the same function for as long as it lasts. */
export function useT(): T {
  const lang = useLang();
  return useMemo(() => (key, vars) => translate(lang, key, vars), [lang]);
}

/** t() for a route's meta(), from the root loader's language. */
export function metaT(
  matches: readonly ({ loaderData?: unknown } | undefined)[],
): T {
  const d = matches[0]?.loaderData as { lang?: unknown } | undefined;
  const lang = isLang(d?.lang) ? d.lang : "en";
  return (key, vars) => translate(lang, key, vars);
}

/** "2026-12-24" → "24 December 2026", in the language's own month names. */
export const longDate = (ymd: string, lang: Lang = "en") =>
  calendarPart(ymd, lang, { day: "numeric", month: "long", year: "numeric" });

export const calendarPart = (
  ymd: string,
  lang: Lang,
  o: Intl.DateTimeFormatOptions,
) =>
  new Date(`${ymd}T00:00:00Z`).toLocaleDateString(LOCALE[lang], {
    ...o,
    timeZone: "UTC",
  });

// lib/ returns its warnings and status texts in English; the "lib.*" keys
// hold the same English words, so they map back to a key here.
const LIB = new Map(
  (Object.keys(en) as Key[])
    .filter((k) => k.startsWith("lib.") && k !== "lib.question")
    .map((k) => [en[k] as string, k]),
);

/** A warning or status text from lib/, in the interface language. */
export function libText(t: T, text: string): string {
  const k = LIB.get(text);
  if (k) return t(k);
  const q = /^Question (\d+) (.+)$/s.exec(text);
  if (q && LIB.has(q[2]!))
    return t("lib.question", { n: q[1]!, text: t(LIB.get(q[2]!)!) });
  return text;
}
