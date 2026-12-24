import { metaT, useT } from "../i18n/lang";
import type { Route } from "./+types/about";

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  const t = metaT(matches);
  return [
    { title: `${t("about.title")} | ${t("site.name")}` },
    { name: "description", content: t("about.description") },
  ];
}

const REPO = "https://github.com/nikshith-nooka/civic-stack";

export default function About() {
  const t = useT();
  return (
    <main id="main" className="page page--narrow prose">
      <h1 className="page__title">{t("about.heading")}</h1>
      <p className="page__lede">{t("about.what")}</p>

      <h2>{t("about.notOfficialHeading")}</h2>
      <p>{t("about.notOfficial")}</p>

      <h2>{t("about.dataHeading")}</h2>
      <ul>
        <li>{t("about.dataAct")}</li>
        <li>{t("about.dataAuthorities")}</li>
        <li>{t("about.dataFonts")}</li>
      </ul>

      <h2>{t("about.privacyHeading")}</h2>
      <p>{t("about.privacyDevice")}</p>
      <p>{t("about.privacyProblem")}</p>
      <p>{t("about.privacyPush")}</p>
      <p>{t("about.privacyVoice")}</p>

      <h2>{t("about.contactHeading")}</h2>
      <p>
        {t("about.contact")} <a href={REPO}>{t("about.repo")}</a>.
      </p>
    </main>
  );
}
