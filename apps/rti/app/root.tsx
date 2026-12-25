import { useContext, useEffect } from "react";
import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  NavLink,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
} from "react-router";
import { SkipLink } from "@civic/ui";
import {
  type Lang,
  LANG_NAME,
  langFrom,
  LANGS,
  useLang,
  useT,
} from "./i18n/lang";
import { Css, Nonce } from "./nonce";
import type { Route } from "./+types/root";

/** The interface language: ?lang=, else the "lang" cookie, else English. */
export function loader({ request }: Route.LoaderArgs) {
  return { lang: langFrom(request) };
}

// Preload the fonts the first screen paints in: body text and the heading
// face of the language's script.
const PRELOAD: Record<Lang, string[]> = {
  en: ["noto-sans-latin-400-normal", "anek-latin-latin-800-normal"],
  hi: [
    "noto-sans-latin-400-normal",
    "noto-sans-devanagari-devanagari-400-normal",
    "anek-devanagari-devanagari-800-normal",
  ],
  te: [
    "noto-sans-latin-400-normal",
    "noto-sans-telugu-telugu-400-normal",
    "anek-telugu-telugu-800-normal",
  ],
};

// Each part of the site is on its own paper (app.css); its tab has the colour.
const NAV = [
  ["/", "nav.write", "inland"],
  ["/cases", "nav.cases", "receipt"],
  ["/act", "nav.act", "notesheet"],
  ["/about", "nav.about", "cover"],
] as const;

const paperOf = (pathname: string) =>
  pathname === "/" || pathname.startsWith("/draft")
    ? "inland"
    : (NAV.find(([to]) => to !== "/" && pathname.startsWith(to))?.[2] ??
      "cover");

/** Plain links, so the page comes back from the server in that language. */
function LangSwitch() {
  const t = useT();
  const lang = useLang();
  const { pathname, search } = useLocation();
  const href = (l: Lang) => {
    const q = new URLSearchParams(search);
    q.set("lang", l);
    return `${pathname}?${q}`;
  };
  return (
    <nav aria-label={t("lang.label")} className="file-tab__lang">
      <ul className="lang-switch">
        {LANGS.map((l) => (
          <li key={l}>
            <a
              href={href(l)}
              hrefLang={l}
              lang={l}
              aria-current={l === lang ? "true" : undefined}
            >
              {LANG_NAME[l]}
            </a>
          </li>
        ))}
      </ul>
      {lang !== "en" && (
        <p className="lang-note" role="note">
          {t("lang.reviewNote")}
        </p>
      )}
    </nav>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const nonce = useContext(Nonce);
  const css = useContext(Css);
  const t = useT();
  const lang = useLang();
  const paper = paperOf(useLocation().pathname);
  return (
    <html lang={lang}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#211d42" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="apple-touch-icon" href="/icons/icon-192.png" />
        <Meta />
        <style
          // Server: the whole stylesheet. Browser: "" and React keeps the
          // server's text, so the warning about the difference is expected.
          dangerouslySetInnerHTML={{ __html: css }}
          suppressHydrationWarning
        />
        {PRELOAD[lang].map((f) => (
          <link
            key={f}
            rel="preload"
            href={`/fonts/${f}.woff2`}
            as="font"
            type="font/woff2"
            crossOrigin="anonymous"
          />
        ))}
        <Links nonce={nonce} />
        <noscript>
          <style>{".speak{display:none}"}</style>
        </noscript>
      </head>
      <body data-paper={paper}>
        <SkipLink>{t("skip")}</SkipLink>
        <header className="file-tab">
          <div className="file-tab__inner">
            <Link to="/" className="file-tab__name">
              {t("site.name")}
            </Link>
            <LangSwitch />
            <nav aria-label={t("nav.label")} className="file-tab__tabs">
              <ul className="file-tab__nav">
                {NAV.map(([to, key, tab]) => (
                  <li key={to}>
                    <NavLink to={to} end={to === "/"} data-paper={tab}>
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
  useEffect(() => {
    // Offline pages (public/sw.js). In development the worker caches nothing.
    if (import.meta.env.PROD && "serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(console.error);
  }, []);
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const t = useT();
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
