import { isRouteErrorResponse, Links, Meta, Outlet } from "react-router";
import type { Route } from "./+types/root";
import css from "./app.css?url";

const font = (weight: number) => ({
  rel: "preload",
  href: `/fonts/atkinson-hyperlegible-next-latin-${weight}-normal.woff2`,
  as: "font",
  type: "font/woff2",
  crossOrigin: "anonymous" as const,
});

export const links: Route.LinksFunction = () => [
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
  font(400),
  font(700),
  { rel: "stylesheet", href: css },
];

// No <Scripts />: the page is plain HTML and CSS, so it ships no JavaScript
// and its CSP allows none (workers/app.ts, public/_headers).
export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="light" />
        <Meta />
        <Links />
      </head>
      <body>{children}</body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function meta({ error }: Route.MetaArgs): Route.MetaDescriptors {
  return error ? [{ title: "Page not found · Civic Stack" }] : [];
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main id="main" className="wrap missing">
      <h1>{missing ? "There’s no page here" : "This page didn’t load"}</h1>
      <p>
        <a href="/">Go to the Civic Stack homepage</a>.
      </p>
    </main>
  );
}
