// Entry point of the shared test copy only (test-copy/README.md). The live app never uses this file.
// It wraps the app: no search engine may list the copy, and chat stays shut until TEST_CHAT is "on".
import app, { type WorkerEnv } from "../src/worker/index.js";
import { generateRequestId, jsonErrorResponse } from "../src/worker/security.js";

export default {
  async fetch(request: Request, env: WorkerEnv & { TEST_CHAT?: string }, ctx: ExecutionContext): Promise<Response> {
    const path = new URL(request.url).pathname;
    const res =
      path === "/api/chat" && env.TEST_CHAT !== "on"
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
