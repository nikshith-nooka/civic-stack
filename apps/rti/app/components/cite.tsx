import { Link } from "react-router";
import { useT } from "../i18n/lang";

/** "section 7(1)" linked to the Act's own text of that unit. */
export function Cite({ id }: { id: string }) {
  const t = useT();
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
