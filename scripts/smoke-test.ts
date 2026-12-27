// Geeta AI — End-to-End Local HTTP Smoke Test
import { startLocalServer } from "../src/server/local-server.js";

async function main(): Promise<void> {
  const srv = await startLocalServer(18787);
  const base = "http://127.0.0.1:18787";
  try {
    const checks: [string, Response, number][] = [
      ["GET /", await fetch(base + "/"), 200],
      ["GET /support", await fetch(base + "/support"), 200],
      ["GET /manifest.webmanifest", await fetch(base + "/manifest.webmanifest"), 200],
      ["GET /sw.js", await fetch(base + "/sw.js"), 200],
      ["GET /data/chapters.json", await fetch(base + "/data/chapters.json"), 200],
      ["GET /api/health", await fetch(base + "/api/health"), 200],
      ["GET /api/verses/2/47", await fetch(base + "/api/verses/2/47"), 200],
      ["GET /api/verses/13/5", await fetch(base + "/api/verses/13/5"), 200],
      ["GET /api/browse/chapters", await fetch(base + "/api/browse/chapters"), 200],
      ["GET /api/browse/concepts", await fetch(base + "/api/browse/concepts"), 200],
      ["GET /api/verses/search", await fetch(base + "/api/verses/search?q=karma", { redirect: "manual" }), 404],
      [
        "POST /api/verses/search",
        await fetch(base + "/api/verses/search", {
          method: "POST",
          headers: { "Content-Type": "application/json", Origin: base },
          body: JSON.stringify({ v: 1, q: "karma", limit: 3 }),
        }),
        200,
      ],
      [
        "POST /api/chat",
        await fetch(base + "/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json", Origin: base },
          body: JSON.stringify({
            v: 1,
            message: "Show me Bhagavad Gita 2.47",
            lang: "en",
            turnstile_token: "local-dev-turnstile-ok",
          }),
        }),
        200,
      ],
    ];

    for (const [label, res, expectedStatus] of checks) {
      const text = await res.text();
      if (res.status !== expectedStatus) {
        throw new Error(`Smoke check failed for ${label}: got ${res.status}, expected ${expectedStatus}`);
      }
      console.log(`[OK] ${label} -> ${res.status} (${text.length} bytes)`);
    }
  } finally {
    await srv.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
