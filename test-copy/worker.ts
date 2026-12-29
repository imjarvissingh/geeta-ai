// Entry point of the shared test copy only (test-copy/README.md). The live app never uses this file.
// It wraps the app: no search engine may list the copy, and chat stays shut until TEST_CHAT is "on".
import app, { type WorkerEnv } from "../src/worker/index.js";
import { generateRequestId, jsonErrorResponse } from "../src/worker/security.js";

interface TestEnv extends WorkerEnv {
  TEST_CHAT?: string;
  /** Set only while an update runs: the pushed commit whose built files /load may collect (deploy.js). */
  LOAD_COMMIT?: string;
}

const REPO = "https://raw.githubusercontent.com/imjarvissingh/geeta-ai/";

/** Copies the built files of one fixed commit of this public repository into the test operations database. */
async function collect(env: TestEnv, commit: string): Promise<Response> {
  const get = async (path: string): Promise<string> => {
    const res = await fetch(`${REPO}${commit}/test-copy/built/${path}`);
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    const body = await res.text();
    await env.OPS_DB.prepare("INSERT OR REPLACE INTO _files (path, body) VALUES (?, ?)").bind(path, body).run();
    return body;
  };
  await env.OPS_DB.prepare("CREATE TABLE IF NOT EXISTS _files (path TEXT PRIMARY KEY, body TEXT NOT NULL)").run();
  const list = JSON.parse(await get("files.json")) as { path: string }[];
  for (const { path } of list) await get(path);
  return new Response(`Collected ${list.length} files.`, { headers: { "Cache-Control": "no-store" } });
}

/**
 * The app asks for /support.html, which Cloudflare's asset server redirects to /support, and the app then
 * answers "Not found" on the helpline page. Asking for /support works. The app itself needs the same repair.
 */
function cleanAddress(req: Request): Request {
  const url = new URL(req.url);
  return url.pathname === "/support.html" ? new Request(new URL("/support", url), req) : req;
}

export default {
  async fetch(request: Request, env: TestEnv, ctx: ExecutionContext): Promise<Response> {
    const path = new URL(request.url).pathname;
    const res =
      path === "/load" && env.LOAD_COMMIT
        ? await collect(env, env.LOAD_COMMIT)
        : path === "/api/chat" && env.TEST_CHAT !== "on"
        ? jsonErrorResponse({
            status: 503,
            code: "UNAVAILABLE",
            message: "AI chat is switched off on this test version.",
            requestId: generateRequestId(),
            includeChatSafety: { safety: "SAFETY_UNAVAILABLE" },
          })
        : await app.fetch(request, { ...env, ASSETS: env.ASSETS && { fetch: (req) => env.ASSETS!.fetch(cleanAddress(req)) } }, ctx);
    const headers = new Headers(res.headers);
    headers.set("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet");
    return new Response(res.body, { status: res.status, headers });
  },
  // Only runs if a schedule is added. With no ALERT_EMAIL binding it cannot send mail.
  scheduled: app.scheduled,
};
