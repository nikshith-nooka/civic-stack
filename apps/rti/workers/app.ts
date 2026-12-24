import { createRequestHandler } from "react-router";
import { handleReminders, type ReminderEnv, sendDue } from "./reminders";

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
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  );
  return out;
}

export default {
  async fetch(request, env, ctx) {
    const nonce = btoa(
      String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))),
    );
    const res = new URL(request.url).pathname.startsWith("/api/reminders")
      ? await handleReminders(request, reminderEnv(env))
      : await requestHandler(request, { cloudflare: { env, ctx }, nonce });
    return secure(res, nonce);
  },
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(sendDue(reminderEnv(env)));
  },
} satisfies ExportedHandler<Env>;
