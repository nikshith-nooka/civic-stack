import { Link } from "react-router";
import { t } from "../i18n/en";

/** "section 7(1)" linked to the Act's own text of that unit. */
export function Cite({ id }: { id: string }) {
  const n = id.replace(/^s/, "");
  return (
    <Link
      to={`/act/${encodeURIComponent(id)}`}
      className="cite"
      aria-label={t("cite.read", { n: t("cite.section", { n }) })}
    >
      {t("cite.section", { n })}
    </Link>
  );
}
