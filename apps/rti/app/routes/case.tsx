// One filed case: the reply due date on a tear-off desk calendar, reminders,
// the reply, and the way to the first appeal.
import { Button, Toast } from "@civic/ui";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Cite } from "../components/cite";
import { ConfirmDelete } from "../components/confirm-delete";
import {
  caseDeadlines,
  caseInput,
  daysUntil,
  officeOf,
  subjectOf,
} from "../lib/case";
import {
  COUNTING_NOTE,
  istDate,
  istMorning,
  status as caseStatus,
  STATUS_TEXT,
} from "../lib/deadlines";
import { addReminder, removeReminder, subscribe } from "../lib/push-client";
import * as store from "../lib/store";
import {
  calendarPart,
  type Key,
  libText,
  longDate,
  metaT,
  useLang,
  useT,
} from "../i18n/lang";
import type { Route } from "./+types/case";

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  const t = metaT(matches);
  return [
    { title: `${t("case.title")} | ${t("site.name")}` },
    { name: "description", content: t("case.description") },
    { name: "robots", content: "noindex" },
  ];
}

/** Why a reminder could not be set, in words a person can act on. */
async function remindError(e: unknown): Promise<Key> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window))
    return "case.push.unsupported";
  if (
    typeof Notification !== "undefined" &&
    Notification.permission === "denied"
  )
    return "case.push.denied";
  if (e instanceof Error && /VAPID/.test(e.message)) return "case.push.unset";
  return "case.push.failed";
}

function Calendar({ due, days }: { due: string; days: number }) {
  const t = useT();
  const lang = useLang();
  const part = (o: Intl.DateTimeFormatOptions) => calendarPart(due, lang, o);
  const over = days < 0;
  return (
    <figure
      className="calendar"
      data-overdue={over}
      aria-label={t("case.calendarLabel")}
    >
      <div className="calendar__page">
        <p className="calendar__month">
          {part({ month: "long", year: "numeric" })}
        </p>
        <p className="calendar__day">{part({ day: "numeric" })}</p>
        <p className="calendar__weekday">{part({ weekday: "long" })}</p>
      </div>
      <figcaption className="calendar__count">
        {over
          ? days === -1
            ? t("case.overdueOne")
            : t("case.overdue", { n: -days })
          : days === 0
            ? t("case.dueToday")
            : days === 1
              ? t("case.dayLeft")
              : t("case.daysLeft", { n: days })}
      </figcaption>
    </figure>
  );
}

export default function CasePage() {
  const { id = "" } = useParams();
  const t = useT();
  const lang = useLang();
  const navigate = useNavigate();
  const [c, setC] = useState<store.Case | null | undefined>();
  const [reply, setReply] = useState("");
  const [status, setStatus] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    store.get(id).then(
      (x) => setC(x ?? null),
      () => setC(null),
    );
  }, [id]);

  if (c === undefined)
    return (
      <main id="main" className="page">
        <noscript>
          <p className="note">{t("noscript.device")}</p>
        </noscript>
        <p>{t("cases.loading")}</p>
      </main>
    );
  if (c === null || !c.filedOn)
    return (
      <main id="main" className="page page--narrow">
        <h1 className="page__title">{t("notFound.title")}</h1>
        <p className="page__lede">{t("case.missing")}</p>
        <p>
          <Link to="/cases">{t("case.back")}</Link>
        </p>
      </main>
    );

  const filed = { ...c, filedOn: c.filedOn };
  const d = caseDeadlines(filed);
  const now = caseStatus(caseInput(filed));
  const subject = subjectOf(c) || t("cases.untitled");
  const office = officeOf(c);
  const save = async (next: store.Case) => {
    const n = { ...next, updatedAt: new Date().toISOString() };
    await store.put(n);
    setC(n);
  };

  async function remind() {
    setBusy(true);
    setStatus(t("case.reminding"));
    // Remind of whatever is due next: the reply, or the last day to appeal.
    const [kind, on] = c!.replyOn
      ? (["rti-appeal-due", d.appealLastDay] as const)
      : (["rti-reply-due", d.replyDueOn] as const);
    try {
      const sub = await subscribe();
      const rid = await addReminder(sub, kind, istMorning(on));
      await save({ ...c!, reminders: [...(c!.reminders ?? []), rid] });
      setStatus(t("case.reminded", { date: longDate(on, lang) }));
    } catch (e) {
      setStatus(t(await remindError(e)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main id="main" className="page">
      <p>
        <Link to="/cases">{t("case.back")}</Link>
      </p>
      <h1 className="page__title">{subject}</h1>
      {office && <p className="page__lede">{t("case.to", { office })}</p>}
      <p>
        {t("case.filed", {
          date: longDate(c.filedOn, lang),
          via: t(`case.filedVia.${c.filedVia ?? "pio"}`),
        })}{" "}
        <Link to={`/draft?id=${c.id}`}>{t("case.viewDraft")}</Link>
      </p>

      <div className="deadline">
        <div>
          <p className="deadline__label">{t("case.replyBy")}</p>
          <Calendar due={d.replyDueOn} days={daysUntil(d.replyDueOn)} />
        </div>
        <div className="deadline__facts">
          <p className="deadline__status" data-state={now}>
            {libText(t, STATUS_TEXT[now])}
          </p>
          {c.replyOn && (
            <p>{t("case.replied", { date: longDate(c.replyOn, lang) })}</p>
          )}
          <p>{t("case.appealBy", { date: longDate(d.appealLastDay, lang) })}</p>
          <p className="deadline__note">
            {libText(t, COUNTING_NOTE)}{" "}
            <span className="deadline__cites">
              {t("case.reasons")}:{" "}
              {d.cites.map((id, i) => (
                <span key={id}>
                  {i > 0 && ", "}
                  <Cite id={id} />
                </span>
              ))}
            </span>
          </p>
          <div className="deadline__remind">
            <Button onClick={remind} disabled={busy}>
              {t("case.remind")}
            </Button>
            <p className="ui-field__hint">{t("case.remindNote")}</p>
          </div>
        </div>
      </div>

      <section className="case-actions" aria-labelledby="next">
        <h2 id="next">{t("case.reply")}</h2>
        <form
          className="reply-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (reply) await save({ ...c, replyOn: reply });
          }}
        >
          <div className="ui-field">
            <label htmlFor="reply">{t("case.replyDate")}</label>
            <input
              id="reply"
              type="date"
              required
              min={c.filedOn}
              max={istDate(new Date())}
              value={reply || c.replyOn || ""}
              onChange={(e) => setReply(e.target.value)}
            />
          </div>
          <Button type="submit">{t("case.saveReply")}</Button>
        </form>

        <h2>{t("case.appeal")}</h2>
        <p>{t("case.appealLede")}</p>
        <p>
          <Link
            to={`/cases/${c.id}/appeal`}
            className="ui-button ui-button--primary"
          >
            {t("case.appeal")}
          </Link>
        </p>
        <p>
          <button
            type="button"
            className="text-button"
            onClick={() => setDeleting(true)}
          >
            {t("cases.delete")}
            <span className="ui-visually-hidden"> {subject}</span>
          </button>
        </p>
      </section>

      <ConfirmDelete
        subject={subject}
        open={deleting}
        onClose={() => setDeleting(false)}
        onDelete={async () => {
          await store.remove(c.id);
          for (const r of c.reminders ?? []) removeReminder(r).catch(() => {});
          navigate("/cases");
        }}
      />
      <Toast>{status}</Toast>
    </main>
  );
}
