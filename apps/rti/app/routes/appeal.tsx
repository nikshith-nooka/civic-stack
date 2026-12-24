// The first appeal for a filed case: same sheet and questions as the draft.
import { Field, Toast } from "@civic/ui";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { Note, Sheet, TextArea } from "../components/sheet";
import { act } from "../lib/act";
import { type AppealInput, buildAppeal } from "../lib/appeal";
import { caseDeadlines, daysUntil } from "../lib/case";
import type { Block } from "../lib/draft";
import * as store from "../lib/store";
import { GROUNDS } from "../lib/templates";
import { libText, longDate, metaT, useLang, useT } from "../i18n/lang";
import { today } from "./draft";
import type { Route } from "./+types/appeal";

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  const t = metaT(matches);
  return [
    { title: `${t("appeal.title")} | ${t("site.name")}` },
    { name: "description", content: t("appeal.description") },
    { name: "robots", content: "noindex" },
  ];
}

// Sections a refusal usually cites: exemptions, third party, and the
// organisations the Act leaves out.
const REFUSAL_UNITS = act.units.filter(
  (u) =>
    ["8", "9", "11", "24"].includes(u.section ?? "") && (u.clause || u.sub),
);

type Part = "appellant" | "authority" | "application" | "grounds";

function partOf(b: Block): Part | undefined {
  if (b.kind === "address")
    return b.text.startsWith("From") ? "appellant" : "authority";
  if (b.kind === "signature") return "appellant";
  if (b.kind === "list") return "grounds";
  if (b.kind !== "para") return undefined;
  if (/^(Subject:|My application dated)/.test(b.text)) return "application";
  if (/^(In my own words|This appeal is filed after)/.test(b.text))
    return "grounds";
  return undefined;
}

/** Shown while the case loads from the device. */
const BLANK: AppealInput = {
  appellant: { name: "", address: "" },
  authority: "",
  application: { date: "", subject: "" },
  grounds: [],
  date: "",
};

function fromCase(c: store.Case & { filedOn: string }): AppealInput {
  const a = c.input.applicant;
  return {
    appellant: {
      name: a.name,
      address: a.address,
      phone: a.phone,
      email: a.email,
    },
    authority: "state" in c.authority ? "" : c.authority.name,
    application: { date: longDate(c.filedOn), subject: c.input.subject },
    reply: c.replyOn ? { date: longDate(c.replyOn) } : undefined,
    grounds: c.replyOn ? [] : ["no-reply"],
    date: today(),
  };
}

export default function AppealPage() {
  const { id = "" } = useParams();
  const t = useT();
  const lang = useLang();
  const [c, setC] = useState<store.Case | null | undefined>();
  const [status, setStatus] = useState("");
  const [active, setActive] = useState<Part>();

  useEffect(() => {
    store.get(id).then(
      (x) =>
        setC(
          x?.filedOn
            ? {
                ...x,
                appeal: x.appeal ?? fromCase({ ...x, filedOn: x.filedOn }),
              }
            : null,
        ),
      () => setC(null),
    );
  }, [id]);

  useEffect(() => {
    if (c) store.put(c).catch(() => setStatus(t("draft.saveFailed")));
  }, [c, t]);

  const input: AppealInput | undefined = c?.appeal;
  const set = (f: (i: AppealInput) => AppealInput) =>
    setC((r) =>
      r?.appeal
        ? { ...r, appeal: f(r.appeal), updatedAt: new Date().toISOString() }
        : r,
    );

  const late =
    c?.filedOn &&
    daysUntil(caseDeadlines({ ...c, filedOn: c.filedOn }).appealLastDay) < 0;
  const lastDay = c?.filedOn
    ? caseDeadlines({ ...c, filedOn: c.filedOn }).appealLastDay
    : "";
  // A refusal without its section cannot be drafted yet: leave that ground out.
  const missingSection =
    !!input?.grounds.includes("refused") && !input.refusedUnder;
  const draft = useMemo(
    () =>
      input
        ? buildAppeal({
            ...input,
            grounds: missingSection
              ? input.grounds.filter((g) => g !== "refused")
              : input.grounds,
            details: input.details?.trim() || undefined,
            lateReason: late
              ? input.lateReason?.trim() || undefined
              : undefined,
          })
        : { blocks: [], warnings: [] },
    [input, missingSection, late],
  );

  if (c === null)
    return (
      <main id="main" className="page page--narrow">
        <h1 className="page__title">{t("notFound.title")}</h1>
        <p className="page__lede">{t("case.missing")}</p>
        <p>
          <Link to="/cases">{t("case.back")}</Link>
        </p>
      </main>
    );

  const i = input ?? BLANK;
  const p = i.appellant;
  const need = [
    !p.name.trim() && t("draft.need.name"),
    !p.address.trim() && t("draft.need.address"),
    !i.authority.trim() && t("appeal.need.office"),
    !i.grounds.length && t("appeal.need.grounds"),
    late && !i.lateReason?.trim() && t("appeal.need.late"),
    (missingSection || draft.warnings.length > 0) && t("draft.need.warnings"),
  ].filter((x): x is string => !!x);
  const complete = !!input && need.length === 0;
  const appellant = (x: Partial<AppealInput["appellant"]>) =>
    set((v) => ({ ...v, appellant: { ...v.appellant, ...x } }));
  const group = (part: Part) => ({
    onFocus: () => setActive(part),
    "data-active": active === part,
  });

  return (
    <main id="main" className="workbench">
      <Sheet
        draft={draft}
        partOf={partOf}
        active={active}
        own={[
          p.name,
          p.address,
          p.phone ?? "",
          p.email ?? "",
          i.authority,
          i.application.subject,
          i.application.reference ?? "",
          i.reply?.reference ?? "",
          i.details ?? "",
          i.lateReason ?? "",
        ]}
        ready={!!input}
        complete={complete}
        pdfName={t("appeal.pdfName")}
        onStatus={setStatus}
      />
      <div className="questions">
        <p>
          <Link to={`/cases/${id}`}>{t("case.back")}</Link>
        </p>
        <h1 className="page__title">{t("appeal.heading")}</h1>
        <p className="page__lede">{t("appeal.lede")}</p>
        {lang !== "en" && <p className="note">{t("lang.englishAppeal")}</p>}
        <noscript>
          <p className="note">{t("noscript.device")}</p>
        </noscript>
        <form
          className="questions__form"
          aria-label={t("draft.formLabel")}
          onSubmit={(e) => e.preventDefault()}
        >
          <fieldset className="group" {...group("grounds")}>
            <legend>{t("appeal.part.grounds")}</legend>
            {GROUNDS.map((g) => (
              <label key={g} className="check">
                <input
                  type="checkbox"
                  checked={i.grounds.includes(g)}
                  onChange={(e) =>
                    set((v) => ({
                      ...v,
                      grounds: e.target.checked
                        ? GROUNDS.filter(
                            (x) => x === g || v.grounds.includes(x),
                          )
                        : v.grounds.filter((x) => x !== g),
                    }))
                  }
                />
                {t(`appeal.ground.${g}`)}
              </label>
            ))}
            {i.grounds.includes("refused") && (
              <label className="ui-field">
                <span>{t("appeal.refusedUnder")}</span>
                <select
                  value={i.refusedUnder ?? ""}
                  onChange={(e) =>
                    set((v) => ({
                      ...v,
                      refusedUnder: e.target.value || undefined,
                    }))
                  }
                >
                  <option value="">{t("appeal.chooseSection")}</option>
                  {REFUSAL_UNITS.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.id.replace(/^s/, "")}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {missingSection && <Note>{t("appeal.needSection")}</Note>}
            {draft.warnings.map((w) => (
              <Note key={w}>{libText(t, w)}</Note>
            ))}
            <TextArea
              label={t("appeal.details")}
              value={i.details ?? ""}
              onChange={(details) => set((v) => ({ ...v, details }))}
            />
            {late && (
              <TextArea
                label={t("appeal.late")}
                hint={t("appeal.lateHint", { date: longDate(lastDay, lang) })}
                value={i.lateReason ?? ""}
                onChange={(lateReason) => set((v) => ({ ...v, lateReason }))}
              />
            )}
          </fieldset>

          <fieldset className="group" {...group("application")}>
            <legend>{t("appeal.part.application")}</legend>
            <Field
              label={t("appeal.appRef")}
              value={i.application.reference ?? ""}
              onChange={(e) =>
                set((v) => ({
                  ...v,
                  application: {
                    ...v.application,
                    reference: e.target.value || undefined,
                  },
                }))
              }
            />
            {i.reply && (
              <Field
                label={t("appeal.replyRef")}
                value={i.reply.reference ?? ""}
                onChange={(e) =>
                  set((v) => ({
                    ...v,
                    reply: {
                      ...v.reply!,
                      reference: e.target.value || undefined,
                    },
                  }))
                }
              />
            )}
          </fieldset>

          <fieldset className="group" {...group("authority")}>
            <legend>{t("appeal.part.authority")}</legend>
            <Field
              label={t("appeal.authority")}
              value={i.authority}
              onChange={(e) =>
                set((v) => ({ ...v, authority: e.target.value }))
              }
            />
          </fieldset>

          <fieldset className="group" {...group("appellant")}>
            <legend>{t("appeal.part.appellant")}</legend>
            <Field
              label={t("draft.name")}
              autoComplete="name"
              value={p.name}
              onChange={(e) => appellant({ name: e.target.value })}
            />
            <TextArea
              label={t("draft.address")}
              value={p.address}
              onChange={(address) => appellant({ address })}
            />
            <Field
              label={t("appeal.date")}
              value={i.date}
              onChange={(e) => set((v) => ({ ...v, date: e.target.value }))}
            />
          </fieldset>
        </form>
        <p className="questions__status">
          {complete
            ? t("draft.stampNote")
            : t("draft.toFinish", { list: need.join(", ") })}
        </p>
      </div>
      <Toast>{status}</Toast>
    </main>
  );
}
