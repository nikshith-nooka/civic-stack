/* global self */
// Service worker for reminders. A push carries only {id, kind}; the words
// shown are chosen here, on the device. Keep TEXT in step with REMINDER_KINDS
// in packages/push/index.ts (app/lib/sw.test.ts checks).
const TEXT = {
  "rti-reply-due": "Your RTI reply is due today",
  "rti-appeal-due": "Today is the last day to file your first appeal",
};

self.addEventListener("push", (event) => {
  let push = {};
  try {
    push = event.data ? event.data.json() : {};
  } catch {
    // Not JSON: show the general text below.
  }
  const body = Object.hasOwn(TEXT, push.kind)
    ? TEXT[push.kind]
    : "You have an RTI reminder";
  event.waitUntil(
    self.registration.showNotification("RTI Saathi", {
      body,
      tag: typeof push.id === "string" ? push.id : undefined,
      lang: "en",
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/"));
});
