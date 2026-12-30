// Geeta AI — Privacy, Security, Schema Validation, Session Cookies & Allow-Listed Logging
// Implements PRIVACY_AND_SECURITY.md (PRV-01..07, SEC-01..04) & API_CONTRACT.md.
import {
  CONTRACT_VERSION,
  MAX_HISTORY_ITEM_CHARS,
  MAX_HISTORY_TURNS,
  MAX_MESSAGE_CHARS,
  MAX_RAW_BODY_BYTES,
  MAX_SEARCH_LIMIT,
  MAX_SEARCH_QUERY_CHARS,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  WORKER_VERSION,
} from "../shared/constants.js";
import type {
  AllowListedLogEntry,
  ApiErrorBody,
  ChatHistoryItem,
  ChatRequest,
  ErrorCode,
  FeedbackRating,
  FeedbackReason,
  FeedbackRequest,
  LangCode,
  RequestLang,
  SafetyState,
  VerseSearchRequest,
  VoiceId,
} from "../shared/types.js";
import { makeNotAssessedSupportLink, makeStandardSupportLink } from "../safety/resources.js";

const ALLOWED_LANGS = new Set<RequestLang>(["auto", "en", "hi", "hinglish"]);
const ALLOWED_FEEDBACK_LANGS = new Set<LangCode>(["en", "hi", "hinglish"]);
const ALLOWED_RATINGS = new Set<FeedbackRating>(["helpful", "not_helpful"]);
const ALLOWED_REASONS = new Set<FeedbackReason>([
  "wrong_verse", "unclear", "not_relevant", "tone", "language", "other",
]);

/** Strict security headers; NO CORS headers are ever sent (SEC-04). */
export function applySecurityHeaders(headers: Headers, requestId: string, cacheControl = "no-store"): void {
  headers.set("X-Request-Id", requestId);
  headers.set("Cache-Control", cacheControl);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://challenges.cloudflare.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
  );
  // Ensure no CORS headers leak
  headers.delete("Access-Control-Allow-Origin");
  headers.delete("Access-Control-Allow-Credentials");
}

export function generateRequestId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return "r_" + [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Verify same-origin for state-changing POST requests (SEC-04, API_CONTRACT.md). */
export function checkSameOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  if (!origin) return true; // Same-origin non-browser / test clients without Origin header
  try {
    const reqUrl = new URL(request.url);
    const origUrl = new URL(origin);
    return reqUrl.origin === origUrl.origin;
  } catch {
    return false;
  }
}

export function checkJsonContentType(request: Request): boolean {
  const [type = ""] = (request.headers.get("Content-Type") ?? "").split(";");
  return type.trim().toLowerCase() === "application/json";
}

/** Read raw request body enforcing MAX_RAW_BODY_BYTES BEFORE JSON parsing (API_CONTRACT.md). */
export async function readBoundedRawBody(
  request: Request,
  maxBytes = MAX_RAW_BODY_BYTES
): Promise<{ ok: true; text: string; bytes: number } | { ok: false; code: "PAYLOAD_TOO_LARGE" | "INVALID_INPUT" }> {
  const contentLength = request.headers.get("Content-Length");
  if (contentLength) {
    const parsedLen = Number(contentLength);
    if (Number.isFinite(parsedLen) && parsedLen > maxBytes) {
      return { ok: false, code: "PAYLOAD_TOO_LARGE" };
    }
  }

  const reader = request.body?.getReader();
  if (!reader) {
    const buf = await request.arrayBuffer();
    if (buf.byteLength > maxBytes) return { ok: false, code: "PAYLOAD_TOO_LARGE" };
    return { ok: true, text: new TextDecoder("utf-8").decode(buf), bytes: buf.byteLength };
  }

  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel().catch(() => {});
          return { ok: false, code: "PAYLOAD_TOO_LARGE" };
        }
        chunks.push(value);
      }
    }
  } catch {
    return { ok: false, code: "INVALID_INPUT" };
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.byteLength;
  }
  return { ok: true, text: new TextDecoder("utf-8").decode(merged), bytes: total };
}

function hasUnknownKeys(obj: Record<string, unknown>, allowed: Set<string>): boolean {
  for (const k of Object.keys(obj)) {
    if (!allowed.has(k)) return true;
  }
  return false;
}

export function validateChatRequest(raw: unknown): { ok: true; value: ChatRequest } | { ok: false; reason: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, reason: "Request body must be a JSON object." };
  }
  const obj = raw as Record<string, unknown>;
  const allowed = new Set(["v", "message", "lang", "voice", "history", "turnstile_token"]);
  if (hasUnknownKeys(obj, allowed)) {
    return { ok: false, reason: "Unknown field in request." };
  }
  if (obj.v !== CONTRACT_VERSION) {
    return { ok: false, reason: "Unsupported contract version." };
  }
  if (typeof obj.message !== "string") {
    return { ok: false, reason: "Message must be a string." };
  }
  const trimmed = obj.message.trim();
  if (trimmed.length === 0 || obj.message.length > MAX_MESSAGE_CHARS) {
    return { ok: false, reason: "Message length out of bounds." };
  }
  const lang = (obj.lang ?? "auto") as RequestLang;
  if (typeof lang !== "string" || !ALLOWED_LANGS.has(lang)) {
    return { ok: false, reason: "Invalid language option." };
  }

  // Older pages send no voice and keep the plain guide.
  const voice = (obj.voice ?? "plain") as VoiceId;
  if (voice !== "krishna" && voice !== "plain") {
    return { ok: false, reason: "Invalid voice option." };
  }

  let history: ChatHistoryItem[] = [];
  if (obj.history !== undefined) {
    if (!Array.isArray(obj.history) || obj.history.length > MAX_HISTORY_TURNS) {
      return { ok: false, reason: "Invalid history array." };
    }
    const itemKeys = new Set(["role", "text"]);
    for (const item of obj.history) {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return { ok: false, reason: "Invalid history item." };
      }
      const rec = item as Record<string, unknown>;
      if (hasUnknownKeys(rec, itemKeys)) {
        return { ok: false, reason: "Unknown field in history item." };
      }
      if (rec.role !== "user" && rec.role !== "assistant") {
        return { ok: false, reason: "Invalid history role." };
      }
      if (typeof rec.text !== "string" || rec.text.length > MAX_HISTORY_ITEM_CHARS) {
        return { ok: false, reason: "Invalid history text." };
      }
      history.push({ role: rec.role, text: rec.text });
    }
  }

  if (obj.turnstile_token !== undefined && typeof obj.turnstile_token !== "string") {
    return { ok: false, reason: "Invalid verification token." };
  }

  return {
    ok: true,
    value: {
      v: 1,
      message: obj.message,
      lang,
      voice,
      history,
      turnstile_token: obj.turnstile_token as string | undefined,
    },
  };
}

export function validateSearchRequest(
  raw: unknown
): { ok: true; value: VerseSearchRequest } | { ok: false; reason: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, reason: "Request body must be a JSON object." };
  }
  const obj = raw as Record<string, unknown>;
  if (hasUnknownKeys(obj, new Set(["v", "q", "limit"]))) {
    return { ok: false, reason: "Unknown field in search request." };
  }
  if (obj.v !== CONTRACT_VERSION) return { ok: false, reason: "Unsupported contract version." };
  if (typeof obj.q !== "string" || obj.q.trim().length === 0 || obj.q.length > MAX_SEARCH_QUERY_CHARS) {
    return { ok: false, reason: "Search query out of bounds." };
  }
  let limit = 10;
  if (obj.limit !== undefined) {
    if (typeof obj.limit !== "number" || !Number.isInteger(obj.limit) || obj.limit < 1 || obj.limit > MAX_SEARCH_LIMIT) {
      return { ok: false, reason: "Search limit out of bounds." };
    }
    limit = obj.limit;
  }
  return { ok: true, value: { v: 1, q: obj.q, limit } };
}

/** Only a verse ID and the language. No text can get in (PRV-06). */
export function validateHindiReport(raw: unknown): { ok: true; verseId: string } | { ok: false } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false };
  const obj = raw as Record<string, unknown>;
  if (hasUnknownKeys(obj, new Set(["v", "verse_id", "lang"]))) return { ok: false };
  if (obj.v !== CONTRACT_VERSION || obj.lang !== "hi") return { ok: false };
  if (typeof obj.verse_id !== "string" || !/^[A-Z0-9-]{1,16}$/.test(obj.verse_id)) return { ok: false };
  return { ok: true, verseId: obj.verse_id };
}

export function validateFeedbackRequest(
  raw: unknown
): { ok: true; value: FeedbackRequest } | { ok: false; reason: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, reason: "Request body must be a JSON object." };
  }
  const obj = raw as Record<string, unknown>;
  if (hasUnknownKeys(obj, new Set(["v", "rating", "reason", "lang", "corpus_version", "model_version"]))) {
    return { ok: false, reason: "Unknown field in feedback." };
  }
  if (obj.v !== CONTRACT_VERSION) return { ok: false, reason: "Unsupported contract version." };
  if (typeof obj.rating !== "string" || !ALLOWED_RATINGS.has(obj.rating as FeedbackRating)) {
    return { ok: false, reason: "Invalid rating." };
  }
  if (obj.reason !== undefined && (typeof obj.reason !== "string" || !ALLOWED_REASONS.has(obj.reason as FeedbackReason))) {
    return { ok: false, reason: "Invalid feedback reason." };
  }
  if (typeof obj.lang !== "string" || !ALLOWED_FEEDBACK_LANGS.has(obj.lang as LangCode)) {
    return { ok: false, reason: "Invalid language." };
  }
  if (typeof obj.corpus_version !== "string" || obj.corpus_version.length === 0 || obj.corpus_version.length > 64) {
    return { ok: false, reason: "Invalid corpus_version." };
  }
  if (typeof obj.model_version !== "string" || obj.model_version.length === 0 || obj.model_version.length > 128) {
    return { ok: false, reason: "Invalid model_version." };
  }
  return {
    ok: true,
    value: {
      v: 1,
      rating: obj.rating as FeedbackRating,
      reason: obj.reason as FeedbackReason | undefined,
      lang: obj.lang as LangCode,
      corpus_version: obj.corpus_version,
      model_version: obj.model_version,
    },
  };
}

// Signed __Host-geeta_sid session cookie using Web Crypto HMAC-SHA256
export async function hmacSign(payload: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function createSignedSession(secret: string, nowSec = Math.floor(Date.now() / 1000)): Promise<{
  sessionId: string;
  cookieHeader: string;
}> {
  const rawBytes = new Uint8Array(16);
  crypto.getRandomValues(rawBytes);
  const sessionId = [...rawBytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  const exp = nowSec + SESSION_TTL_SECONDS;
  const payload = `${sessionId}.${exp}`;
  const sig = await hmacSign(payload, secret);
  const value = `${payload}.${sig}`;
  const cookieHeader = `${SESSION_COOKIE_NAME}=${value}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_SECONDS}`;
  return { sessionId, cookieHeader };
}

export async function verifySessionCookie(
  request: Request,
  secret: string,
  nowSec = Math.floor(Date.now() / 1000)
): Promise<string | null> {
  const cookieHeader = request.headers.get("Cookie");
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(";").map((c) => c.trim());
  const prefix = `${SESSION_COOKIE_NAME}=`;
  const match = cookies.find((c) => c.startsWith(prefix));
  if (!match) return null;

  const token = match.slice(prefix.length);
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [sessionId, expStr, sig] = parts;
  if (!sessionId || !expStr || !sig) return null;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < nowSec) return null;

  const expected = await hmacSign(`${sessionId}.${expStr}`, secret);
  if (sig.length !== expected.length) return null;
  // Constant-time comparison
  let diff = 0;
  for (let i = 0; i < sig.length; i++) {
    diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0 ? sessionId : null;
}

export async function hashSessionId(sessionId: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sessionId));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function clearSessionCookieHeader(): string {
  return `${SESSION_COOKIE_NAME}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
}

/** Build a standardized JSON error response without ever echoing user input or database internals. */
export function jsonErrorResponse(params: {
  status: number;
  code: ErrorCode;
  message: string;
  requestId: string;
  retry_after_s?: number;
  resets_at?: string;
  includeChatSafety?: { safety: SafetyState; lang?: LangCode };
}): Response {
  const body: ApiErrorBody = {
    error: {
      code: params.code,
      message: params.message,
      ...(params.retry_after_s !== undefined ? { retry_after_s: params.retry_after_s } : {}),
      ...(params.resets_at !== undefined ? { resets_at: params.resets_at } : {}),
    },
  };
  if (params.includeChatSafety) {
    body.safety = params.includeChatSafety.safety;
    body.support =
      params.includeChatSafety.safety === "SAFETY_UNAVAILABLE"
        ? makeNotAssessedSupportLink(params.includeChatSafety.lang ?? "en")
        : makeStandardSupportLink(params.includeChatSafety.lang ?? "en");
  }
  const headers = new Headers({ "Content-Type": "application/json; charset=utf-8" });
  applySecurityHeaders(headers, params.requestId, "no-store");
  return new Response(JSON.stringify(body), { status: params.status, headers });
}

/**
 * Allow-listed structured logger (PRV-01 / ADR-019).
 * Strips any non-allow-listed field so user text, queries, history, or DB errors can never enter logs.
 */
export interface LoggerSink {
  emit(entry: AllowListedLogEntry): void;
}

export class MemoryLoggerSink implements LoggerSink {
  public readonly entries: AllowListedLogEntry[] = [];
  emit(entry: AllowListedLogEntry): void {
    this.entries.push(entry);
  }
}

export function logAllowListed(sink: LoggerSink | undefined, entry: Omit<AllowListedLogEntry, "worker_version">): void {
  const safe: AllowListedLogEntry = {
    route: entry.route,
    method: entry.method,
    status: entry.status,
    ...(entry.error_code ? { error_code: entry.error_code } : {}),
    ...(entry.safety_state ? { safety_state: entry.safety_state } : {}),
    stage_durations_ms: entry.stage_durations_ms,
    ...(entry.request_bytes !== undefined ? { request_bytes: entry.request_bytes } : {}),
    ...(entry.response_bytes !== undefined ? { response_bytes: entry.response_bytes } : {}),
    ...(entry.provider_error_code ? { provider_error_code: entry.provider_error_code } : {}),
    worker_version: WORKER_VERSION,
  };
  if (sink) {
    sink.emit(safe);
  }
}
