// Offline support page and app shell. An allow-list of static files: /api/ is never read or stored here (PRV-05).
const CACHE = "geeta-static-1";
const FILES = ["/", "/app.js", "/app.css", "/support", "/support.css"];

self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // Hosting redirects /support.html to /support, and browsers refuse a redirected response for a page load.
  const path = url.pathname === "/support.html" ? "/support" : url.pathname;
  if (e.request.method !== "GET" || url.origin !== location.origin || !FILES.includes(path)) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        // Every good load replaces the stored copy, so a damaged or old one repairs itself.
        if (r.ok && !r.redirected) {
          const copy = r.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put(path, copy)));
        }
        return r.ok || r.type === "opaqueredirect" ? r : Promise.reject(r);
      })
      .catch(async (failure) => {
        const stored = await caches.match(path);
        return stored ?? (failure instanceof Response ? failure : Response.error());
      }),
  );
});
