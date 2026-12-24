import { createRequestHandler } from "react-router";
import { handleReminders, type ReminderEnv, sendDue } from "./reminders";

export { Reminders } from "@civic/push";

declare module "react-router" {
  export interface AppLoadContext {
    cloudflare: { env: Env; ctx: ExecutionContext };
  }
}

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

// VAPID_PRIVATE_KEY (and VAPID_PUBLIC_KEY) are secrets, so `wrangler types`
// does not see them, and REMINDERS_DB exists only with the cron backend.
const reminderEnv = (env: Env) => env as unknown as ReminderEnv;

export default {
  async fetch(request, env, ctx) {
    if (new URL(request.url).pathname.startsWith("/api/reminders"))
      return handleReminders(request, reminderEnv(env));
    return requestHandler(request, { cloudflare: { env, ctx } });
  },
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(sendDue(reminderEnv(env)));
  },
} satisfies ExportedHandler<Env>;
