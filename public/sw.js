// Offline support. On install, every page and its scripts are cached, so after the
// first visit the whole site opens without a connection. Pages: network first, cache
// as fallback. Hashed static files: cache first (they never change). Router data
// requests (_rsc) are never cached: offline they fail and the browser falls back to
// a full page load, which the cached HTML answers.
const CACHE = "qadam-v3.2";
const ROUTES = ["", "start/", "explore/", "o/", "try/", "mentor/", "plan/", "paths/", "orgs/", "about/", "test/"];
const scope = () => self.registration.scope;

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      const assets = new Set();
      for (const r of ROUTES) {
        try {
          const res = await fetch(new URL(r, scope()), { cache: "no-cache" });
          if (!res.ok) continue;
          const html = await res.clone().text();
          await cache.put(new URL(r, scope()), res);
          for (const m of html.matchAll(/["'(]([^"'()]*\/_next\/static\/[^"'()]+)/g)) assets.add(new URL(m[1], scope()).href);
        } catch {}
      }
      await Promise.all([...assets].map((u) => cache.add(u).catch(() => {})));
    }),
  );
});

self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  ),
);

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (url.searchParams.has("_rsc") || url.pathname.endsWith(".txt")) {
    e.respondWith(fetch(req).catch(() => Response.error()));
    return;
  }
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(new URL(url.pathname, url.origin), copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match(new URL("./", scope()).href)),
        ),
    );
    return;
  }
  if (url.pathname.includes("/_next/static/") || /\.(woff2?|svg|css|js|webmanifest)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});
