import { Link } from "react-router";
import { act } from "../lib/act";
import { metaT, useT } from "../i18n/lang";
import type { Route } from "./+types/act";

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  const t = metaT(matches);
  return [
    { title: `${t("act.title")} | ${t("site.name")}` },
    { name: "description", content: t("act.description") },
  ];
}

/** Sections in order, each with its units' ids (server only: the Act is 130 KB). */
export function loader() {
  const groups: { key: string; heading: string; ids: string[] }[] = [];
  for (const u of act.units) {
    const key = u.section ?? u.id;
    const last = groups.at(-1);
    if (last?.key === key) last.ids.push(u.id);
    else groups.push({ key, heading: u.heading, ids: [u.id] });
  }
  return { groups, source: act.meta.source_url };
}

const label = (id: string) => id.replace(/^s\d+/, "") || id.replace(/^s/, "");

export default function Act({ loaderData }: Route.ComponentProps) {
  const t = useT();
  const { groups, source } = loaderData;
  return (
    <main id="main" className="page">
      <h1 className="page__title">{t("act.heading")}</h1>
      <p className="page__lede">
        {t("act.lede")} <a href={source}>{t("act.source")}</a>
      </p>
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
