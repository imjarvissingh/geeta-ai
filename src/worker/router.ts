import { restlessMind } from "../data/restless-mind.js";
// Geeta AI — Main Worker HTTP Router (API_CONTRACT.md v1)
import { CONTRACT_VERSION, SESSION_FEEDBACK_PER_HOUR } from "../shared/constants.js";
import { currentHourWindowStart, utcDayString } from "../data/ops-repo.js";
import { isModelCostBoundable } from "../ai/pricing.js";
import { searchVerses } from "../retrieval/verse-search.js";
import {
  applySecurityHeaders,
  checkJsonContentType,
  checkSameOrigin,
  clearSessionCookieHeader,
  generateRequestId,
  hashSessionId,
  jsonErrorResponse,
  logAllowListed,
  readBoundedRawBody,
  validateFeedbackRequest,
  validateHindiReport,
  validateSearchRequest,
  verifySessionCookie,
} from "./security.js";
import { handleChatRequest, type ChatRuntimeDeps } from "./chat-orchestrator.js";
import { ChatTally, failureRoute } from "./chat-tally.js";
import type { HealthRepository } from "../data/health-repo.js";

export interface RouterDeps extends ChatRuntimeDeps {
  serveStatic?: (request: Request) => Promise<Response | null>;
  /** Daily totals and failure codes (ADR-025). Left out, nothing is counted. */
  health?: HealthRepository;
}

/** Route the request, then count how it ended. An unexpected error becomes a plain 503 and a code. */

export async function routeRequest(request: Request, deps: RouterDeps): Promise<Response> {
  const path = new URL(request.url).pathname;
  const tally = deps.health ? new ChatTally(deps.health, deps.nowMs ?? Date.now, deps.waitUntil) : undefined;
  let res: Response;
  let code: string | undefined;
  try {
    res = await handleRoute(request, tally ? { ...deps, tally } : deps);
    // Error bodies are ours and hold a fixed code. Nothing else is read.
    if (tally && res.status >= 400 && path.startsWith("/api/")) {
      code = ((await res.clone().json().catch(() => null)) as { error?: { code?: string } } | null)?.error?.code;
    }
  } catch {
    code = "UNHANDLED";
    res = jsonErrorResponse({
      status: 503,
      code: "UNAVAILABLE",
      message: "Service is temporarily unavailable.",
      requestId: generateRequestId(),
      ...(path === "/api/chat" ? { includeChatSafety: { safety: "SAFETY_UNAVAILABLE" as const } } : {}),
    });
  }
  if (tally && !tally.streaming) {
    if (path === "/api/chat" && request.method === "POST") await tally.finishWhole(res.status, code);
    else if (res.status >= 500) await tally.otherFailure(failureRoute(path), code ?? "UNAVAILABLE");
  }
  return res;
}

async function handleRoute(request: Request, deps: RouterDeps): Promise<Response> {
  const requestId = generateRequestId();
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();

  // Reject any query text on /api/verses/search via GET with 404 and NO redirect (PRV-01, EVAL-189)
  if (path === "/api/verses/search" && method === "GET") {
    logAllowListed(deps.logger, {
      route: "/api/verses/search",
      method: "GET",
      status: 404,
      stage_durations_ms: {},
    });
    return jsonErrorResponse({
      status: 404,
      code: "INVALID_INPUT",
      message: "Not found.",
      requestId,
    });
  }

  // GET /api/health — no inference, no versions, no counts, no account details (API_CONTRACT.md)
  if (path === "/api/health" && method === "GET") {
    const boundable = isModelCostBoundable(deps.pricingConfig);
    let corpusOk = true;
    try {
      const meta = await deps.corpus.getMeta();
      corpusOk = Boolean(meta);
    } catch {
      corpusOk = false;
    }
    let opsOk = true;
    let answering = false;
    try {
      answering = await deps.ops.canAnswer();
    } catch {
      opsOk = false;
    }

    const headers = new Headers({ "Content-Type": "application/json; charset=utf-8" });
    applySecurityHeaders(headers, requestId, "no-store");
    logAllowListed(deps.logger, {
      route: "/api/health",
      method: "GET",
      status: 200,
      stage_durations_ms: {},
    });
    return new Response(
      JSON.stringify({
        v: CONTRACT_VERSION,
        status: corpusOk && opsOk ? "ok" : "degraded",
        chat: corpusOk && answering && boundable.ok && deps.chatConfigured !== false ? "available" : "paused",
      }),
      { status: 200, headers }
    );
  }

  // State-changing API routes require matching Origin & JSON Content-Type (SEC-04)
  if (method === "POST" && path.startsWith("/api/")) {
    if (!checkSameOrigin(request)) {
      return jsonErrorResponse({
        status: 403,
        code: "INVALID_INPUT",
        message: "Origin mismatch.",
        requestId,
      });
    }
    if (path !== "/api/session/clear" && !checkJsonContentType(request)) {
      return jsonErrorResponse({
        status: 400,
        code: "INVALID_INPUT",
        message: "Content-Type must be application/json.",
        requestId,
      });
    }
  }

  // POST /api/chat
  if (path === "/api/chat" && method === "POST") {
    return handleChatRequest(request, requestId, deps);
  }

  // POST /api/session/clear — clears __Host-geeta_sid cookie in one action (UX_SPEC.md)
  if (path === "/api/session/clear" && method === "POST") {
    const headers = new Headers();
    applySecurityHeaders(headers, requestId, "no-store");
    headers.append("Set-Cookie", clearSessionCookieHeader());
    return new Response(null, { status: 204, headers });
  }

  // POST /api/verses/search — private keyword & reference search without inference (PRV-01)
  if (path === "/api/verses/search" && method === "POST") {
    const raw = await readBoundedRawBody(request);
    if (!raw.ok) {
      return jsonErrorResponse({
        status: raw.code === "PAYLOAD_TOO_LARGE" ? 413 : 400,
        code: raw.code,
        message: "Invalid search request.",
        requestId,
      });
    }
    let body: unknown;
    try {
      body = JSON.parse(raw.text);
    } catch {
      return jsonErrorResponse({
        status: 400,
        code: "INVALID_INPUT",
        message: "Invalid JSON.",
        requestId,
      });
    }
    const val = validateSearchRequest(body);
    if (!val.ok) {
      return jsonErrorResponse({
        status: 400,
        code: "INVALID_INPUT",
        message: "Invalid search query.",
        requestId,
      });
    }
    try {
      const meta = await deps.corpus.getMeta();
      if (!meta) throw new Error("NO_CORPUS");
      const hits = await searchVerses(deps.corpus, val.value.q, val.value.limit ?? 10);
      const headers = new Headers({ "Content-Type": "application/json; charset=utf-8" });
      applySecurityHeaders(headers, requestId, "no-store");
      logAllowListed(deps.logger, {
        route: "/api/verses/search",
        method: "POST",
        status: 200,
        stage_durations_ms: {},
        request_bytes: raw.bytes,
      });
      return new Response(
        JSON.stringify({
          v: CONTRACT_VERSION,
          corpus_version: meta.corpus_version,
          results: hits.map((h) => ({
            verse_id: h.verse_id,
            ref: h.ref,
            scheme: h.scheme,
            speaker: h.speaker,
            snippet: h.snippet,
            attribution: h.attribution,
          })),
        }),
        { status: 200, headers }
      );
    } catch {
      return jsonErrorResponse({
        status: 503,
        code: "UNAVAILABLE",
        message: "Search is temporarily unavailable.",
        requestId,
      });
    }
  }

  // POST /api/verses/report — "This Hindi looks wrong". Needs no session and stores nothing about the person.
  if (path === "/api/verses/report" && method === "POST") {
    if (deps.checkAddressLimit && !(await deps.checkAddressLimit(request, "report"))) {
      return jsonErrorResponse({
        status: 429,
        code: "RATE_LIMITED",
        message: "Too many reports. Try again in a minute.",
        retry_after_s: 60,
        requestId,
      });
    }
    const raw = await readBoundedRawBody(request);
    if (!raw.ok && raw.code === "PAYLOAD_TOO_LARGE") {
      return jsonErrorResponse({ status: 413, code: raw.code, message: "Invalid report.", requestId });
    }
    let body: unknown;
    try {
      body = raw.ok ? JSON.parse(raw.text) : undefined;
    } catch {
      body = undefined;
    }
    const report = validateHindiReport(body);
    try {
      if (!report.ok || !(await deps.corpus.loadBundle(report.verseId))) {
        return jsonErrorResponse({ status: 400, code: "INVALID_INPUT", message: "Invalid report.", requestId });
      }
      await deps.ops.recordHindiReport(utcDayString((deps.nowMs ?? Date.now)()), report.verseId);
      const headers = new Headers();
      applySecurityHeaders(headers, requestId, "no-store");
      return new Response(null, { status: 204, headers });
    } catch {
      return jsonErrorResponse({
        status: 503,
        code: "UNAVAILABLE",
        message: "The report could not be saved.",
        requestId,
      });
    }
  }

  if (method === "GET" && path === "/api/browse/paths/restless-mind") {
    const meta = await deps.corpus.getMeta();
    if (!meta) throw new Error("NO_CORPUS");
    const steps = await restlessMind(deps.corpus);
    const headers = new Headers({ "Content-Type": "application/json; charset=utf-8" });
    applySecurityHeaders(headers, requestId, "public, max-age=3600");
    return new Response(JSON.stringify({
      v: CONTRACT_VERSION, corpus_version: meta.corpus_version,
      id: "restless-mind", scholar_review: "pending", steps,
    }), { headers });
  }

  // GET /api/verses/:chapter/:verse
  const verseMatch = path.match(/^\/api\/verses\/(\d+)\/(\d+)$/);
  if (verseMatch && method === "GET") {
    const ch = Number(verseMatch[1]);
    const vs = Number(verseMatch[2]);
    const edition = url.searchParams.get("edition") ?? undefined;
    if (!Number.isInteger(ch) || !Number.isInteger(vs) || ch < 1 || ch > 18 || vs < 1 || vs > 100) {
      return jsonErrorResponse({
        status: 400,
        code: "INVALID_INPUT",
        message: "Invalid chapter or verse number.",
        requestId,
      });
    }
    try {
      const meta = await deps.corpus.getMeta();
      if (!meta) throw new Error("NO_CORPUS");
      // The edition goes into the cache tag, so only a real one may get that far.
      if (edition !== undefined && !(await deps.corpus.hasEdition(edition))) {
        return jsonErrorResponse({ status: 400, code: "INVALID_INPUT", message: "No such edition.", requestId });
      }
      const resolved = await deps.corpus.resolveVerse(ch, vs, edition);
      if (!resolved) {
        return jsonErrorResponse({
          status: 404,
          code: "VERSE_NOT_FOUND",
          message: "No such reference in any approved edition.",
          requestId,
        });
      }
      const etag = `"v1-${meta.corpus_version}-${ch}-${vs}-${edition ?? "default"}"`;
      const headers = new Headers({
        "Content-Type": "application/json; charset=utf-8",
        ETag: etag,
      });
      applySecurityHeaders(headers, requestId, "public, max-age=3600");
      return new Response(
        JSON.stringify({
          v: CONTRACT_VERSION,
          corpus_version: meta.corpus_version,
          primary: resolved.primary,
          alternatives: resolved.alternatives,
          ...(resolved.ambiguity ? { ambiguity: resolved.ambiguity } : {}),
        }),
        { status: 200, headers }
      );
    } catch {
      return jsonErrorResponse({
        status: 503,
        code: "UNAVAILABLE",
        message: "Verse lookup is temporarily unavailable.",
        requestId,
      });
    }
  }

  // POST /api/feedback — enumerated values only, requires valid session cookie (PRV-06)
  if (path === "/api/feedback" && method === "POST") {
    const nowSec = Math.floor((deps.nowMs ?? Date.now)() / 1000);
    const sid = await verifySessionCookie(request, deps.sessionSecret, nowSec);
    if (!sid) {
      return jsonErrorResponse({
        status: 403,
        code: "VERIFICATION_REQUIRED",
        message: "A valid session is required to submit feedback.",
        requestId,
      });
    }
    const raw = await readBoundedRawBody(request);
    if (!raw.ok) {
      return jsonErrorResponse({
        status: raw.code === "PAYLOAD_TOO_LARGE" ? 413 : 400,
        code: raw.code,
        message: "Invalid feedback payload.",
        requestId,
      });
    }
    let body: unknown;
    try {
      body = JSON.parse(raw.text);
    } catch {
      return jsonErrorResponse({
        status: 400,
        code: "INVALID_INPUT",
        message: "Invalid JSON.",
        requestId,
      });
    }
    const val = validateFeedbackRequest(body);
    if (!val.ok) {
      return jsonErrorResponse({
        status: 400,
        code: "INVALID_INPUT",
        message: "Invalid feedback fields.",
        requestId,
      });
    }
    try {
      // Counted beside the chat attempts, under a key of its own, so feedback never uses up a question.
      const windowStart = currentHourWindowStart(nowSec);
      const count = await deps.ops.recordSessionAttempt(
        `feedback:${await hashSessionId(sid)}`,
        windowStart,
        SESSION_FEEDBACK_PER_HOUR
      );
      if (!count.allowed) {
        return jsonErrorResponse({
          status: 429,
          code: "RATE_LIMITED",
          message: "Feedback limit reached for this hour.",
          retry_after_s: Math.max(1, windowStart + 3600 - nowSec),
          requestId,
        });
      }
      // The versions come from the server. The ones a page sends can be old or made up, so they are only checked for shape.
      const meta = await deps.corpus.getMeta();
      await deps.ops.recordFeedback(utcDayString((deps.nowMs ?? Date.now)()), {
        ...val.value,
        corpus_version: meta?.corpus_version ?? "unknown",
        model_version: deps.pricingConfig.modelVersion,
      });
      const headers = new Headers();
      applySecurityHeaders(headers, requestId, "no-store");
      return new Response(null, { status: 204, headers });
    } catch {
      return jsonErrorResponse({
        status: 503,
        code: "UNAVAILABLE",
        message: "Feedback could not be recorded.",
        requestId,
      });
    }
  }

  // Read-only browse endpoints for the Verse Browser & Knowledge Graph Explorer
  if (path === "/api/browse/chapters" && method === "GET") {
    try {
      const meta = await deps.corpus.getMeta();
      const chapters = await deps.corpus.listChapters();
      const headers = new Headers({ "Content-Type": "application/json; charset=utf-8" });
      applySecurityHeaders(headers, requestId, "public, max-age=3600");
      return new Response(
        JSON.stringify({ v: CONTRACT_VERSION, corpus_version: meta?.corpus_version ?? "unknown", chapters }),
        { status: 200, headers }
      );
    } catch {
      return jsonErrorResponse({ status: 503, code: "UNAVAILABLE", message: "Browse unavailable.", requestId });
    }
  }

  const chMatch = path.match(/^\/api\/browse\/chapters\/(\d+)$/);
  if (chMatch && method === "GET") {
    const ch = Number(chMatch[1]);
    if (!Number.isInteger(ch) || ch < 1 || ch > 18) {
      return jsonErrorResponse({ status: 400, code: "INVALID_INPUT", message: "Invalid chapter.", requestId });
    }
    try {
      const meta = await deps.corpus.getMeta();
      const verses = await deps.corpus.listChapterVerses(ch);
      const headers = new Headers({ "Content-Type": "application/json; charset=utf-8" });
      applySecurityHeaders(headers, requestId, "public, max-age=3600");
      return new Response(
        JSON.stringify({ v: CONTRACT_VERSION, corpus_version: meta?.corpus_version ?? "unknown", chapter: ch, verses }),
        { status: 200, headers }
      );
    } catch {
      return jsonErrorResponse({ status: 503, code: "UNAVAILABLE", message: "Browse unavailable.", requestId });
    }
  }

  if (path === "/api/browse/concepts" && method === "GET") {
    try {
      const meta = await deps.corpus.getMeta();
      const concepts = await deps.corpus.listConcepts();
      const headers = new Headers({ "Content-Type": "application/json; charset=utf-8" });
      applySecurityHeaders(headers, requestId, "public, max-age=3600");
      return new Response(
        JSON.stringify({ v: CONTRACT_VERSION, corpus_version: meta?.corpus_version ?? "unknown", concepts }),
        { status: 200, headers }
      );
    } catch {
      return jsonErrorResponse({ status: 503, code: "UNAVAILABLE", message: "Concepts unavailable.", requestId });
    }
  }

  // Static assets fallback (app shell & /support page)
  if (deps.serveStatic) {
    const asset = await deps.serveStatic(request);
    if (asset) {
      const headers = new Headers(asset.headers);
      applySecurityHeaders(headers, requestId, headers.get("Cache-Control") ?? "public, max-age=300");
      return new Response(asset.body, { status: asset.status, headers });
    }
  }

  return jsonErrorResponse({
    status: 404,
    code: "INVALID_INPUT",
    message: "Not found.",
    requestId,
  });
}
