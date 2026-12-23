// DISPOSABLE G1-F experiment code. PRV-05: an allow-list of static paths, never /api/.
const VERSION = "g1f-v1";
const FILES = ["/", "/app.js", "/app.css", "/sse.js", "/support", "/browse/1.json"];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll(FILES))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // Hosting redirects /support.html to /support. Browsers refuse a redirected response for a page load,
  // so the cache holds the final address and both names resolve to it.
  const path = url.pathname === "/support.html" ? "/support" : url.pathname;
  if (e.request.method !== "GET" || url.origin !== location.origin || !FILES.includes(path)) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        // Refresh the stored copy, so a damaged or old one repairs itself on the next visit.
        if (r.ok && !r.redirected) {
          const copy = r.clone();
          e.waitUntil(caches.open(VERSION).then((c) => c.put(path, copy)));
        }
        return r.ok || r.type === "opaqueredirect" ? r : Promise.reject(r);
      })
      .catch(async () => (await caches.match(path)) ?? Response.error()),
  );
});
