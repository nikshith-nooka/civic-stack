/* global self, caches, fetch, Response, URL */
// Service worker: offline pages, and the words for reminders.

// Offline. The build fills these three in (precacheSw in vite.config.ts); in
// development they stay as they are and nothing is cached.
const VERSION = "dev";
// App shell: pages, built assets, fonts, icons. Install fails without them.
const SHELL = [];
// Every page of the Act and its route data; one that fails is skipped.
const ACT = [];
const CACHE = `rti-${VERSION}`;

const OFFLINE = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Offline | RTI Saathi</title>
<h1>You are offline</h1>
<p>This page is not saved on this phone. These pages work without a connection:</p>
<ul><li><a href="/draft">Write an RTI application</a></li>
<li><a href="/cases">Your cases</a></li>
<li><a href="/act">The RTI Act</a></li></ul>`;

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok && !res.redirected) await cache.put(req, res.clone());
    return res;
  } catch (err) {
    // ?lang=, ?authority= and React Router's ?_routes= do not change what
    // the saved copy can show.
    const hit = await cache.match(req, {
      ignoreSearch: true,
      ignoreVary: true,
    });
    if (hit) return hit;
    if (req.mode !== "navigate") throw err;
    return new Response(OFFLINE, {
      status: 503,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": "default-src 'none'",
      },
    });
  }
}

if (VERSION !== "dev") {
  self.addEventListener("install", (event) => {
    event.waitUntil(
      caches.open(CACHE).then(async (cache) => {
        await cache.addAll(SHELL);
        await Promise.allSettled(ACT.map((url) => cache.add(url)));
      }),
    );
  });

  // No skipWaiting: an open tab keeps the old worker, and so the old cache,
  // until it closes, so its lazily loaded chunks (the PDF maker) still load.
  self.addEventListener("activate", (event) => {
    event.waitUntil(
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((k) => k.startsWith("rti-") && k !== CACHE)
              .map((k) => caches.delete(k)),
          ),
        )
        .then(() => self.clients.claim()),
    );
  });

  self.addEventListener("fetch", (event) => {
    const req = event.request;
    const url = new URL(req.url);
    if (
      req.method !== "GET" ||
      url.origin !== self.location.origin ||
      url.pathname.startsWith("/api/")
    )
      return;
    // Pages and their route data: the network first, so they are never stale
    // online; offline, the saved copy (in the language last seen).
    if (req.mode === "navigate" || url.pathname.endsWith(".data"))
      event.respondWith(networkFirst(req));
    // Assets have hashed names; fonts and icons change only with VERSION.
    // ignoreVary: scripts and fonts are requested with an Origin header that
    // the saved copy's "Vary: Origin" would otherwise not match.
    else
      event.respondWith(
        caches
          .match(req, { ignoreVary: true })
          .then((hit) => hit ?? fetch(req)),
      );
  });
}

// Reminders. A push carries only {id, kind}; the words shown are chosen
// here, on the device. Keep TEXT in step with REMINDER_KINDS in
// packages/push/index.ts (app/lib/sw.test.ts checks).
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
