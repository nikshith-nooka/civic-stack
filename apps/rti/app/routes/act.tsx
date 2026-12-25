import { Form, Link } from "react-router";
import { Button } from "@civic/ui";
import { act } from "../lib/act";
import { type SearchBindings, searchAct } from "../lib/search.server";
import { metaT, useT } from "../i18n/lang";
import type { Route } from "./+types/act";

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  const t = metaT(matches);
  return [
    { title: `${t("act.title")} | ${t("site.name")}` },
    { name: "description", content: t("act.description") },
  ];
}

/**
 * Sections in order, each with its units' ids (server only: the Act is 130 KB),
 * and, for ?q=, the units that may answer it (hybrid search once the DB
 * binding exists, #53; built-in word matching until then).
 */
export async function loader({ request, context }: Route.LoaderArgs) {
  const q = (new URL(request.url).searchParams.get("q") ?? "")
    .trim()
    .slice(0, 200);
  const found = q
    ? await searchAct(q, context.cloudflare.env as unknown as SearchBindings)
    : null;
  const groups: { key: string; heading: string; ids: string[] }[] = [];
  for (const u of act.units) {
    const key = u.section ?? u.id;
    const last = groups.at(-1);
    if (last?.key === key) last.ids.push(u.id);
    else groups.push({ key, heading: u.heading, ids: [u.id] });
  }
  return {
    groups,
    source: act.meta.source_url,
    q,
    hits: found?.hits ?? null,
    keywordOnly: found?.mode.mode === "keyword-only" ? found.mode.reason : null,
  };
}

const label = (id: string) => id.replace(/^s\d+/, "") || id.replace(/^s/, "");

export default function Act({ loaderData }: Route.ComponentProps) {
  const t = useT();
  const { groups, source, q, hits, keywordOnly } = loaderData;
  return (
    <main id="main" className="page">
      <h1 className="page__title">{t("act.heading")}</h1>
      <p className="page__lede">
        {t("act.lede")} <a href={source}>{t("act.source")}</a>
      </p>
      <Form method="get" role="search" className="ask">
        <label htmlFor="q" className="ask__label">
          {t("act.search")}
        </label>
        <p id="q-hint" className="ask__hint">
          {t("act.searchHint")}
        </p>
        <div className="ask__row">
          <input
            id="q"
            name="q"
            type="search"
            maxLength={200}
            defaultValue={q}
            aria-describedby="q-hint"
          />
          <Button type="submit" variant="primary">
            {t("act.searchButton")}
          </Button>
        </div>
      </Form>
      {hits && (
        <section aria-labelledby="act-hits" className="act-hits">
          <h2 id="act-hits" className="sections__heading">
            {hits.length ? t("act.results", { q }) : t("act.noResults")}
          </h2>
          <ol>
            {hits.map((h) => (
              <li key={h.id}>
                <Link to={`/act/${encodeURIComponent(h.id)}`}>
                  {h.citation}
                </Link>
                <span className="act-hits__heading"> · {h.heading}</span>
                <p>{h.snippet}</p>
              </li>
            ))}
          </ol>
          {keywordOnly && (
            <p className="slip__source">
              {t("search.keywordOnly", { reason: keywordOnly })}
            </p>
          )}
        </section>
      )}
      <ol className="sections">
        {groups.map((g) => {
          const schedule = g.key.startsWith("sch");
          return (
            <li key={g.key} className="sections__item">
              <h2 className="sections__heading">
                {!schedule && <span className="sections__n">{g.key}</span>}
                <Link to={`/act/${encodeURIComponent(g.ids[0]!)}`}>
                  {schedule
                    ? g.heading[0] + g.heading.slice(1).toLowerCase()
                    : g.heading}
                </Link>
              </h2>
              {g.ids.length > 1 && (
                <ul
                  className="sections__units"
                  aria-label={t("act.section", { n: g.key })}
                >
                  {g.ids.map((id) => (
                    <li key={id}>
                      <Link
                        to={`/act/${encodeURIComponent(id)}`}
                        aria-label={id.replace(/^s/, "")}
                      >
                        {label(id)}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </main>
  );
}
