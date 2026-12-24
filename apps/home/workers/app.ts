import { createRequestHandler } from "react-router";
import * as build from "virtual:react-router/server-build";

declare module "react-router" {
  export interface AppLoadContext {
    cloudflare: { env: Env; ctx: ExecutionContext };
  }
}

const requestHandler = createRequestHandler(build, import.meta.env.MODE);

// The page ships no JavaScript, so no script may run at all.
// Dev uses it too: without <Scripts /> Vite injects no client or styles.
export function securityHeaders(): HeadersInit {
  return {
    "Content-Security-Policy": [
      "default-src 'none'",
      "script-src 'none'",
      "style-src 'self'",
      "connect-src 'none'",
      "img-src 'self'",
      "font-src 'self'",
      "base-uri 'none'",
      "form-action 'none'",
      "frame-ancestors 'none'",
    ].join("; "),
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy":
      "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    "Strict-Transport-Security": "max-age=31536000",
  };
}

export default {
  async fetch(request, env, ctx) {
    const response = await requestHandler(request, {
      cloudflare: { env, ctx },
    });
    const headers = new Headers(response.headers);
    for (const [k, v] of Object.entries(securityHeaders())) {
      headers.set(k, v);
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
} satisfies ExportedHandler<Env>;
