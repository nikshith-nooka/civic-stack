import { useRef } from "react";
import { Form, Link, useNavigation } from "react-router";
import { Button } from "@civic/ui";
import { ACKNOWLEDGEMENT } from "../lib/authority";
import { type SearchBindings, suggestOffices } from "../lib/search.server";
import { Cite } from "../components/cite";
import { appendText, Speak } from "../components/speak";
import { libText, metaT, useT } from "../i18n/lang";
import type { Route } from "./+types/home";

export function meta({ matches }: Route.MetaArgs): Route.MetaDescriptors {
  const t = metaT(matches);
  return [
    { title: t("home.title") },
    { name: "description", content: t("site.description") },
  ];
}

// POST, so the problem stays out of the address bar, history and logs.
// Hybrid search once the DB binding exists (#53); suggest() until then.
export async function action({ request, context }: Route.ActionArgs) {
  const problem = String((await request.formData()).get("problem") ?? "")
    .trim()
    .slice(0, 1000);
  if (!problem) return { empty: true as const };
  const env = context.cloudflare.env as unknown as SearchBindings;
  const { found, mode } = await suggestOffices(problem, env);
  return {
    problem,
    found,
    keywordOnly: mode?.mode === "keyword-only" ? mode.reason : null,
  };
}

const draftLink = (name: string, ministry: string) =>
  `/draft?${new URLSearchParams({ authority: name, ministry })}`;

export default function Home({ actionData }: Route.ComponentProps) {
  const t = useT();
  const busy = useNavigation().state === "submitting";
  const problem = useRef<HTMLTextAreaElement>(null);
  const found = actionData && "found" in actionData ? actionData.found : null;
  const keywordOnly =
    actionData && "keywordOnly" in actionData ? actionData.keywordOnly : null;
  const [first, ...rest] = found ?? [];

  return (
    <main id="main" className="page home">
      <h1 className="home__question">{t("home.heading")}</h1>
      <p className="page__lede">{t("home.lede")}</p>

      <Form method="post" className="ask">
        <label htmlFor="problem" className="ask__label">
          {t("home.problem")}
        </label>
        <p id="problem-hint" className="ask__hint">
          {t("home.problemHint")}
        </p>
        <textarea
          ref={problem}
          id="problem"
          name="problem"
          rows={3}
          required
          maxLength={1000}
          defaultValue={
            actionData && "problem" in actionData ? actionData.problem : ""
          }
          aria-describedby="problem-hint problem-privacy"
          aria-invalid={actionData && "empty" in actionData ? true : undefined}
        />
        <Speak
          field={t("home.problem")}
          onText={(said) => {
            const box = problem.current!;
            box.value = appendText(box.value, said).slice(0, 1000);
            box.focus();
          }}
        />
        <div className="ask__row">
          <Button type="submit" variant="primary" disabled={busy}>
            {busy ? t("home.finding") : t("home.find")}
          </Button>
          <p id="problem-privacy" className="ask__hint">
            {t("home.privacy")}
          </p>
        </div>
      </Form>

      <div aria-live="polite">
        {actionData && "empty" in actionData && (
          <p className="ui-field__error">{t("home.empty")}</p>
        )}
        {found && (
          <section className="slip" aria-labelledby="slip-heading">
            {!first ? (
              <>
                <h2 id="slip-heading" className="slip__lead">
                  {t("home.noMatch")}
                </h2>
                <Link to="/draft" className="ui-button ui-button--primary">
                  {t("home.writeAnyway")}
                </Link>
              </>
            ) : first.kind === "state" ? (
              <>
                <h2 id="slip-heading" className="slip__lead">
                  {libText(t, first.message)}
                </h2>
                <Link
                  to="/draft?state=1"
                  className="ui-button ui-button--primary"
                >
                  {t("home.writeState")}
                </Link>
              </>
            ) : (
              <>
                <p className="slip__label">{t("home.fileWith")}</p>
                <h2 id="slip-heading" className="slip__office">
                  {first.name}
                </h2>
                {first.ministry && first.ministry !== first.name && (
                  <p>{t("home.ministry", { ministry: first.ministry })}</p>
                )}
                <Link
                  to={draftLink(first.name, first.ministry)}
                  className="ui-button ui-button--primary"
                >
                  {t("home.write")}
                </Link>
                {rest.length > 0 && (
                  <>
                    <p className="slip__label">{t("home.others")}</p>
                    <ul className="slip__others">
                      {rest.map(
                        (s) =>
                          s.kind === "central" && (
                            <li key={s.name}>
                              <Link to={draftLink(s.name, s.ministry)}>
                                {t("home.writeTo", { name: s.name })}
                              </Link>
                            </li>
                          ),
                      )}
                    </ul>
                  </>
                )}
                <p className="slip__source">{ACKNOWLEDGEMENT}</p>
              </>
            )}
            {keywordOnly && (
              <p className="slip__source">
                {t("search.keywordOnly", { reason: keywordOnly })}
              </p>
            )}
          </section>
        )}
      </div>

      <p className="home__blank">
        {t("home.startBlank")}{" "}
        <Link to="/draft">{t("home.startBlankLink")}</Link>
      </p>

      <section className="notings" aria-labelledby="facts">
        <h2 id="facts">{t("home.factsHeading")}</h2>
        <ul>
          <li>
            <p>{t("home.fact.right")}</p>
            <p className="notings__cites">
              <Cite id="s3" /> <Cite id="s2(f)" />
            </p>
          </li>
          <li>
            <p>{t("home.fact.fee")}</p>
            <p className="notings__cites">
              <Cite id="s6(1)" /> <Cite id="s7(5)" />{" "}
              <span>{t("home.fact.feeRule")}</span>
            </p>
          </li>
          <li>
            <p>{t("home.fact.time")}</p>
            <p className="notings__cites">
              <Cite id="s7(1)" />
            </p>
          </li>
          <li>
            <p>{t("home.fact.appeal")}</p>
            <p className="notings__cites">
              <Cite id="s19(1)" />
            </p>
          </li>
        </ul>
      </section>
    </main>
  );
}
