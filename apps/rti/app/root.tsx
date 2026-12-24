import { useContext } from "react";
import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  NavLink,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";
import { SkipLink } from "@civic/ui";
import { t } from "./i18n/en";
import { Css, Nonce } from "./nonce";
import type { Route } from "./+types/root";

// Preload the body and heading fonts so text paints in them first time.
export const links: Route.LinksFunction = () =>
  ["noto-sans-latin-400-normal", "bricolage-grotesque-latin-700-normal"].map(
    (f) => ({
      rel: "preload",
      href: `/fonts/${f}.woff2`,
      as: "font",
      type: "font/woff2",
      crossOrigin: "anonymous",
    }),
  );

const NAV = [
  ["/", "nav.write"],
  ["/cases", "nav.cases"],
  ["/act", "nav.act"],
  ["/about", "nav.about"],
] as const;

export function Layout({ children }: { children: React.ReactNode }) {
  const nonce = useContext(Nonce);
  const css = useContext(Css);
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#cdb891" />
        <Meta />
        <style
          // Server: the whole stylesheet. Browser: "" and React keeps the
          // server's text, so the warning about the difference is expected.
          dangerouslySetInnerHTML={{ __html: css }}
          suppressHydrationWarning
        />
        <Links nonce={nonce} />
      </head>
      <body>
        <SkipLink>{t("skip")}</SkipLink>
        <header className="file-tab">
          <div className="file-tab__inner">
            <Link to="/" className="file-tab__name">
              {t("site.name")}
            </Link>
            <nav aria-label={t("nav.label")}>
              <ul className="file-tab__nav">
                {NAV.map(([to, key]) => (
                  <li key={to}>
                    <NavLink to={to} end={to === "/"}>
                      {t(key)}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <p>
            {t("footer.disclaimer")}{" "}
            <Link to="/about">{t("footer.about")}</Link>
          </p>
        </footer>
        <ScrollRestoration nonce={nonce} />
        <Scripts nonce={nonce} />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  if (!notFound) console.error(error);
  return (
    <main id="main" className="page page--narrow">
      <title>{`${t(notFound ? "notFound.title" : "error.title")} | ${t("site.name")}`}</title>
      <meta name="robots" content="noindex" />
      <h1 className="page__title">
        {t(notFound ? "notFound.heading" : "error.title")}
      </h1>
      <p className="page__lede">
        {t(notFound ? "notFound.body" : "error.body")}
      </p>
      <p>
        <Link to="/">{t("notFound.home")}</Link>
      </p>
    </main>
  );
}
