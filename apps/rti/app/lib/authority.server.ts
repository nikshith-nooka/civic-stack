// Server side of "problem → office": the hand-written table, then offices the
// problem names outright. Server only: the authority list is 400 KB.
import data from "../../../../data/public-authorities.json" with { type: "json" };
import { fromTable, STATE_MESSAGE, words } from "./authority";

export type Found =
  | { kind: "state"; message: string }
  | { kind: "central"; name: string; ministry: string };

export const authorities = data.authorities;
const ministryOf = new Map(authorities.map((a) => [a.name, a.ministry]));

/** The ministry an authority name sits under ("" if unknown). */
export const ministry = (name: string) => ministryOf.get(name) ?? "";

export function suggest(problem: string, k = 3): Found[] {
  const names = fromTable(problem);
  if (names[0] === "STATE") return [{ kind: "state", message: STATE_MESSAGE }];
  if (!names.length) {
    // Exact-name match only. With the D1 binding, search.server.ts uses
    // findAuthority() + hybrid search instead (#53).
    const said = new Set(words(problem));
    names.push(
      ...authorities
        .map((a) => ({ name: a.name, w: words(a.name) }))
        .filter(({ w }) => w.length > 0 && w.every((x) => said.has(x)))
        .sort((a, b) => b.w.length - a.w.length)
        .map((a) => a.name),
    );
  }
  return [...new Set(names)].slice(0, k).map((name) => ({
    kind: "central",
    name,
    ministry: ministry(name),
  }));
}
