/** docs/API_CONTRACT.md, version 1. Shared by the Worker and the browser; both validate against it at run time. */
import * as z from "zod";
import { charCount, LIMITS } from "./limits.ts";

z.config({ jitless: true }); // neither Workers nor our content security policy allow eval

export const API_VERSION = 1;
export const SUPPORT_URL = "/support";

const text = (max: number) => z.string().refine((s) => charCount(s) <= max, "too long");
const filled = (max: number) => text(max).refine((s) => s.trim().length > 0, "empty");
const version = z.literal(API_VERSION);

export const Lang = z.enum(["en", "hi", "hinglish"]);
export type Lang = z.infer<typeof Lang>;

export const ChatRequest = z.strictObject({
  v: version,
  message: filled(LIMITS.messageChars),
  lang: z.enum(["auto", ...Lang.options]),
  history: z
    .array(z.strictObject({ role: z.enum(["user", "assistant"]), text: z.string() }))
    .max(LIMITS.historyItems)
    .refine((h) => h.reduce((n, m) => n + charCount(m.text), 0) <= LIMITS.historyChars, "too long")
    .optional(),
  turnstile_token: z.string().max(2048).optional(),
});
export type ChatRequest = z.infer<typeof ChatRequest>;
export type HistoryItem = NonNullable<ChatRequest["history"]>[number];

export const SearchRequest = z.strictObject({
  v: version,
  q: filled(LIMITS.searchChars),
  limit: z.int().min(1).max(LIMITS.searchResults).optional(),
});

export const FeedbackReason = z.enum(["wrong_verse", "unclear", "not_relevant", "tone", "language", "other"]);
export type FeedbackReason = z.infer<typeof FeedbackReason>;
const RECEIPT_CHARS = 512;
export const FeedbackRequest = z.strictObject({
  v: version,
  rating: z.enum(["helpful", "not_helpful"]),
  reason: FeedbackReason.optional(),
  /** From `done`. The Worker reads the versions and language from it, never from the browser (ADR-022). */
  receipt: z.string().max(RECEIPT_CHARS),
});

export const ClearRequest = z.strictObject({ v: version });

/** The only mapping from code to HTTP status. */
export const ERROR_STATUS = {
  INVALID_INPUT: 400,
  VERIFICATION_REQUIRED: 403,
  VERSE_NOT_FOUND: 404,
  PAYLOAD_TOO_LARGE: 413,
  RATE_LIMITED: 429,
  SAFETY_UNAVAILABLE: 503,
  BUSY: 503,
  BUDGET_EXHAUSTED: 503,
  UNAVAILABLE: 503,
} as const;
export const ErrorCode = z.enum(Object.keys(ERROR_STATUS) as [keyof typeof ERROR_STATUS]);
export type ErrorCode = z.infer<typeof ErrorCode>;

/** OFFLINE is set by the browser only, so the Worker's schemas do not accept it. */
export const SafetyState = z.enum(["SCREEN_MATCHED", "ASSESSED", "SAFETY_UNAVAILABLE"]);
export type SafetyState = z.infer<typeof SafetyState>;

const Support = z.strictObject({ text_id: z.string(), url: z.literal(SUPPORT_URL) });
const errorFields = {
  code: ErrorCode,
  retry_after_s: z.int().min(1).optional(),
  resets_at: z.iso.datetime().optional(),
};
export const ErrorBody = z.object({
  error: z.strictObject({ ...errorFields, message: z.string() }),
  safety: SafetyState.optional(),
  support: Support.optional(),
});
export type ErrorBody = z.infer<typeof ErrorBody>;

export const Scheme = z.enum(["ch13-34", "ch13-35"]);
export const Passage = z.strictObject({
  id: z.string(),
  kind: z.enum(["sanskrit", "transliteration", "translation", "commentary"]),
  lang: z.string(),
  text: z.string(),
  attribution: z.string(),
  tradition: z.string().nullable(),
});
/** A verse as shown: printed reference, its numbering scheme, and stored text that is never edited. */
export const VerseBundle = z.strictObject({
  verse_id: z.string(),
  ref: z.string(),
  scheme: Scheme,
  /** The same verse's number where another scheme prints it differently. */
  also: z.array(z.strictObject({ ref: z.string(), scheme: Scheme })),
  passages: z.array(Passage).min(1),
});
export type VerseBundle = z.infer<typeof VerseBundle>;

export const VerseResponse = z.strictObject({
  v: version,
  corpus_version: z.string(),
  primary: VerseBundle,
  alternatives: z.array(VerseBundle),
});
export type VerseResponse = z.infer<typeof VerseResponse>;
export const SearchResponse = z.strictObject({
  v: version,
  corpus_version: z.string(),
  results: z.array(
    z.strictObject({
      verse_id: z.string(),
      ref: z.string(),
      scheme: Scheme,
      snippet: z.string(),
      attribution: z.string(),
    }),
  ),
});
export type SearchResponse = z.infer<typeof SearchResponse>;
export const HealthResponse = z.strictObject({
  v: version,
  status: z.enum(["ok", "degraded"]),
  chat: z.enum(["available", "paused"]),
});

const guidance = {
  segment_id: z.string(),
  text: z.string().min(1),
  lang: Lang,
  ai_generated: z.literal(true),
};
/** Fields of each stream event, without the envelope. */
export const EVENTS = {
  status: z.strictObject({ stage: z.enum(["searching", "reflecting", "checking"]) }),
  citations: z.strictObject({
    corpus_version: z.string(),
    bundles: z.array(VerseBundle).min(1),
    ambiguity: z
      .strictObject({ requested: z.string(), shown: z.string(), alternatives: z.array(VerseBundle).min(1) })
      .optional(),
  }),
  guidance: z.discriminatedUnion("kind", [
    z.strictObject({
      ...guidance,
      kind: z.literal("explanation"),
      basis: z.enum(["scripture", "commentary", "synthesis"]),
      passage_ids: z.array(z.string()).min(1),
    }),
    z.strictObject({
      ...guidance,
      kind: z.enum(["reflection", "limitation"]),
      basis: z.literal("none"),
      passage_ids: z.array(z.string()).max(0),
    }),
  ]),
  support: z.strictObject({
    safety: SafetyState,
    level: z.enum(["distress", "ambiguous", "acute", "abuse", "medical", "dangerous_request"]),
    resources: z.array(z.string()),
    text_id: z.string(),
  }),
  warning: z.strictObject({
    code: z.enum([
      "LEXICAL_ONLY",
      "GUIDANCE_WITHHELD",
      "GUIDANCE_UNAVAILABLE",
      "PARTIAL_GUIDANCE",
      "SINGLE_TRADITION",
      "NO_RELEVANT_VERSE",
      "CHAPTER_NEEDED", // ADR-020
      "SOURCE_NOT_AVAILABLE", // ADR-020
      "REFERENCE_UNCLEAR", // ADR-021
    ]),
    /** With REFERENCE_UNCLEAR: the verse the number would be, if the visitor meant one. */
    ref: z.string().optional(),
  }),
  error: z.strictObject({ ...errorFields, retryable: z.boolean(), safety: SafetyState, support: Support }),
  done: z.strictObject({
    safety: SafetyState,
    outcome: z.enum(["complete", "partial", "support", "cards_only", "no_evidence"]),
    /** Present only when generated text was shown. */
    feedback_receipt: z.string().max(RECEIPT_CHARS).optional(),
  }),
};
export type EventName = keyof typeof EVENTS;
export type EventFields<E extends EventName> = z.infer<(typeof EVENTS)[E]>;
export type StreamEvent = { [E in EventName]: { name: E; data: EventFields<E> } }[EventName];
