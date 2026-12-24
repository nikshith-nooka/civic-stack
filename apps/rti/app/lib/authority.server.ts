// Server side of "problem → office": the hand-written table, then offices the
// problem names outright. Server only: the authority list is 400 KB.
import data from "../../../../data/public-authorities.json";
import { fromTable, STATE_MESSAGE, words } from "./authority";

export type Found =
  | { kind: "state"; message: string }
  | { kind: "central"; name: string; ministry: string };

const all = data.authorities;
const ministryOf = new Map(all.map((a) => [a.name, a.ministry]));

export function suggest(problem: string, k = 3): Found[] {
  const names = fromTable(problem);
  if (names[0] === "STATE") return [{ kind: "state", message: STATE_MESSAGE }];
  if (!names.length) {
    // ponytail: exact-name match only; findAuthority() adds BM25 over D1 FTS5
    // once the Worker has a D1 binding (none yet: no Cloudflare resources).
    const said = new Set(words(problem));
    names.push(
      ...all
        .map((a) => ({ name: a.name, w: words(a.name) }))
        .filter(({ w }) => w.length > 0 && w.every((x) => said.has(x)))
        .sort((a, b) => b.w.length - a.w.length)
        .map((a) => a.name),
    );
  }
  return [...new Set(names)].slice(0, k).map((name) => ({
    kind: "central",
    name,
    ministry: ministryOf.get(name) ?? "",
  }));
}
