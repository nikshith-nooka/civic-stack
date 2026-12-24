// Browser side of reminders: subscribe to Web Push and set or cancel a
// reminder. Only the push subscription, the due time and the kind leave the
// device; public/sw.js picks the words to show. No UI here.
import type { ReminderKind } from "@civic/push";

/** VAPID public key (base64url), set as VITE_VAPID_PUBLIC_KEY at build time. */
const VAPID_PUBLIC_KEY: string | undefined = import.meta.env
  .VITE_VAPID_PUBLIC_KEY;

const fromB64url = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) =>
    c.charCodeAt(0),
  );

/** Registers /sw.js and returns this device's push subscription. */
export async function subscribe(
  publicKey = VAPID_PUBLIC_KEY,
): Promise<PushSubscription> {
  if (!publicKey) throw new Error("VITE_VAPID_PUBLIC_KEY is not set");
  if (!("serviceWorker" in navigator) || !("PushManager" in window))
    throw new Error("This browser cannot show reminders");
  await navigator.serviceWorker.register("/sw.js");
  const reg = await navigator.serviceWorker.ready;
  return (
    (await reg.pushManager.getSubscription()) ??
    reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: fromB64url(publicKey),
    })
  );
}

/** Asks the server to push `kind` at `dueAt`; returns the reminder id to keep on the device. */
export async function addReminder(
  subscription: PushSubscription,
  kind: ReminderKind,
  dueAt: Date,
): Promise<string> {
  const res = await fetch("/api/reminders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      subscription: subscription.toJSON(),
      due_at: dueAt.getTime(),
      kind,
    }),
  });
  if (!res.ok) throw new Error(`Reminder not set (${res.status})`);
  return ((await res.json()) as { id: string }).id;
}

export async function removeReminder(id: string): Promise<void> {
  const res = await fetch(`/api/reminders/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error(`Reminder not removed (${res.status})`);
}
