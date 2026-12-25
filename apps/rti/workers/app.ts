import { createRequestHandler } from "react-router";
import { langCookie } from "../app/i18n/lang";
import { handleReminders, type ReminderEnv, sendDue } from "./reminders";
import { handleTranscribe } from "./transcribe";

export { Reminders } from "@civic/push";

declare module "react-router" {
  export interface AppLoadContext {
    cloudflare: { env: Env; ctx: ExecutionContext };
    /** CSP nonce for this response's inline scripts. */
    nonce: string;
  }
}

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

// VAPID_PRIVATE_KEY (and VAPID_PUBLIC_KEY) are secrets, so `wrangler types`
// does not see them, and REMINDERS_DB exists only with the cron backend.
const reminderEnv = (env: Env) => env as unknown as ReminderEnv;

/** Security headers for every response the Worker makes. */
export function secure(res: Response, nonce: string): Response {
  const out = new Response(res.body, res);
  const h = out.headers;
  h.set(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      `script-src 'self' 'nonce-${nonce}'`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      // ws: only for Vite's hot reload in development.
      `connect-src 'self'${import.meta.env.DEV ? " ws:" : ""}`,
      "worker-src 'self'",
      "manifest-src 'self'",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join("; "),
  );
  h.set("X-Content-Type-Options", "nosniff");
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set(
    "Permissions-Policy",
    "camera=(), microphone=(self), geolocation=(), payment=(), usb=()",
  );
  // No includeSubDomains/preload: other nikshith.cv subdomains are not ours to pin.
  h.set("Strict-Transport-Security", "max-age=31536000");
  return out;
}

export default {
  async fetch(request, env, ctx) {
    const nonce = btoa(
      String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))),
    );
    const url = new URL(request.url);
    const res = url.pathname.startsWith("/api/reminders")
      ? await handleReminders(request, reminderEnv(env))
      : url.pathname === "/api/transcribe"
        ? await handleTranscribe(request, env)
        : await requestHandler(request, { cloudflare: { env, ctx }, nonce });
    const out = secure(res, nonce);
    // ?lang= from the language links: remember it for the next pages.
    const cookie = langCookie(url);
    if (cookie) out.headers.append("Set-Cookie", cookie);
    return out;
  },
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(sendDue(reminderEnv(env)));
  },
} satisfies ExportedHandler<Env>;
