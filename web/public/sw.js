// Geeta AI Service Worker (PRV-05, UX_SPEC.md: Offline support page, EVAL-157, EVAL-197)
// Caches ONLY the app shell, approved static browse files, and the final /support page.
// NEVER caches /api/ responses or redirected responses.
const CACHE_NAME = "geeta-ai-static-v6";
/** What a page needs to look and work as it should: its script and letters. Its style sheet is inside it. */
const partsOf = (html) => [...new Set(html.replace(/<style>[\s\S]*?<\/style>/g, "").match(/\/(?:assets|fonts)\/[\w.-]+|\/settle\.js|\/favicon\.png/g))];

/** Keeps a newer page only together with its script. Just after a release the script may not be there yet, and the older pair works. */
async function keepPage(cache, key, res) {
  const scripts = partsOf(await res.clone().text()).filter((part) => part.startsWith("/assets/"));
  for (const part of scripts) if (!(await cache.match(part))) await cache.add(part);
  await cache.put(key, res);
}

const CORE_ASSETS = ["/", "/support", "/manifest.webmanifest", "/data/chapters.json"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      for (const url of CORE_ASSETS) {
        const res = await fetch(url, { redirect: "follow" });
        // Installation succeeds only if /support and core assets are clean non-redirected OK responses
        if (!res.ok || res.redirected) {
          if (url === "/support") {
            throw new Error("Refusing to cache redirected or non-OK /support page");
          }
          continue;
        }
        await cache.put(url, res.clone());
        // The script and letters of a page. A painting is kept once it has been seen. Reading offline works without them, so a miss is fine.
        if (url === "/" || url === "/support") {
          await Promise.all(partsOf(await res.text()).map((part) => cache.add(part).catch(() => {})));
        }
      }
      // The Hindi meanings (about 40 KB on the wire), so that they can be read offline from the first visit.
      // The app works without them, so a miss does not stop the installation.
      await cache.add("/data/hindi-meanings.json").catch(() => {});
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Leave other sites alone. Answering their requests by path from our own origin broke the Turnstile script,
  // so chat was refused from a visitor's second visit on.
  if (url.origin !== self.location.origin) return;

  // NEVER cache /api/ responses or non-GET requests (PRV-05, EVAL-157)
  if (req.method !== "GET" || url.pathname.startsWith("/api/")) {
    return;
  }

  // Normalize /support.html -> /support final address (UX_SPEC.md)
  const cacheKey = url.pathname === "/support.html" ? "/support" : url.pathname;

  // These never change under the same name (a new build or CACHE_NAME gives a new one), so a slow phone need not ask again.
  const settled = /^\/(assets|fonts|art)\//.test(url.pathname);

  event.respondWith(
    (async () => {
      if (settled) {
        const kept = await caches.open(CACHE_NAME).then((cache) => cache.match(cacheKey)).catch(() => undefined);
        if (kept) return kept;
      }
      try {
        const networkRes = await fetch(cacheKey);
        // An outage can return an HTTP error even when the phone is connected.
        if (networkRes.status >= 500 && (CORE_ASSETS.includes(cacheKey) || cacheKey === "/data/hindi-meanings.json")) {
          const saved = await caches.open(CACHE_NAME).then((cache) => cache.match(cacheKey)).catch(() => undefined);
          if (saved) return saved;
        }
        if (networkRes.ok && !networkRes.redirected) {
          // A slow or full cache must never delay or replace a good response.
          const copy = networkRes.clone();
          event.waitUntil(caches.open(CACHE_NAME).then((cache) =>
            cacheKey === "/" || cacheKey === "/support"
              ? keepPage(cache, cacheKey, copy)
              : cache.put(cacheKey, copy)
          ).catch(() => {}));
        }
        return networkRes;
      } catch {
        const cached = await caches.open(CACHE_NAME).then((cache) => cache.match(cacheKey)).catch(() => undefined);
        if (cached) return cached;
        return new Response("Offline and this page has not been cached yet.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
    })()
  );
});
