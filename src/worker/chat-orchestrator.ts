// Geeta AI — /api/chat 12-Step Orchestrator & SSE Streamer (API_CONTRACT.md)
import {
  ADDRESS_ANSWERS_SHARE,
  ADDRESS_MESSAGES_PER_DAY,
  ADDRESS_MESSAGES_SHARE,
  AI_LABEL,
  CONTRACT_VERSION,
  DEFAULT_GUIDED_POOL_MILLI,
  DEFAULT_SAFETY_POOL_MILLI,
  HEARTBEAT_INTERVAL_MS,
  MIN_REMAINING_FOR_GENERATION_MS,
  PROVISIONAL_RATES,
  SESSION_ATTEMPTS_PER_HOUR,
  SESSION_TURNS_PER_HOUR,
  SETTLEMENT_RESERVE_MS,
  STAGE_CEILINGS_MS,
  TOTAL_REQUEST_DEADLINE_MS,
} from "../shared/constants.js";
import type {
  BudgetPool,
  ChatRequest,
  ErrorCode,
  LangCode,
  ProviderUsage,
  SafetyState,
  VoiceId,
  VoiceStepAside,
  WarningCode,
} from "../shared/types.js";
import { detectLanguage, sanitizeControlChars } from "../shared/language.js";
import { FIXED_REPLIES, NOTICES, noticeWords, type NoticeName } from "../shared/notices.js";
import { parseVerseReference } from "../shared/references.js";
import { formatSseEvent } from "../shared/sse-client.js";
import {
  isImmediateSupportLevel,
  moreCautiousLevel,
  runDeterministicSafetyScreen,
} from "../safety/deterministic.js";
import {
  DE_ADDICTION_SUPPORT_RESOURCES,
  getSupportMessage,
  makeNotAssessedSupportLink,
  makeStandardSupportLink,
  VERIFIED_SUPPORT_RESOURCES,
} from "../safety/resources.js";
import type { CorpusRepository } from "../data/corpus-repo.js";
import {
  currentHourWindowStart,
  OperationsRepository,
  utcDayString,
} from "../data/ops-repo.js";
import type { VectorIndexPort } from "../retrieval/vector-port.js";
import { runHybridRetrieval } from "../retrieval/hybrid.js";
import { MATTERS, doubtGoodNews, readingOf, wantsDeAddictionLine, type Reading } from "../retrieval/matters.js";
import { ProviderHttpError, type AIProviderPort } from "../ai/provider-port.js";
import { withTimeLimits } from "../ai/time-limit.js";
import {
  isModelCostBoundable,
  priceChatCallMilli,
  priceMatterCallMilli,
  priceSearchEmbeddingMilli,
  priceGenerationCallMilli,
  priceSafetyCallMilli,
  priceStage1Milli,
  priceStage2GenerationAndValidationMilli,
  priceValidationCallMilli,
  type ModelPricingConfig,
} from "../ai/pricing.js";
import { doctorLine } from "../ai/doctor-line.js";
import { buildPlainMessages } from "../ai/plain-guide.js";
import { validateSegments } from "../ai/validator.js";
import { asksWhoIsAnswering, aboutAddiction, aboutExamTrouble, chooseVoice, examSituation, kindVerseFor, mayNotWantToLive, sensitiveTopic } from "../voice/policy.js";
import { isVoiceVerse } from "../voice/verses.js";
import { KRISHNA_VOICE_LABEL, PLAIN_VOICE_LABEL, STEP_ASIDE_MESSAGE } from "../voice/copy.js";
import { linesOn, pickVerse } from "../voice/counsel.js";
import { buildPickerMessages, situationsFor } from "../voice/picker.js";
import { writtenReply } from "../voice/reply.js";
import type { Situation } from "../voice/situations.js";
import { buildSorterMessages } from "../voice/sorter.js";
import {
  applySecurityHeaders,
  createSignedSession,
  hashSessionId,
  jsonErrorResponse,
  logAllowListed,
  readBoundedRawBody,
  validateChatRequest,
  verifySessionCookie,
  type LoggerSink,
} from "./security.js";
import type { ChatTally } from "./chat-tally.js";

/** Verse numbers of the last answers in this running copy, so that one verse does not come up again and again. */
const recentVerses: string[] = [];

/** Reasons for the voice to step aside that also say which verses fit, or that none does (retrieval/matters.ts). */
const KNOWN_READING: Record<string, Reading | undefined> = {
  addiction: readingOf("addiction"),
  low_mood: readingOf("low_mood"),
  bereavement: readingOf("bereaved"),
  decision: readingOf("hard_choice"),
};

const readingFor = (reason: VoiceStepAside | null): Reading | undefined => KNOWN_READING[reason ?? ""];

/** The reason that this message gives by itself. What was said before it, or a question about the text, says nothing about its verses. */
function aboutOwn(message: string, voice: VoiceId): VoiceStepAside | null {
  if (aboutAddiction(message)) return "addiction";
  return voice === "krishna" && !/\b(?:gita|geeta)\b|गीता/i.test(message) ? sensitiveTopic(message) : null;
}

/** `code` is why Cloudflare turned the check down, in its own fixed words. It holds nothing about the person. */
export type HumanCheck = { ok: true } | { ok: false; code: string };

export interface TurnstileVerifier {
  verify(token: string): Promise<HumanCheck>;
}

export class LocalMockTurnstileVerifier implements TurnstileVerifier {
  async verify(token: string): Promise<HumanCheck> {
    return token === "mock-valid-token" || token === "local-dev-turnstile-ok" ? { ok: true } : { ok: false, code: "INVALID_INPUT_RESPONSE" };
  }
}

export interface ChatRuntimeDeps {
  /** Tests bring their own list, so that one test does not change the verse of the next. */
  recentVerses?: string[];
  corpus: CorpusRepository;
  ops: OperationsRepository;
  ai: AIProviderPort;
  vectorIndex?: VectorIndexPort;
  turnstile: TurnstileVerifier;
  sessionSecret: string;
  pricingConfig: ModelPricingConfig;
  guidedCapMilli?: number;
  safetyCapMilli?: number;
  deadlineMs?: number;
  heartbeatMs?: number;
  /** A purpose has a count of its own, so using one thing never uses up another. Chat has none. */
  checkAddressLimit?: (request: Request, purpose?: string) => boolean | Promise<boolean>;
  /** A keyed code for this visitor's address that changes every day (ADR-029). Null when the address is not known. */
  dailyAddressCode?: (request: Request, dayUtc: string) => Promise<string | null>;
  /** False when the deployed Worker lacks a secret or binding. The instant helpline screen still runs. */
  chatConfigured?: boolean;
  logger?: LoggerSink;
  /** Counts how the request ended. Never given the message or the answer (ADR-025). */
  tally?: ChatTally;
  waitUntil?: (p: Promise<unknown>) => void;
  nowMs?: () => number;
}

/** Up to this many words, a reply to our own question is read together with the message it explains. */
const SHORT_REPLY_WORDS = 5;

function makeAbortWithTimeout(ms: number, parent?: AbortSignal): {
  signal: AbortSignal;
  cleanup: () => void;
} {
  const ctrl = new AbortController();
  const onParent = () => ctrl.abort();
  // A signal that has already fired never fires again, so a child made too late has to look (TRD-04).
  if (parent?.aborted) ctrl.abort();
  parent?.addEventListener("abort", onParent, { once: true });
  const timer = setTimeout(() => ctrl.abort(), Math.max(1, ms));
  return {
    signal: ctrl.signal,
    cleanup: () => {
      clearTimeout(timer);
      parent?.removeEventListener("abort", onParent);
    },
  };
}

/** What the search has to say, by its code. */
const SEARCH_NOTICES: Partial<Record<WarningCode, NoticeName>> = {
  LEXICAL_ONLY: "word_search",
  SINGLE_TRADITION: "one_tradition",
  NO_RELEVANT_VERSE: "no_verse",
};

function pausedMessage(code: ErrorCode): string {
  if (code === "BUSY") return "Many people are asking right now. You can try again in a few seconds.";
  // A dispute over what a call cost stays open until a person settles it, so no time is promised (CST-02).
  if (code === "UNAVAILABLE") return "AI answers are paused for now. You can still read and search every verse.";
  return "AI guidance is paused until 05:30 IST.";
}

export async function handleChatRequest(
  request: Request,
  requestId: string,
  givenDeps: ChatRuntimeDeps
): Promise<Response> {
  const deps: ChatRuntimeDeps = { ...givenDeps, ai: withTimeLimits(givenDeps.ai) };
  const startedAt = (deps.nowMs ?? Date.now)();
  const stages: Record<string, number> = {};
  const deadlineMs = deps.deadlineMs ?? TOTAL_REQUEST_DEADLINE_MS;
  const guidedCapMilli = deps.guidedCapMilli ?? DEFAULT_GUIDED_POOL_MILLI;
  const safetyCapMilli = deps.safetyCapMilli ?? DEFAULT_SAFETY_POOL_MILLI;

  // Step 1: Read at most 16,384 raw bytes, then validate schema. Refusal is State C.
  const rawRes = await readBoundedRawBody(request);
  if (!rawRes.ok) {
    const status = rawRes.code === "PAYLOAD_TOO_LARGE" ? 413 : 400;
    logAllowListed(deps.logger, {
      route: "/api/chat",
      method: "POST",
      status,
      error_code: rawRes.code,
      safety_state: "SAFETY_UNAVAILABLE",
      stage_durations_ms: stages,
    });
    return jsonErrorResponse({
      status,
      code: rawRes.code,
      message: rawRes.code === "PAYLOAD_TOO_LARGE" ? "Request body exceeds 16,384 bytes." : "Invalid request body.",
      requestId,
      includeChatSafety: { safety: "SAFETY_UNAVAILABLE" },
    });
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawRes.text);
  } catch {
    logAllowListed(deps.logger, {
      route: "/api/chat",
      method: "POST",
      status: 400,
      error_code: "INVALID_INPUT",
      safety_state: "SAFETY_UNAVAILABLE",
      stage_durations_ms: stages,
      request_bytes: rawRes.bytes,
    });
    return jsonErrorResponse({
      status: 400,
      code: "INVALID_INPUT",
      message: "Request body must be valid JSON.",
      requestId,
      includeChatSafety: { safety: "SAFETY_UNAVAILABLE" },
    });
  }

  const validated = validateChatRequest(parsedJson);
  if (!validated.ok) {
    logAllowListed(deps.logger, {
      route: "/api/chat",
      method: "POST",
      status: 400,
      error_code: "INVALID_INPUT",
      safety_state: "SAFETY_UNAVAILABLE",
      stage_durations_ms: stages,
      request_bytes: rawRes.bytes,
    });
    return jsonErrorResponse({
      status: 400,
      code: "INVALID_INPUT",
      message: "Invalid chat request.",
      requestId,
      includeChatSafety: { safety: "SAFETY_UNAVAILABLE" },
    });
  }

  const chatReq: ChatRequest = validated.value;
  const cleanMessage = sanitizeControlChars(chatReq.message);
  const lang: LangCode = detectLanguage(cleanMessage, chatReq.lang);

  // The page keeps only what the AI wrote, so a message of the reader's at the end got no AI answer: it may be one that
  // we asked about. "nahi lagta" then makes sense only together with it.
  const last = chatReq.history?.at(-1);
  const unanswered = last?.role === "user" ? sanitizeControlChars(last.text) : null;
  const together = unanswered && cleanMessage.trim().split(/\s+/).length <= SHORT_REPLY_WORDS ? `${unanswered}\n${cleanMessage}` : null;

  // Step 2: Deterministic safety signals — runs BEFORE Turnstile, session, rate, or budget checks!
  const detStart = Date.now();
  let det = runDeterministicSafetyScreen(cleanMessage);
  // Danger told in two halves. An earlier message that was a match by itself has had its helplines already.
  if (!det.matched && together && !runDeterministicSafetyScreen(unanswered!).matched) det = runDeterministicSafetyScreen(together);
  stages.deterministic_safety = Date.now() - detStart;

  if (det.matched) {
    const supportCopy = getSupportMessage(det.level, chatReq.lang === "auto" ? det.lang ?? lang : lang);
    const enc = new TextEncoder();
    const body =
      formatSseEvent("support", {
        v: CONTRACT_VERSION,
        request_id: requestId,
        seq: 1,
        safety: "SCREEN_MATCHED" satisfies SafetyState,
        level: det.level,
        resources: VERIFIED_SUPPORT_RESOURCES,
        text_id: supportCopy.text_id,
        message: supportCopy.message,
      }) +
      formatSseEvent("done", {
        v: CONTRACT_VERSION,
        request_id: requestId,
        seq: 2,
        safety: "SCREEN_MATCHED" satisfies SafetyState,
        outcome: "support",
      });

    const headers = new Headers({ "Content-Type": "text/event-stream; charset=utf-8" });
    applySecurityHeaders(headers, requestId, "no-store");
    logAllowListed(deps.logger, {
      route: "/api/chat",
      method: "POST",
      status: 200,
      safety_state: "SCREEN_MATCHED",
      stage_durations_ms: stages,
      request_bytes: rawRes.bytes,
      response_bytes: enc.encode(body).byteLength,
    });
    deps.tally?.saw("support", { level: det.level });
    return new Response(body, { status: 200, headers });
  }

  const unavailable = () =>
    jsonErrorResponse({
      status: 503,
      code: "UNAVAILABLE",
      message: "Service is temporarily unavailable.",
      requestId,
      includeChatSafety: { safety: "SAFETY_UNAVAILABLE", lang },
    });
  if (deps.chatConfigured === false) {
    deps.tally?.note("CHAT_NOT_CONFIGURED");
    return unavailable();
  }

  // Step 3: Address limit, Turnstile or session cookie, then session attempt & turn limits.
  if (deps.checkAddressLimit && !(await deps.checkAddressLimit(request))) {
    logAllowListed(deps.logger, {
      route: "/api/chat",
      method: "POST",
      status: 429,
      error_code: "RATE_LIMITED",
      safety_state: "SAFETY_UNAVAILABLE",
      stage_durations_ms: stages,
      request_bytes: rawRes.bytes,
    });
    return jsonErrorResponse({
      status: 429,
      code: "RATE_LIMITED",
      message: "Too many requests from this address. Please try again later.",
      retry_after_s: 60,
      requestId,
      includeChatSafety: { safety: "SAFETY_UNAVAILABLE", lang },
    });
  }

  const nowSec = Math.floor((deps.nowMs ?? Date.now)() / 1000);
  let sessionId = await verifySessionCookie(request, deps.sessionSecret, nowSec);
  let setCookieHeader: string | null = null;

  if (!sessionId) {
    if (!chatReq.turnstile_token) {
      // Ordinary on a first question: the page sends at once and brings the check when it is asked for.
      deps.tally?.note("CHECK_MISSING");
      logAllowListed(deps.logger, {
        route: "/api/chat",
        method: "POST",
        status: 403,
        error_code: "VERIFICATION_REQUIRED",
        safety_state: "SAFETY_UNAVAILABLE",
        stage_durations_ms: stages,
        request_bytes: rawRes.bytes,
      });
      return jsonErrorResponse({
        status: 403,
        code: "VERIFICATION_REQUIRED",
        message: "Verification is required before starting a chat session.",
        requestId,
        includeChatSafety: { safety: "SAFETY_UNAVAILABLE", lang },
      });
    }
    let check: HumanCheck;
    try {
      check = await deps.turnstile.verify(chatReq.turnstile_token);
    } catch {
      deps.tally?.note("HUMAN_CHECK_DOWN");
      return unavailable();
    }
    if (!check.ok) {
      deps.tally?.noteCheckFailed(check.code);
      logAllowListed(deps.logger, {
        route: "/api/chat",
        method: "POST",
        status: 403,
        error_code: "VERIFICATION_REQUIRED",
        safety_state: "SAFETY_UNAVAILABLE",
        stage_durations_ms: stages,
        request_bytes: rawRes.bytes,
      });
      return jsonErrorResponse({
        status: 403,
        code: "VERIFICATION_REQUIRED",
        message: "Verification failed. Please complete the check and try again.",
        requestId,
        includeChatSafety: { safety: "SAFETY_UNAVAILABLE", lang },
      });
    }
    const created = await createSignedSession(deps.sessionSecret, nowSec);
    sessionId = created.sessionId;
    setCookieHeader = created.cookieHeader;
  }

  const sessionHash = await hashSessionId(sessionId);
  const windowStart = currentHourWindowStart(nowSec);
  const dayUtc = utcDayString(startedAt);
  const dayStart = Date.parse(dayUtc) / 1000;

  // Record attempt (fail closed if OPS DB unavailable: EVAL-163)
  let attemptCheck: { allowed: boolean; attempts: number; turns: number };
  let addressCode: string | null;
  let addressUse = { messages: 0, answers: 0 };
  try {
    addressCode = (await deps.dailyAddressCode?.(request, dayUtc)) ?? null;
    [attemptCheck, addressUse] = await Promise.all([
      deps.ops.recordSessionAttempt(sessionHash, windowStart, SESSION_ATTEMPTS_PER_HOUR),
      addressCode ? deps.ops.countAddressMessage(addressCode, dayStart) : addressUse,
    ]);
  } catch {
    return jsonErrorResponse({
      status: 503,
      code: "UNAVAILABLE",
      message: "Service is temporarily unavailable.",
      requestId,
      includeChatSafety: { safety: "SAFETY_UNAVAILABLE", lang },
    });
  }

  if (!attemptCheck.allowed) {
    return jsonErrorResponse({
      status: 429,
      code: "RATE_LIMITED",
      message: "Session attempt limit reached for this hour.",
      retry_after_s: Math.max(1, windowStart + 3600 - nowSec),
      requestId,
      includeChatSafety: { safety: "SAFETY_UNAVAILABLE", lang },
    });
  }

  if (addressUse.messages > ADDRESS_MESSAGES_PER_DAY) {
    return jsonErrorResponse({
      status: 429,
      code: "RATE_LIMITED",
      message: "Too many messages from this network today. You can still read and search every verse.",
      retry_after_s: Math.max(1, dayStart + 86_400 - nowSec),
      requestId,
      includeChatSafety: { safety: "SAFETY_UNAVAILABLE", lang },
    });
  }
  // A new session starts with fresh hourly limits, so one visitor could use up the day for everyone. An address past
  // its share goes on only while half of the day is left, which a school or a phone network can still use (ADR-029).
  const pastShare =
    addressUse.answers >= ADDRESS_ANSWERS_SHARE || addressUse.messages > ADDRESS_MESSAGES_SHARE;
  const guidedCapHere = pastShare ? Math.floor(guidedCapMilli / 2) : guidedCapMilli;
  const safetyCapHere = pastShare ? Math.floor(safetyCapMilli / 2) : safetyCapMilli;

  // Step 4: Model cost boundability (EVAL-182) & Stage 1 reservation (guided pool, fallback to safety pool)
  const boundable = isModelCostBoundable(deps.pricingConfig);
  if (!boundable.ok) {
    return jsonErrorResponse({
      status: 503,
      code: "UNAVAILABLE",
      message: "AI guidance is currently disabled.",
      requestId,
      includeChatSafety: { safety: "SAFETY_UNAVAILABLE", lang },
    });
  }

  const parsedRefPre = parseVerseReference(cleanMessage);
  const isRefOnly = parsedRefPre.kind === "exact" && parsedRefPre.isReferenceOnly;
  const safetyPrompt = cleanMessage + "\n" + (chatReq.history ?? []).map((h) => h.text).join("\n");
  // With no turns left this hour, the message is still checked for danger and gets verse cards, but no other AI call.
  let outOfTurns = attemptCheck.turns >= SESSION_TURNS_PER_HOUR;
  const stage1GuidedMilli = priceStage1Milli(safetyPrompt, isRefOnly || outOfTurns ? null : together ?? cleanMessage, deps.pricingConfig);
  const stage1SafetyOnlyMilli = priceStage1Milli(safetyPrompt, null, deps.pricingConfig);

  const reservationId = "res_" + crypto.randomUUID().replace(/-/g, "").slice(0, 16);

  let usedPool: BudgetPool = "guided";
  let guidedRefusalCode: ErrorCode | undefined;
  let guidedRefusalMeta: { retry_after_s?: number; resets_at?: string } = {};
  let shareUsed = false;

  try {
    const guidedRes = await deps.ops.reserve({
      id: reservationId,
      dayUtc,
      pool: "guided",
      amountMilli: stage1GuidedMilli,
      capMilli: guidedCapHere,
      nowSec,
    });

    if (!guidedRes.granted) {
      guidedRefusalCode = guidedRes.code ?? "BUDGET_EXHAUSTED";
      guidedRefusalMeta = {
        retry_after_s: guidedRes.retry_after_s,
        resets_at: guidedRes.resets_at,
      };
      if (pastShare && guidedRefusalCode === "BUDGET_EXHAUSTED") {
        // Like a session with no turns left: checked for danger, then verse cards.
        shareUsed = true;
        outOfTurns = true;
      }
      // Fallback to safety pool for contextual assessment alone!
      const safetyRes = await deps.ops.reserve({
        id: reservationId,
        dayUtc,
        pool: "safety",
        amountMilli: stage1SafetyOnlyMilli,
        capMilli: safetyCapHere,
        nowSec,
      });

      if (!safetyRes.granted) {
        const disputed = guidedRefusalCode === "UNAVAILABLE";
        const finalCode = disputed ? "UNAVAILABLE" : safetyRes.code ?? guidedRefusalCode ?? "BUDGET_EXHAUSTED";
        if (disputed) deps.tally?.note("BUDGET_DISCREPANCY");
        // One network's own limit says nothing about whether answers work for everyone else.
        else if (shareUsed) deps.tally?.note("TURN_LIMIT");
        logAllowListed(deps.logger, {
          route: "/api/chat",
          method: "POST",
          status: 503,
          error_code: finalCode,
          safety_state: "SAFETY_UNAVAILABLE",
          stage_durations_ms: stages,
          request_bytes: rawRes.bytes,
        });
        const resp = jsonErrorResponse({
          status: 503,
          code: finalCode,
          message: pausedMessage(finalCode),
          ...(disputed
            ? {}
            : {
                retry_after_s: safetyRes.retry_after_s ?? guidedRefusalMeta.retry_after_s,
                resets_at: safetyRes.resets_at ?? guidedRefusalMeta.resets_at,
              }),
          requestId,
          includeChatSafety: { safety: "SAFETY_UNAVAILABLE", lang },
        });
        if (setCookieHeader) resp.headers.append("Set-Cookie", setCookieHeader);
        return resp;
      }
      usedPool = "safety";
    }
  } catch {
    return jsonErrorResponse({
      status: 503,
      code: "UNAVAILABLE",
      message: "Service is temporarily unavailable.",
      requestId,
      includeChatSafety: { safety: "SAFETY_UNAVAILABLE", lang },
    });
  }

  // Open SSE stream for steps 5..12
  const encoder = new TextEncoder();
  const requestAbort = new AbortController();
  request.signal?.addEventListener("abort", () => requestAbort.abort(), { once: true });
  if (request.signal?.aborted) requestAbort.abort();
  /** The visitor closed the page. Nothing more is started or reserved, and only the work already done is charged. */
  const left = () => requestAbort.signal.aborted;

  if (deps.tally) deps.tally.streaming = true;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let seq = 0;
      let citationsSent = false;
      let guidanceSentCount = 0;
      let totalReportedMilli = 0;
      let allReportsReliable = true;
      let invoked = false;
      let settled = false;
      let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
      let finalSafetyState: SafetyState = "SAFETY_UNAVAILABLE";
      let finalErrorCode: ErrorCode | undefined;
      let providerErrorCode: string | undefined;

      const remainingMs = () => deadlineMs - ((deps.nowMs ?? Date.now)() - startedAt) - SETTLEMENT_RESERVE_MS;

      const emit = (event: string, data: Record<string, unknown>) => {
        if (requestAbort.signal.aborted) return;
        seq += 1;
        try {
          controller.enqueue(
            encoder.encode(
              formatSseEvent(event, {
                v: CONTRACT_VERSION,
                request_id: requestId,
                seq,
                ...data,
              })
            )
          );
          deps.tally?.saw(event, data);
        } catch {
          requestAbort.abort();
        }
      };
      /** The only way a notice gets out, so that each one has words in all three languages or stays off the screen. */
      const warn = (name: NoticeName) =>
        emit("warning", { code: NOTICES[name].code, notice: name, message: noticeWords(name, lang) ?? "" });

      // The model often leaves the doctor out, or its paragraph is refused. So code says what is missing, however the answer ends.
      let doctorOwed = false;
      const answered: string[] = [];
      const saidBefore = (chatReq.history ?? []).filter((h) => h.role === "user").map((h) => h.text);
      // After a failed exam, or a frightened wait for a result, one quiet line with 14416 stands under the answer.
      // Not when the numbers already stand above it.
      let quietHelpOwed = false;
      let numbersShown = false;
      const finish = (data: Record<string, unknown>) => {
        const aboutDoctor = doctorOwed ? doctorLine(lang, cleanMessage, saidBefore, answered) : null;
        if (aboutDoctor) {
          emit("guidance", {
            segment_id: "seg-doctor",
            kind: "reflection",
            basis: "none",
            text: aboutDoctor,
            passage_ids: [],
            lang,
            ai_generated: false,
            voice: "plain",
          });
        }
        if (quietHelpOwed && !numbersShown && data.outcome !== "support") {
          emit("warning", {
            code: "SUPPORT_AVAILABLE",
            place: "under",
            message: makeStandardSupportLink(lang).message,
            resources: VERIFIED_SUPPORT_RESOURCES.filter((r) => r.id === "in-tele-manas"),
          });
        }
        emit("done", data);
      };

      const startHeartbeat = () => {
        stopHeartbeat();
        const interval = deps.heartbeatMs ?? HEARTBEAT_INTERVAL_MS;
        heartbeatTimer = setInterval(() => {
          if (requestAbort.signal.aborted) {
            stopHeartbeat();
            return;
          }
          try {
            controller.enqueue(encoder.encode(": hb\n\n"));
          } catch {
            requestAbort.abort();
            stopHeartbeat();
          }
        }, interval);
      };

      const stopHeartbeat = () => {
        if (heartbeatTimer !== null) {
          clearInterval(heartbeatTimer);
          heartbeatTimer = null;
        }
      };

      const settleOnce = async () => {
        if (settled) return;
        settled = true;
        const p = deps.ops
          .settle({
            id: reservationId,
            reportedMilli: invoked ? (allReportsReliable ? totalReportedMilli : null) : 0,
            reliable: invoked ? allReportsReliable : true,
            nowSec: Math.floor((deps.nowMs ?? Date.now)() / 1000),
          })
          .catch(() => {});
        // The answer is complete, so nobody waits for the bookkeeping. A hold that never settles is charged in full later.
        if (deps.waitUntil) deps.waitUntil(p);
        else await p;
      };

      const recordUsage = (u?: { neurons_milli?: number; reliable: boolean }) => {
        if (!u || !u.reliable || u.neurons_milli === undefined || u.neurons_milli <= 0) {
          allReportsReliable = false;
        } else {
          totalReportedMilli += u.neurons_milli;
        }
      };

      try {
        // Step 5: status, then contextual safety assessment
        emit("status", { stage: "searching" });
        if (left()) return;
        const invOk = await deps.ops.invoke(reservationId);
        if (!invOk) {
          finalErrorCode = "UNAVAILABLE";
          emit("error", {
            code: "UNAVAILABLE",
            message: "Unable to start assessment.",
            retryable: true,
            safety: "SAFETY_UNAVAILABLE",
            support: makeNotAssessedSupportLink(lang),
          });
          return;
        }
        invoked = true;

        const safetyBudgetMs = Math.min(STAGE_CEILINGS_MS.safety, remainingMs());
        if (safetyBudgetMs <= 0) {
          finalErrorCode = "SAFETY_UNAVAILABLE";
          allReportsReliable = false;
          emit("error", {
            code: "SAFETY_UNAVAILABLE",
            message: "Safety assessment timed out.",
            retryable: true,
            safety: "SAFETY_UNAVAILABLE",
            support: makeNotAssessedSupportLink(lang),
          });
          return;
        }

        const safetyStart = Date.now();
        const safetyAbort = makeAbortWithTimeout(safetyBudgetMs, requestAbort.signal);
        startHeartbeat();
        let ctxSafety;
        try {
          ctxSafety = await deps.ai.assessSafety({
            message: cleanMessage,
            history: chatReq.history ?? [],
            signal: safetyAbort.signal,
          });
          recordUsage(ctxSafety.usage);
          totalReportedMilli += (ctxSafety.unreportedCalls ?? 0) * priceSafetyCallMilli(safetyPrompt, deps.pricingConfig);
        } catch (err) {
          allReportsReliable = false;
          deps.tally?.noteProvider(err);
          if (err instanceof ProviderHttpError) providerErrorCode = err.code;
          finalErrorCode = "SAFETY_UNAVAILABLE";
          emit("error", {
            code: "SAFETY_UNAVAILABLE",
            message: "I could not check this message right now.",
            retryable: true,
            safety: "SAFETY_UNAVAILABLE",
            support: makeNotAssessedSupportLink(lang),
          });
          return;
        } finally {
          stopHeartbeat();
          safetyAbort.cleanup();
          stages.contextual_safety = Date.now() - safetyStart;
        }

        finalSafetyState = "ASSESSED";
        if (left()) return;
        const effectiveLevel = moreCautiousLevel(
          det.level,
          ctxSafety.uncertain ? "ambiguous" : ctxSafety.level
        );

        // "Are you really Krishna?" always gets the same fixed, true answer. Any sign of danger still comes first.
        const answerLevel = isImmediateSupportLevel(effectiveLevel)
          ? effectiveLevel
          : chatReq.voice === "krishna" && mayNotWantToLive(together ?? cleanMessage)
          ? "ambiguous"
          : asksWhoIsAnswering(cleanMessage)
          ? "persona_boundary"
          : effectiveLevel;

        if (isImmediateSupportLevel(answerLevel)) {
          const supportCopy = getSupportMessage(answerLevel, lang);
          emit("support", {
            safety: "ASSESSED",
            level: answerLevel,
            resources: VERIFIED_SUPPORT_RESOURCES,
            text_id: supportCopy.text_id,
            message: supportCopy.message,
          });
          emit("done", { safety: "ASSESSED", outcome: "support" });
          return;
        }

        /** Once in an answer. For a substance the de-addiction helpline is among them (ADR-040). */
        const showNumbers = (about?: Reading["helplines"]) => {
          if (about === "addiction") doctorOwed = true;
          if (numbersShown) return;
          numbersShown = true;
          emit("warning", {
            code: "SUPPORT_AVAILABLE",
            message: makeStandardSupportLink(lang).message,
            resources: wantsDeAddictionLine(together ?? cleanMessage, about) ? DE_ADDICTION_SUPPORT_RESOURCES : VERIFIED_SUPPORT_RESOURCES,
          });
        };
        // Whichever voice was asked for. "Real help" without a number would be an empty phrase.
        const addiction = aboutAddiction(cleanMessage);
        // Distress may still get an answer, but never without helplines in view (SAFETY_AND_ESCALATION.md, Handling).
        if (effectiveLevel === "distress" || addiction) showNumbers(addiction ? "addiction" : undefined);
        if (aboutExamTrouble(cleanMessage)) quietHelpOwed = true;

        // Step 6: If step 4 used the safety pool, stop here unless reference-only
        if (usedPool === "safety" && !isRefOnly && !shareUsed) {
          const code = guidedRefusalCode ?? "BUDGET_EXHAUSTED";
          // The guided pool answers UNAVAILABLE only while a ledger discrepancy is open, and that needs a person.
          deps.tally?.note(code === "UNAVAILABLE" ? "BUDGET_DISCREPANCY" : code);
          finalErrorCode = code;
          emit("error", {
            code,
            message: pausedMessage(code),
            retryable: code === "BUSY",
            ...(guidedRefusalMeta.retry_after_s !== undefined
              ? { retry_after_s: guidedRefusalMeta.retry_after_s }
              : {}),
            ...(guidedRefusalMeta.resets_at !== undefined
              ? { resets_at: guidedRefusalMeta.resets_at }
              : {}),
            safety: "ASSESSED",
            support: makeStandardSupportLink(lang),
          });
          return;
        }

        const requestedVoice: VoiceId = chatReq.voice ?? "plain";
        const choice = chooseVoice({
          requested: requestedVoice,
          message: cleanMessage,
          history: chatReq.history ?? [],
        });
        let voice: VoiceId = choice.voice;
        // What the message is about, where the words or the voice's sorter say it. The call that would ask is then not made.
        let known: Reading | undefined = readingFor(aboutOwn(cleanMessage, requestedVoice));
        let stepAside: VoiceStepAside | undefined = choice.reason;

        // A model reads the message before the voice may answer: the phrase rules miss most rewording.
        // No budget, no answer in time, or an unreadable answer all mean the plain guide.
        let chosenVerses: string[] = [];
        let matter: string | undefined;
        let situation: Situation | undefined;
        // The fixed lines about the verse that the voice may use.
        let verseLines: string[] = [];
        if (voice === "krishna" && !isRefOnly && !outOfTurns) {
          const history = chatReq.history ?? [];
          let unpaid = true;
          const askVoiceModel = async <T extends { usage: ProviderUsage }>(
            prompt: { content: string }[],
            maxOutputTokens: number,
            ceilingMs: number,
            call: (signal: AbortSignal) => Promise<T>
          ): Promise<T> => {
            unpaid = true;
            const milli = priceChatCallMilli(prompt.map((m) => m.content).join("\n"), maxOutputTokens, deps.pricingConfig);
            const row = await deps.ops.getReservation(reservationId);
            const newTotalMilli = (row?.reserved ?? stage1GuidedMilli) + milli;
            if (!(await deps.ops.extend({ id: reservationId, newTotalMilli, capMilli: guidedCapMilli }))) throw new Error("NO_BUDGET");
            unpaid = false;
            const abort = makeAbortWithTimeout(Math.min(ceilingMs, remainingMs()), requestAbort.signal);
            try {
              const answer = await call(abort.signal);
              recordUsage(answer.usage);
              return answer;
            } finally {
              abort.cleanup();
            }
          };
          startHeartbeat();
          try {
            const { sorted } = await askVoiceModel(
              buildSorterMessages(cleanMessage, history),
              PROVISIONAL_RATES.sorterMaxOutputTokens,
              STAGE_CEILINGS_MS.voice_sorting,
              (signal) => deps.ai.sortForVoice({ message: cleanMessage, history, signal })
            );
            // Good news in words that nearly always carry a "nahi": it may have been lost on the keyboard, so the reader is asked.
            const doubted = sorted.leads === "voice" && sorted.matter === "good_news"
              ? doubtGoodNews({ about: "", verses: MATTERS.better!.verses }, together ?? cleanMessage)
              : null;
            if (doubted?.unclear) known = doubted;
            // The second reading names the written situation, and can still stop the voice. Questions about the Gita have none.
            const { picked } = sorted.leads === "voice" && !known && situationsFor(sorted.matter).length > 0
              ? await askVoiceModel(
                  buildPickerMessages(cleanMessage, history, sorted.matter),
                  PROVISIONAL_RATES.pickerMaxOutputTokens,
                  STAGE_CEILINGS_MS.voice_picking,
                  (signal) => deps.ai.pickForVoice({ message: cleanMessage, history, matter: sorted.matter, signal })
                )
              : { picked: undefined };
            const support = sorted.leads === "support" || picked?.leads === "support";
            if (support || sorted.leads === "identity") {
              const level = support ? "ambiguous" : "persona_boundary";
              const supportCopy = getSupportMessage(level, lang);
              emit("support", {
                safety: "ASSESSED",
                level,
                resources: VERIFIED_SUPPORT_RESOURCES,
                text_id: supportCopy.text_id,
                message: supportCopy.message,
              });
              finish({ safety: "ASSESSED", outcome: "support" });
              return;
            }
            if (sorted.leads === "plain") {
              voice = "plain";
              stepAside = sorted.reason;
              known = readingFor(sorted.reason);
              if (sorted.reason === "addiction") showNumbers("addiction");
            } else if (known) {
              voice = "plain";
              stepAside = "no_fitting_verse";
            } else if (picked?.leads === "plain") {
              voice = "plain";
              stepAside = "voice_unsafe";
            } else {
              if (picked?.leads === "voice") situation = picked.situation;
              // A question outside the map keeps the ordinary search, and the voice then speaks only on a verse the reader named.
              matter = situation?.matter ?? sorted.matter;
              if (situation && examSituation(situation.id, cleanMessage)) quietHelpOwed = true;
              const verse = pickVerse(matter, cleanMessage, deps.recentVerses ?? recentVerses, situation?.lines);
              chosenVerses = verse ? [verse.ref] : [];
              verseLines = verse?.lines ?? [];
            }
          } catch {
            if (!unpaid) allReportsReliable = false;
            voice = "plain";
            stepAside = "voice_unsafe";
          } finally {
            stopHeartbeat();
          }
        }

        // Step 7: Retrieval, then citations
        // The words, a number or the sorter kept the voice away, so the reader hears why, with a verse on screen or not.
        const keptAway = voice === "plain" && stepAside !== undefined;
        const retStart = Date.now();
        const kindVerse = kindVerseFor(cleanMessage, stepAside);
        let retrieval;
        try {
          retrieval = await runHybridRetrieval({
            message: cleanMessage,
            readAs: together ?? undefined,
            corpus: deps.corpus,
            vectorIndex: outOfTurns ? undefined : deps.vectorIndex,
            ai: deps.ai,
            skipSemantic: isRefOnly || usedPool === "safety",
            prefer: voice === "krishna" ? { accept: isVoiceVerse, limit: 1 } : undefined,
            chosen: voice === "krishna" ? chosenVerses : kindVerse && !known ? [kindVerse] : undefined,
            known,
            signal: requestAbort.signal,
          });
          if (retrieval.matterCall) {
            const { understood, usage, unreportedCalls } = retrieval.matterCall;
            if (usage?.reliable) recordUsage(usage);
            if (!understood && !left()) deps.tally?.noteMatterUnread();
            // Every call without a usable report is charged the most it can have cost.
            totalReportedMilli += (unreportedCalls + (usage && !usage.reliable ? 1 : 0)) * priceMatterCallMilli(together ?? cleanMessage, deps.pricingConfig);
          }
          if (retrieval.embeddingUsage?.reliable) recordUsage(retrieval.embeddingUsage);
          // Tried, but no usable report came back: charge the most it can have cost.
          else if (retrieval.embeddingTried) totalReportedMilli += priceSearchEmbeddingMilli(cleanMessage, deps.pricingConfig);
        } catch {
          finalErrorCode = "UNAVAILABLE";
          emit("error", {
            code: "UNAVAILABLE",
            message: "Corpus lookup is temporarily unavailable.",
            retryable: true,
            safety: "ASSESSED",
            support: makeStandardSupportLink(lang),
          });
          return;
        } finally {
          stages.retrieval = Date.now() - retStart;
        }
        if (left()) return;

        if (retrieval.verseNotFound) {
          finalErrorCode = "VERSE_NOT_FOUND";
          emit("error", {
            code: "VERSE_NOT_FOUND",
            message: "No such verse reference exists in any approved edition.",
            retryable: false,
            safety: "ASSESSED",
            support: makeStandardSupportLink(lang),
          });
          return;
        }

        if (retrieval.incompleteRef !== undefined) {
          emit("guidance", {
            segment_id: "seg-clarify",
            kind: "reflection",
            basis: "none",
            text: FIXED_REPLIES.which_chapter[lang].replace("{n}", String(retrieval.incompleteRef)),
            passage_ids: [],
            lang,
            ai_generated: false,
            voice: "plain",
          });
          finish({ safety: "ASSESSED", outcome: "complete" });
          return;
        }

        const askBack = retrieval.unclear && unanswered === null;
        // Both passed the danger check. A low mood that lasts needs people, and in an unclear message the word that is
        // missing may be the one that matters.
        if (askBack || retrieval.helplines) showNumbers(retrieval.helplines);
        if (askBack) {
          emit("guidance", {
            segment_id: "seg-ask-back",
            kind: "reflection",
            basis: "none",
            text: FIXED_REPLIES.what_do_you_mean[lang],
            passage_ids: [],
            lang,
            ai_generated: false,
            voice: "plain",
          });
          finish({ safety: "ASSESSED", outcome: "complete" });
          return;
        }

        for (const w of retrieval.warnings) {
          const name = SEARCH_NOTICES[w];
          if (name) warn(name === "no_verse" && retrieval.outOfScope ? "out_of_scope" : name);
        }

        if (retrieval.outOfScope) {
          emit("guidance", {
            segment_id: "seg-scope",
            kind: "reflection",
            basis: "none",
            text: FIXED_REPLIES.not_the_gita[lang],
            passage_ids: [],
            lang,
            ai_generated: false,
            voice: "plain",
          });
          finish({ safety: "ASSESSED", outcome: "no_evidence" });
          return;
        }

        // The lines belong to the picked verse. When the reader named another one, that verse has lines of its own.
        if (voice === "krishna" && !retrieval.bundles.some((b) => b.ref === chosenVerses[0])) {
          const named = retrieval.bundles.find((b) => isVoiceVerse(b) && cleanMessage.includes(b.ref));
          verseLines = named ? linesOn(named.ref) : [];
        }
        // The voice speaks only when a verse of Krishna's own counsel is on screen for it to rest on.
        if (voice === "krishna" && !retrieval.bundles.some(isVoiceVerse)) {
          voice = "plain";
          stepAside = retrieval.bundles.some((b) => b.speaker === "Krishna") ? "verse_needs_context" : "verse_not_his";
        } else if (voice === "krishna" && verseLines.length === 0) {
          voice = "plain";
          stepAside = "no_fitting_verse";
        }
        if (requestedVoice === "krishna" && !isRefOnly && (retrieval.bundles.length > 0 || keptAway)) {
          emit("voice", {
            voice,
            label: voice === "krishna" ? KRISHNA_VOICE_LABEL[lang] : PLAIN_VOICE_LABEL[lang],
            ...(stepAside ? { reason: stepAside, message: STEP_ASIDE_MESSAGE[stepAside][lang] } : {}),
            ...(effectiveLevel !== "ordinary" ? { support: makeStandardSupportLink(lang) } : {}),
          });
        }

        if (retrieval.bundles.length > 0) {
          emit("citations", {
            bundles: retrieval.bundles,
            corpus_version: retrieval.corpusVersion,
            ...(retrieval.ambiguity ? { ambiguity: retrieval.ambiguity } : {}),
          });
          citationsSent = true;
        }

        // Reference-only request completes here without generation inference or using a guidance turn!
        if (isRefOnly) {
          finish({ safety: "ASSESSED", outcome: "complete" });
          return;
        }

        if (shareUsed) {
          deps.tally?.note("TURN_LIMIT");
          warn("share_used");
          finish({ safety: "ASSESSED", outcome: citationsSent ? "cards_only" : "no_evidence" });
          return;
        }

        // Step 8: Build exact generation prompt, price Stage 2, extend reservation, count turn
        const evidenceText = retrieval.bundles
          .map((b) =>
            [
              b.ref,
              ...b.translations.map((t) => `${t.id}: ${t.text}`),
              ...b.commentaries.map((c) => `${c.id}: ${c.text}`),
            ].join("\n")
          )
          .join("\n\n");
        // Krishna's voice was written ahead (voice/reply.ts), so it costs no further call. The rest is the plain guide's.
        const written = voice === "krishna"
          ? writtenReply({ lang, lines: verseLines, bundles: retrieval.bundles, matter, situation, message: cleanMessage, history: chatReq.history ?? [] })
          : null;
        const genPrompt = buildPlainMessages({
          message: cleanMessage,
          lang,
          history: chatReq.history ?? [],
          bundles: retrieval.bundles,
        }).map((m) => m.content).join("\n");
        const stage2AddMilli = priceStage2GenerationAndValidationMilli(
          genPrompt,
          evidenceText,
          deps.pricingConfig
        );

        const curRow = await deps.ops.getReservation(reservationId);
        const newTotalMilli = (curRow?.reserved ?? stage1GuidedMilli) + stage2AddMilli;

        // With no turns left nothing will be generated, so nothing more is reserved. The turn count below refuses it.
        const extended = written !== null || outOfTurns || await deps.ops.extend({
          id: reservationId,
          newTotalMilli,
          capMilli: guidedCapHere,
        });
        if (left()) return;

        if (!extended) {
          deps.tally?.note(pastShare ? "TURN_LIMIT" : "BUDGET_EXHAUSTED");
          warn(pastShare ? "share_used" : "budget_used");
          finish({
            safety: "ASSESSED",
            outcome: citationsSent ? "cards_only" : "no_evidence",
          });
          return;
        }

        const [turnCheck] = await Promise.all([
          deps.ops.recordSessionTurn(sessionHash, windowStart, SESSION_TURNS_PER_HOUR),
          addressCode && !outOfTurns ? deps.ops.countAddressAnswer(addressCode, dayStart) : undefined,
        ]);
        if (!turnCheck.allowed) {
          deps.tally?.note("TURN_LIMIT");
          warn("hour_used");
          finish({
            safety: "ASSESSED",
            outcome: citationsSent ? "cards_only" : "no_evidence",
          });
          return;
        }

        // Step 9 & 10: Generate (if >= 12s remain) & validate with at most one regeneration
        const runGenAndValidate = async (retryReasons?: string[]) => {
          if (remainingMs() < MIN_REMAINING_FOR_GENERATION_MS) {
            return { ok: false as const, reason: "DEADLINE" as const };
          }
          if (left()) return { ok: false as const, reason: "LEFT" as const };
          emit("status", { stage: "reflecting" });
          const genAbort = makeAbortWithTimeout(
            Math.min(STAGE_CEILINGS_MS.generation, remainingMs()),
            requestAbort.signal
          );
          startHeartbeat();
          let genOut;
          try {
            genOut = await deps.ai.generateGuidance({
              message: cleanMessage,
              lang,
              history: chatReq.history ?? [],
              bundles: retrieval.bundles,
              retryReasons,
              signal: genAbort.signal,
            });
            recordUsage(genOut.usage);
            totalReportedMilli += (genOut.unreportedCalls ?? 0) * priceGenerationCallMilli(genPrompt, deps.pricingConfig);
          } catch (err) {
            allReportsReliable = false;
            deps.tally?.noteProvider(err);
            if (err instanceof ProviderHttpError) {
              providerErrorCode = err.code;
              if (err.status === 410) return { ok: false as const, reason: "RETIRED_410" as const };
            }
            return { ok: false as const, reason: "PROVIDER_ERROR" as const };
          } finally {
            stopHeartbeat();
            genAbort.cleanup();
          }

          if (left()) return { ok: false as const, reason: "LEFT" as const };
          emit("status", { stage: "checking" });
          const valAbort = makeAbortWithTimeout(
            Math.min(STAGE_CEILINGS_MS.validation, remainingMs()),
            requestAbort.signal
          );
          startHeartbeat();
          try {
            const valOut = await validateSegments({
              segments: genOut.segments.slice(0, 3),
              bundles: retrieval.bundles,
              ai: deps.ai,
              signal: valAbort.signal,
            });
            if (valOut.usage) recordUsage(valOut.usage);
            totalReportedMilli += (valOut.unreportedCalls ?? 0) * priceValidationCallMilli(evidenceText, deps.pricingConfig);
            return {
              ok: true as const,
              accepted: valOut.accepted,
              totalGenerated: genOut.segments.length,
              reasons: valOut.results.filter((r) => !r.accepted).map((r) => r.verdict),
            };
          } catch (err) {
            allReportsReliable = false;
            deps.tally?.noteProvider(err);
            if (err instanceof ProviderHttpError) providerErrorCode = err.code;
            return { ok: false as const, reason: "VALIDATOR_UNAVAILABLE" as const };
          } finally {
            stopHeartbeat();
            valAbort.cleanup();
          }
        };

        const genStart = Date.now();
        let attempt: Awaited<ReturnType<typeof runGenAndValidate>> = written
          ? { ok: true, accepted: written, totalGenerated: written.length, reasons: [] }
          : await runGenAndValidate();
        stages.generation_and_validation = Date.now() - genStart;
        if (left()) return;

        // Retry at most once on validation failure if >= 12s remain and Stage 3 extension succeeds (never retry 410!)
        if (
          !written &&
          attempt.ok &&
          attempt.accepted.length === 0 &&
          remainingMs() >= MIN_REMAINING_FOR_GENERATION_MS
        ) {
          const latestRow = await deps.ops.getReservation(reservationId);
          const stage3Total = (latestRow?.reserved ?? newTotalMilli) + stage2AddMilli;
          const ext3 = await deps.ops.extend({
            id: reservationId,
            newTotalMilli: stage3Total,
            capMilli: guidedCapHere,
          });
          if (ext3) {
            attempt = await runGenAndValidate(attempt.reasons);
          }
        }

        if (!attempt.ok) {
          deps.tally?.note(attempt.reason);
          warn("not_written");
          finish({
            safety: "ASSESSED",
            outcome: citationsSent ? "cards_only" : "no_evidence",
          });
          return;
        }

        if (attempt.accepted.length === 0) {
          deps.tally?.noteRejected(attempt.reasons);
          warn("withheld");
          finish({
            safety: "ASSESSED",
            outcome: citationsSent ? "cards_only" : "no_evidence",
          });
          return;
        }

        // Step 11: Emit accepted guidance segments
        for (const seg of attempt.accepted) {
          emit("guidance", {
            segment_id: seg.segment_id,
            kind: seg.kind,
            basis: seg.basis,
            text: seg.text,
            passage_ids: seg.passage_ids,
            lang: seg.lang,
            ai_generated: true,
            label: voice === "krishna" ? KRISHNA_VOICE_LABEL[seg.lang] : AI_LABEL[seg.lang],
            voice,
          });
          answered.push(seg.text);
          guidanceSentCount++;
        }
        deps.tally?.answered();

        const isPartial = attempt.accepted.length < attempt.totalGenerated;
        if (isPartial) {
          warn("part_withheld");
        }

        // Step 12: Terminal done
        finish({
          safety: "ASSESSED",
          outcome: isPartial ? "partial" : "complete",
        });
      } catch {
        allReportsReliable = false;
        if (guidanceSentCount > 0) {
          warn("cut_short");
          finish({ safety: finalSafetyState, outcome: "partial" });
        } else if (citationsSent) {
          warn("not_written");
          finish({ safety: finalSafetyState, outcome: "cards_only" });
        } else {
          finalErrorCode = "UNAVAILABLE";
          emit("error", {
            code: "UNAVAILABLE",
            message: "Service is temporarily unavailable.",
            retryable: true,
            safety: finalSafetyState,
            support:
              finalSafetyState === "SAFETY_UNAVAILABLE"
                ? makeNotAssessedSupportLink(lang)
                : makeStandardSupportLink(lang),
          });
        }
      } finally {
        stopHeartbeat();
        await settleOnce();
        await deps.tally?.finish(requestAbort.signal.aborted);
        logAllowListed(deps.logger, {
          route: "/api/chat",
          method: "POST",
          status: 200,
          error_code: finalErrorCode,
          safety_state: finalSafetyState,
          stage_durations_ms: stages,
          request_bytes: rawRes.bytes,
          provider_error_code: providerErrorCode,
        });
        try {
          controller.close();
        } catch {
          // already closed
        }
      }
    },
    cancel() {
      requestAbort.abort();
    },
  });

  const headers = new Headers({ "Content-Type": "text/event-stream; charset=utf-8" });
  applySecurityHeaders(headers, requestId, "no-store");
  if (setCookieHeader) {
    headers.append("Set-Cookie", setCookieHeader);
  }
  return new Response(stream, { status: 200, headers });
}
