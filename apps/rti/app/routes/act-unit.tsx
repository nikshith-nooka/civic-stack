import { data, Link } from "react-router";
import { act, getUnit } from "../lib/act";
import { metaT, useT } from "../i18n/lang";
import type { Route } from "./+types/act-unit";

export function loader({ params }: Route.LoaderArgs) {
  const unit = getUnit(params.unit);
  if (!unit) throw data(null, { status: 404 });
  const i = act.units.indexOf(unit);
  return {
    unit,
    prev: act.units[i - 1]?.id,
    next: act.units[i + 1]?.id,
    source: act.meta.source_url,
  };
}

export function meta({
  loaderData,
  matches,
}: Route.MetaArgs): Route.MetaDescriptors {
  const t = metaT(matches);
  if (!loaderData) return [{ title: t("notFound.title") }];
  const { unit } = loaderData;
  return [
    { title: `${unit.citation} | ${t("site.name")}` },
    { name: "description", content: unit.text.slice(0, 155) },
  ];
}

const href = (id: string) => `/act/${encodeURIComponent(id)}`;

export default function ActUnit({ loaderData }: Route.ComponentProps) {
  const t = useT();
  const { unit, prev, next, source } = loaderData;
  return (
    <main id="main" className="page page--narrow">
      <p>
        <Link to="/act">{t("act.back")}</Link>
      </p>
      <h1 className="page__title">
        {unit.section
          ? `${unit.id.replace(/^s/, "")} ${unit.heading}`
          : unit.heading}
      </h1>
      <blockquote className="act-text">
        {unit.text.split("\n").map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </blockquote>
      {unit.notes && (
        <section aria-labelledby="notes" className="act-notes">
          <h2 id="notes">{t("act.notes")}</h2>
          <ul>
            {unit.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </section>
      )}
      <dl className="act-cite">
        <dt>{t("act.cite")}</dt>
        <dd>{unit.citation}</dd>
      </dl>
      <p className="act-source">
        {t("act.sourceLabel")} <a href={source}>{t("act.source")}</a>,{" "}
        {t("act.asOn")}
      </p>
      <nav className="act-pager" aria-label={t("act.back")}>
        {prev && (
          <Link to={href(prev)} rel="prev">
            {t("act.prev", { id: prev.replace(/^s/, "") })}
          </Link>
        )}
        {next && (
          <Link to={href(next)} rel="next">
            {t("act.next", { id: next.replace(/^s/, "") })}
          </Link>
        )}
      </nav>
    </main>
  );
}
