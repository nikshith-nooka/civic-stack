// Drafts and filed cases saved on this device (IndexedDB).
import { Button, Toast } from "@civic/ui";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ConfirmDelete } from "../components/confirm-delete";
import { saveFile } from "../components/sheet";
import { caseDeadlines, officeOf, subjectOf } from "../lib/case";
import { type FiledVia, istDate } from "../lib/deadlines";
import { removeReminder } from "../lib/push-client";
import * as store from "../lib/store";
import { longDate, metaT, useLang, useT } from "../i18n/lang";
import type { Route } from "./+types/cases";

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  const t = metaT(matches);
  return [
    { title: `${t("cases.title")} | ${t("site.name")}` },
    { name: "description", content: t("cases.description") },
  ];
}

const VIA: FiledVia[] = ["pio", "apio", "online"];

function MarkFiled({ c, onDone }: { c: store.Case; onDone: () => void }) {
  const navigate = useNavigate();
  const t = useT();
  const [on, setOn] = useState(istDate(new Date()));
  const [via, setVia] = useState<FiledVia>("pio");
  return (
    <form
      className="file-form"
      onSubmit={async (e) => {
        e.preventDefault();
        await store.put({
          ...c,
          filedOn: on,
          filedVia: via,
          updatedAt: new Date().toISOString(),
        });
        navigate(`/cases/${c.id}`);
      }}
    >
      <div className="ui-field">
        <label htmlFor={`on-${c.id}`}>{t("cases.filedDate")}</label>
        <input
          id={`on-${c.id}`}
          type="date"
          required
          max={istDate(new Date())}
          value={on}
          onChange={(e) => setOn(e.target.value)}
        />
      </div>
      <label className="ui-field">
        <span>{t("cases.filedVia")}</span>
        <select
          value={via}
          onChange={(e) => setVia(e.target.value as FiledVia)}
        >
          {VIA.map((v) => (
            <option key={v} value={v}>
              {t(`cases.via.${v}`)}
            </option>
          ))}
        </select>
      </label>
      <div className="file-form__actions">
        <Button type="submit" variant="primary">
          {t("cases.saveFiled")}
        </Button>
        <Button onClick={onDone}>{t("cases.cancel")}</Button>
      </div>
    </form>
  );
}

function Row({
  c,
  onDelete,
}: {
  c: store.Case;
  onDelete: (c: store.Case) => void;
}) {
  const t = useT();
  const lang = useLang();
  const [filing, setFiling] = useState(false);
  const subject = subjectOf(c) || t("cases.untitled");
  const office = officeOf(c);
  const due = c.filedOn ? caseDeadlines({ ...c, filedOn: c.filedOn }) : null;
  return (
    <li className="register__row">
      <div className="register__main">
        <h2 className="register__subject">
          {c.filedOn ? (
            <Link to={`/cases/${c.id}`}>{subject}</Link>
          ) : (
            <Link to={`/draft?id=${c.id}`}>{subject}</Link>
          )}
        </h2>
        {office && <p className="register__office">{office}</p>}
      </div>
      <p className="register__state">
        {due && c.filedOn ? (
          <>
            {t("cases.filedOn", { date: longDate(c.filedOn, lang) })}
            <br />
            {t("cases.replyDue", { date: longDate(due.replyDueOn, lang) })}
          </>
        ) : (
          <span className="tag">{t("cases.draft")}</span>
        )}
      </p>
      <div className="register__actions">
        {!c.filedOn && !filing && (
          <Button onClick={() => setFiling(true)}>
            {t("cases.markFiled")}
          </Button>
        )}
        <button
          type="button"
          className="text-button"
          onClick={() => onDelete(c)}
        >
          {t("cases.delete")}
          <span className="ui-visually-hidden"> {subject}</span>
        </button>
      </div>
      {filing && <MarkFiled c={c} onDone={() => setFiling(false)} />}
    </li>
  );
}

export default function Cases() {
  const t = useT();
  const [cases, setCases] = useState<store.Case[] | null>(null);
  const [doomed, setDoomed] = useState<store.Case | null>(null);
  const [status, setStatus] = useState("");
  const reload = () => store.list().then(setCases, () => setCases([]));
  useEffect(() => {
    reload();
  }, []);

  async function importData(file: File) {
    try {
      const n = await store.importAll(await file.text());
      await reload();
      setStatus(n === 1 ? t("cases.restoredOne") : t("cases.restored", { n }));
    } catch (e) {
      setStatus(e instanceof Error ? e.message : t("cases.badFile"));
    }
  }

  return (
    <main id="main" className="page">
      <h1 className="page__title">{t("cases.heading")}</h1>
      <p className="page__lede">{t("cases.lede")}</p>
      <noscript>
        <p className="note">{t("noscript.device")}</p>
      </noscript>

      {cases === null ? (
        <p className="register__empty">{t("cases.loading")}</p>
      ) : cases.length === 0 ? (
        <div className="register__empty">
          <p>{t("cases.empty")}</p>
          <Link to="/" className="ui-button ui-button--primary">
            {t("cases.start")}
          </Link>
        </div>
      ) : (
        <ul className="register">
          {cases.map((c) => (
            <Row key={c.id} c={c} onDelete={setDoomed} />
          ))}
        </ul>
      )}

      <section aria-labelledby="move" className="backup">
        <h2 id="move">{t("cases.backupHeading")}</h2>
        <p>{t("cases.backupLede")}</p>
        <div className="backup__row">
          <Button
            disabled={!cases?.length}
            onClick={async () => {
              saveFile(
                "rti-saathi-backup.json",
                new Blob([await store.exportAll()], {
                  type: "application/json",
                }),
              );
              setStatus(t("cases.exported"));
            }}
          >
            {t("cases.export")}
          </Button>
          <div className="ui-field">
            <label htmlFor="restore">{t("cases.import")}</label>
            <input
              id="restore"
              type="file"
              accept="application/json,.json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importData(f);
                e.target.value = "";
              }}
            />
          </div>
        </div>
      </section>

      <ConfirmDelete
        subject={doomed ? subjectOf(doomed) || t("cases.untitled") : ""}
        open={!!doomed}
        onClose={() => setDoomed(null)}
        onDelete={async () => {
          if (doomed) {
            await store.remove(doomed.id);
            for (const r of doomed.reminders ?? [])
              removeReminder(r).catch(() => {}); // it would only fire once
          }
          setDoomed(null);
          setStatus(t("cases.deleted"));
          reload();
        }}
      />
      <Toast>{status}</Toast>
    </main>
  );
}
