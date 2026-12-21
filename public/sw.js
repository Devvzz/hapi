// Keeps Hapi usable without internet: pages come from the network first and from this cache when offline.
// Nothing personal is cached: a student's data is in localStorage, and /api answers are never stored.
const CACHE = "hapi-v1";
const PAGES = ["/", "/opportunities", "/universities", "/plan", "/calendar", "/profile"];
const MOST = 400;

// A page and the scripts, styles and fonts it names.
async function keepPage(cache, path) {
  const res = await fetch(path, { cache: "no-cache" });
  if (!res.ok || res.redirected) return;
  await cache.put(path, res.clone());
  const files = new Set((await res.text()).match(/\/_next\/static\/[^"'\\\s)]+?\.(?:js|css|woff2)/g));
  await Promise.all([...files].map(async (f) => (await cache.match(f)) || cache.add(f).catch(() => {})));
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache) => Promise.allSettled(PAGES.map((p) => keepPage(cache, p)))));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((names) => Promise.all(names.filter((n) => n.startsWith("hapi-") && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});

async function store(request, response) {
  const cache = await caches.open(CACHE);
  await cache.put(request, response);
  const keys = await cache.keys();
  const old = keys.filter((k) => k.url.includes("/_next/static/"));
  if (keys.length > MOST) await Promise.all(old.slice(0, keys.length - MOST).map((k) => cache.delete(k)));
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          // Addresses with ?… can hold a demo or PayPal return, so only plain pages are kept.
          if (res.ok && !url.search) event.waitUntil(store(url.pathname, res.clone()));
          return res;
        })
        .catch(async () => (await caches.match(url.pathname)) || (await caches.match("/")) || Response.error()),
    );
  } else if (url.pathname.startsWith("/_next/static/")) {
    // File names change with every version, so a stored one is always right.
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            if (res.ok) event.waitUntil(store(request, res.clone()));
            return res;
          }),
      ),
    );
  }
});

// A tap on a reminder opens the plan.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then((open) => (open[0] ? open[0].navigate("/plan").then((c) => c && c.focus()) : self.clients.openWindow("/plan"))),
  );
});
