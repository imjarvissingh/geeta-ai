// Entry point of the shared test copy only (test-copy/README.md). The live app never uses this file.
// It wraps the app: no search engine may list the copy, and chat stays shut until TEST_CHAT is "on".
import app, { type WorkerEnv } from "../src/worker/index.js";
import { generateRequestId, jsonErrorResponse } from "../src/worker/security.js";

interface TestEnv extends WorkerEnv {
  TEST_CHAT?: string;
  /** Set only while an update runs: the pushed commit whose built files /api/load may collect (deploy.js). */
  LOAD_COMMIT?: string;
}

const REPO = "https://raw.githubusercontent.com/imjarvissingh/geeta-ai/";

/** Copies the built files of one fixed commit of this public repository into the test operations database. */
async function collect(env: TestEnv, commit: string, from: number): Promise<Response> {
  const get = async (path: string): Promise<string> => {
    const res = await fetch(`${REPO}${commit}/test-copy/built/${path}`);
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    const body = await res.text();
    await env.OPS_DB.prepare("INSERT OR REPLACE INTO _files (path, body) VALUES (?, ?)").bind(path, body).run();
    return body;
  };
  await env.OPS_DB.prepare("CREATE TABLE IF NOT EXISTS _files (path TEXT PRIMARY KEY, body TEXT NOT NULL)").run();
  const list = JSON.parse(await get("files.json")) as { path: string }[];
  // The free plan allows 50 fetches in one go, so a long list takes several visits: /api/load, /api/load?from=20, and so on.
  // It sits under /api/ because the page's service worker leaves only that alone.
  const some = list.slice(from, from + 20);
  for (const { path } of some) await get(path);
  const next = from + some.length;
  return new Response(next < list.length ? `Next: /api/load?from=${next}` : `Collected ${list.length} files.`, { headers: { "Cache-Control": "no-store" } });
}

export default {
  async fetch(request: Request, env: TestEnv, ctx: ExecutionContext): Promise<Response> {
    const path = new URL(request.url).pathname;
    const res =
      path === "/api/load" && env.LOAD_COMMIT
        ? await collect(env, env.LOAD_COMMIT, Number(new URL(request.url).searchParams.get("from") ?? "0"))
        : path === "/api/chat" && env.TEST_CHAT !== "on"
        ? jsonErrorResponse({
            status: 503,
            code: "UNAVAILABLE",
            message: "AI chat is switched off on this test version.",
            requestId: generateRequestId(),
            includeChatSafety: { safety: "SAFETY_UNAVAILABLE" },
          })
        : await app.fetch(request, env, ctx);
    const headers = new Headers(res.headers);
    headers.set("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet");
    return new Response(res.body, { status: res.status, headers });
  },
  // Only runs if a schedule is added. With no ALERT_EMAIL binding it cannot send mail.
  scheduled: app.scheduled,
};
