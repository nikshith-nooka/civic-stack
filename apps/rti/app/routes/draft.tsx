// The draft: the questions on the right build the sheet on the left.
// Everything stays on the device: inputs have no `name`, so even a form
// submit sends nothing; the draft is saved to IndexedDB and the PDF is made in
// the browser.
import { Field, Toast } from "@civic/ui";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Note, Sheet, TextArea } from "../components/sheet";
import { appendText, Speak } from "../components/speak";
import { type Block, buildDraft, type DraftInput } from "../lib/draft";
import * as store from "../lib/store";
import { WARN } from "../lib/templates";
import { type Key, libText, metaT, useLang, useT } from "../i18n/lang";
import type { Route } from "./+types/draft";

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  const t = metaT(matches);
  return [
    { title: `${t("draft.title")} | ${t("site.name")}` },
    { name: "description", content: t("draft.description") },
  ];
}

export const today = () =>
  new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const empty = (): DraftInput => ({
  applicant: { name: "", address: "", phone: "", email: "", bpl: false },
  authority: { name: "", ministry: "" },
  subject: "",
  questions: [""],
  format: "copy",
  feeMode: "ipo",
  date: today(),
});

/** The form keeps blanks while typing; the draft leaves them out. */
function forDraft(i: DraftInput): DraftInput {
  const p = i.period;
  return {
    ...i,
    questions: i.questions.filter((q) => q.trim()),
    period: p?.from && p.to ? p : undefined,
  };
}

type Part = "applicant" | "authority" | "request" | "fee";

/** Which question group built a block of the draft. */
function partOf(b: Block): Part | undefined {
  if (b.kind === "address")
    return b.text.startsWith("From") ? "applicant" : "authority";
  if (b.kind === "signature") return "applicant";
  if (b.kind === "list") return "request";
  if (b.kind !== "para") return undefined;
  if (/^(Subject:|The information sought|I request )/.test(b.text))
    return "request";
  if (/fee|poverty|rupees/.test(b.text)) return "fee";
  return undefined;
}

/** Where each warning is shown: next to the question it is about. */
function noteFor(w: string): Part | `q${number}` {
  const q = /^Question (\d+) /.exec(w);
  if (q) return `q${Number(q[1]) - 1}`;
  if (w === WARN.state) return "authority";
  if (w === WARN.bplNoRef) return "applicant";
  if (w === WARN.bplMismatch) return "fee";
  return "request";
}

/** Opens ?id=, or a new draft for ?authority= / ?state=, or the latest one. */
async function openDraft(
  q: URLSearchParams,
): Promise<{ record: store.Case; note?: Key }> {
  const id = q.get("id");
  if (id) {
    const found = await store.get(id);
    return found
      ? { record: found }
      : { record: store.newCase(empty()), note: "draft.notFound" };
  }
  const name = q.get("authority");
  if (name || q.has("state"))
    return {
      record: store.newCase({
        ...empty(),
        authority: name
          ? { name, ministry: q.get("ministry") ?? "" }
          : { state: true },
      }),
    };
  const latest = (await store.list()).find((c) => !c.filedOn);
  return { record: latest ?? store.newCase(empty()) };
}

export default function DraftPage() {
  const [params] = useSearchParams();
  const t = useT();
  const lang = useLang();
  const navigate = useNavigate();
  const [record, setRecord] = useState<store.Case | null>(null);
  const [status, setStatus] = useState("");
  const [active, setActive] = useState<Part>();

  useEffect(() => {
    // Cancelled when React runs the effect twice (development Strict Mode),
    // so only one new draft is made.
    let cancelled = false;
    openDraft(params).then(
      ({ record, note }) => {
        if (cancelled) return;
        setRecord(record);
        if (note) setStatus(t(note));
        // Reloads come back to this draft instead of starting another.
        navigate(`/draft?id=${record.id}`, { replace: true });
      },
      () => setStatus(t("draft.cannotSave")),
    );
    return () => {
      cancelled = true;
    };
    // Opened once, from the address it was first opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save as you type.
  useEffect(() => {
    if (record) store.put(record).catch(() => setStatus(t("draft.saveFailed")));
  }, [record, t]);

  const input = record?.input ?? empty();
  const set = (f: (i: DraftInput) => DraftInput) =>
    setRecord((r) => {
      if (!r) return r;
      const next = f(r.input);
      return {
        ...r,
        input: next,
        authority: next.authority,
        updatedAt: new Date().toISOString(),
      };
    });
  const applicant = (p: Partial<DraftInput["applicant"]>) =>
    set((i) => ({ ...i, applicant: { ...i.applicant, ...p } }));
  const office = (p: Partial<{ name: string; ministry: string }>) =>
    set((i) => ({
      ...i,
      authority: {
        ...(i.authority as { name: string; ministry: string }),
        ...p,
      },
    }));

  const draft = useMemo(() => buildDraft(forDraft(input)), [input]);
  const state = "state" in input.authority;
  const a = input.applicant;
  const notes = (at: string) => draft.warnings.filter((w) => noteFor(w) === at);

  const need = [
    !a.name.trim() && t("draft.need.name"),
    !a.address.trim() && t("draft.need.address"),
    !state &&
      !("state" in input.authority) &&
      !input.authority.name.trim() &&
      t("draft.need.office"),
    !input.subject.trim() && t("draft.need.subject"),
    !input.questions.some((q) => q.trim()) && t("draft.need.question"),
    draft.warnings.some((w) => w !== WARN.state && w !== WARN.noQuestions) &&
      t("draft.need.warnings"),
  ].filter((x): x is string => !!x);
  const complete = need.length === 0;

  const own = [
    a.name,
    a.address,
    a.phone ?? "",
    a.email ?? "",
    a.bplCertificateRef ?? "",
    ...("state" in input.authority
      ? []
      : [input.authority.name, input.authority.ministry]),
    input.subject,
    ...input.questions,
    input.period?.from ?? "",
    input.period?.to ?? "",
  ];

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
        own={own}
        ready={!!record}
        complete={complete}
        pdfName="rti-application.pdf"
        onStatus={setStatus}
      />

      <div className="questions">
        <h1 className="page__title">{t("draft.heading")}</h1>
        <p className="page__lede">{t("draft.lede")}</p>
        {lang !== "en" && <p className="note">{t("lang.englishDraft")}</p>}
        <noscript>
          <p className="note">{t("noscript.device")}</p>
        </noscript>

        <form
          className="questions__form"
          aria-label={t("draft.formLabel")}
          onSubmit={(e) => e.preventDefault()}
        >
          <fieldset className="group" {...group("applicant")}>
            <legend>{t("draft.part.applicant")}</legend>
            <Field
              label={t("draft.name")}
              autoComplete="name"
              value={a.name}
              onChange={(e) => applicant({ name: e.target.value })}
            />
            <TextArea
              label={t("draft.address")}
              value={a.address}
              onChange={(address) => applicant({ address })}
            />
            <div className="group__pair">
              <Field
                label={t("draft.phone")}
                type="tel"
                autoComplete="tel"
                value={a.phone ?? ""}
                onChange={(e) => applicant({ phone: e.target.value })}
              />
              <Field
                label={t("draft.email")}
                type="email"
                autoComplete="email"
                value={a.email ?? ""}
                onChange={(e) => applicant({ email: e.target.value })}
              />
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={a.bpl}
                onChange={(e) =>
                  set((i) => ({
                    ...i,
                    applicant: { ...i.applicant, bpl: e.target.checked },
                    feeMode: e.target.checked
                      ? "bpl"
                      : i.feeMode === "bpl"
                        ? "ipo"
                        : i.feeMode,
                  }))
                }
              />
              {t("draft.bpl")}
            </label>
            {a.bpl && (
              <Field
                label={t("draft.bplRef")}
                value={a.bplCertificateRef ?? ""}
                onChange={(e) =>
                  applicant({ bplCertificateRef: e.target.value })
                }
              />
            )}
            {notes("applicant").map((w) => (
              <Note key={w}>{libText(t, w)}</Note>
            ))}
          </fieldset>

          <fieldset className="group" {...group("authority")}>
            <legend>{t("draft.part.authority")}</legend>
            <label className="check">
              <input
                type="checkbox"
                checked={state}
                onChange={(e) =>
                  set((i) => ({
                    ...i,
                    authority: e.target.checked
                      ? { state: true }
                      : { name: "", ministry: "" },
                  }))
                }
              />
              {t("draft.state")}
            </label>
            {!("state" in input.authority) && (
              <>
                <Field
                  label={t("draft.office")}
                  hint={t("draft.officeHint")}
                  value={input.authority.name}
                  onChange={(e) => office({ name: e.target.value })}
                />
                <Field
                  label={t("draft.ministry")}
                  value={input.authority.ministry}
                  onChange={(e) => office({ ministry: e.target.value })}
                />
              </>
            )}
            {notes("authority").map((w) => (
              <Note key={w}>{libText(t, w)}</Note>
            ))}
          </fieldset>

          <fieldset className="group" {...group("request")}>
            <legend>{t("draft.part.request")}</legend>
            <Field
              label={t("draft.subject")}
              hint={t("draft.subjectHint")}
              value={input.subject}
              onChange={(e) => set((i) => ({ ...i, subject: e.target.value }))}
            />
            {input.questions.map((q, n) => (
              <div key={n} className="question">
                <TextArea
                  label={t("draft.question", { n: n + 1 })}
                  value={q}
                  note={
                    notes(`q${n}`)
                      .map((w) => libText(t, w))
                      .join(" ") || undefined
                  }
                  onChange={(v) =>
                    set((i) => ({
                      ...i,
                      questions: i.questions.map((x, k) => (k === n ? v : x)),
                    }))
                  }
                />
                <Speak
                  field={t("draft.question", { n: n + 1 })}
                  onText={(said) =>
                    set((i) => ({
                      ...i,
                      questions: i.questions.map((x, k) =>
                        k === n ? appendText(x, said) : x,
                      ),
                    }))
                  }
                />
                {input.questions.length > 1 && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() =>
                      set((i) => ({
                        ...i,
                        questions: i.questions.filter((_, k) => k !== n),
                      }))
                    }
                  >
                    {t("draft.removeQuestion", { n: n + 1 })}
                  </button>
                )}
              </div>
            ))}
            <div>
              <button
                type="button"
                className="ui-button ui-button--secondary"
                onClick={() =>
                  set((i) => ({ ...i, questions: [...i.questions, ""] }))
                }
              >
                {t("draft.addQuestion")}
              </button>
            </div>
            <div className="group__pair">
              <Field
                label={t("draft.periodFrom")}
                hint={t("draft.periodFromHint")}
                value={input.period?.from ?? ""}
                onChange={(e) =>
                  set((i) => ({
                    ...i,
                    period: { from: e.target.value, to: i.period?.to ?? "" },
                  }))
                }
              />
              <Field
                label={t("draft.periodTo")}
                hint={t("draft.periodToHint")}
                value={input.period?.to ?? ""}
                onChange={(e) =>
                  set((i) => ({
                    ...i,
                    period: { from: i.period?.from ?? "", to: e.target.value },
                  }))
                }
              />
            </div>
            <label className="ui-field">
              <span>{t("draft.format")}</span>
              <select
                value={input.format}
                onChange={(e) =>
                  set((i) => ({
                    ...i,
                    format: e.target.value as DraftInput["format"],
                  }))
                }
              >
                <option value="copy">{t("draft.format.copy")}</option>
                <option value="inspection">
                  {t("draft.format.inspection")}
                </option>
                <option value="electronic">
                  {t("draft.format.electronic")}
                </option>
              </select>
            </label>
            {notes("request").map((w) => (
              <Note key={w}>{libText(t, w)}</Note>
            ))}
          </fieldset>

          <fieldset className="group" {...group("fee")}>
            <legend>{t("draft.part.fee")}</legend>
            {a.bpl ? (
              <p>{t("draft.feeNone")}</p>
            ) : state ? (
              <p>{t("draft.feeState")}</p>
            ) : (
              <label className="ui-field">
                <span>{t("draft.feeMode")}</span>
                <select
                  value={input.feeMode}
                  onChange={(e) =>
                    set((i) => ({
                      ...i,
                      feeMode: e.target.value as DraftInput["feeMode"],
                    }))
                  }
                >
                  <option value="ipo">{t("draft.fee.ipo")}</option>
                  <option value="dd">{t("draft.fee.dd")}</option>
                  <option value="online">{t("draft.fee.online")}</option>
                </select>
              </label>
            )}
            <Field
              label={t("draft.date")}
              value={input.date}
              onChange={(e) => set((i) => ({ ...i, date: e.target.value }))}
            />
            {notes("fee").map((w) => (
              <Note key={w}>{libText(t, w)}</Note>
            ))}
          </fieldset>
        </form>

        <p className="questions__status">
          {complete
            ? t("draft.stampNote")
            : t("draft.toFinish", { list: need.join(", ") })}
        </p>
        <p>
          {t("draft.next")} <Link to="/cases">{t("draft.nextLink")}</Link>.
        </p>
      </div>
      <Toast>{status}</Toast>
    </main>
  );
}
