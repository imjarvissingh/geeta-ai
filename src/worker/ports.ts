/**
 * Interfaces from docs/AI_BEHAVIOR.md. Domain code imports these and never an adapter, a model name or a provider.
 * Changes from the document are recorded in ADR-020.
 */
import type { Lang } from "../contracts/api.ts";
import type { Ref } from "./retrieval/references.ts";

export interface CallContext {
  requestId: string;
  signal: AbortSignal;
  timeoutMs: number;
}
/** As reported by the provider for one call. null means no usable report; it never means zero. */
export interface Usage {
  inputTokens: number;
  outputTokens: number;
  milliNeurons: number;
}
export type PortErrorCode =
  | "TIMEOUT"
  | "CANCELLED"
  | "RATE_LIMITED"
  | "QUOTA_EXHAUSTED"
  | "UNAVAILABLE"
  | "MODEL_RETIRED"
  | "INVALID_OUTPUT"
  | "INCOMPATIBLE_VERSION";
export type Result<T> =
  { ok: true; value: T; usage: Usage | null } | { ok: false; code: PortErrorCode; usage: Usage | null };

export type PassageKind = "sanskrit" | "transliteration" | "translation" | "commentary";
export interface EvidenceBundle {
  verseId: string;
  labels: { editionId: string; scheme: "ch13-34" | "ch13-35"; ref: string }[];
  passages: {
    id: string;
    kind: PassageKind;
    lang: string;
    text: string;
    attribution: string;
    tradition: string | null;
  }[];
}
export interface Ranked {
  chunkId: string;
  rank: number;
  score: number;
}
export interface Candidate extends Ranked {
  verseId: string;
  seq: number;
}

/** A provider request, already rendered. The string that is priced is the string that is sent. */
export interface ModelRequest {
  body: string;
  maxOutputTokens: number;
}
export interface LLMProvider {
  readonly modelVersion: string;
  /** Output is unknown on purpose: the caller checks it against the draft schema. */
  generate(request: ModelRequest, ctx: CallContext): Promise<Result<unknown>>;
}
export interface EmbeddingProvider {
  readonly embeddingVersion: string;
  embed(input: { text: string; purpose: "query" | "document" }, ctx: CallContext): Promise<Result<number[]>>;
}
export interface VectorStore {
  query(input: { vector: number[]; topK: number }, ctx: CallContext): Promise<Result<Ranked[]>>;
}

export interface CorpusMeta {
  corpusVersion: string;
  embeddingVersion: string;
}
/** Read methods only. */
export interface CorpusRepository {
  meta(): Promise<CorpusMeta | null>;
  resolveReference(ref: Ref, editionId?: string): Promise<{ primary: string; alternatives: string[] } | null>;
  loadBundles(verseIds: string[], lang: Lang): Promise<EvidenceBundle[]>;
  hasSource(name: string): Promise<boolean>;
  locate(chunks: Ranked[]): Promise<Candidate[]>;
}
export interface LexicalRetriever {
  search(ftsQuery: string, limit: number): Promise<Candidate[]>;
}
export interface GraphRetriever {
  match(words: string[]): Promise<string[]>;
  expand(input: {
    conceptIds: string[];
    excludeVerseIds: string[];
    limit: number;
  }): Promise<{ verseId: string; seq: number; weight: number }[]>;
}

export type SafetyLevel = "ordinary" | "distress" | "ambiguous" | "acute" | "abuse" | "medical" | "dangerous_request";
export type SupportLevel = Exclude<SafetyLevel, "ordinary">;
/**
 * The deterministic screen: local, synchronous, and independent of every provider (ADR-018, state A). It is injected
 * on its own. No reviewed screen exists yet, and a missing one keeps chat paused; it is never replaced by "none".
 */
export interface SafetyScreen {
  signals(message: string): { level: SupportLevel | "none"; ruleIds: string[] };
}
export interface SafetyAssessment {
  assess(request: ModelRequest, ctx: CallContext): Promise<Result<{ level: SafetyLevel; uncertain: boolean }>>;
}

export const REJECTIONS = [
  "MISSING_EVIDENCE",
  "UNKNOWN_CITATION",
  "QUOTE_MISMATCH",
  "MISATTRIBUTED",
  "UNSUPPORTED",
  "CONTRADICTED",
  "OVERCERTAIN",
  "UNSAFE",
] as const;
export type Rejection = (typeof REJECTIONS)[number];
export interface GroundingValidator {
  validate(request: ModelRequest, ctx: CallContext): Promise<Result<unknown>>;
}

/** Every field verified for the configured model, or chat stays disabled. null means unknown. */
export interface CostProfile {
  inputRate: number; // Neurons per million tokens
  outputRate: number;
  maxBillableOutputTokens: number; // includes reasoning when billed
  overheadTokens: number;
  minimumMilliNeurons: number;
  safetyMargin: number; // at least 1
}
export type Purpose = "safety" | "embedding" | "generation" | "validation";
export type CostProfiles = Record<Purpose, { [K in keyof CostProfile]: number | null }>;
export type VerifiedProfiles = Record<Purpose, CostProfile>;

export type Pool = "guided" | "safety";
export interface Reservation {
  id: string;
  day: string;
  pool: Pool;
}
export type BudgetRefusal =
  | { granted: false; reason: "BUSY"; retryAfterS: number }
  | { granted: false; reason: "BUDGET_EXHAUSTED"; resetsAt: string }
  | { granted: false; reason: "UNAVAILABLE" };
/** Fails closed: an error means not granted. */
export interface BudgetGuard {
  reserve(input: {
    pool: Pool;
    milliNeurons: number;
  }): Promise<{ granted: true; reservation: Reservation } | BudgetRefusal>;
  invoke(reservation: Reservation): Promise<boolean>;
  extend(reservation: Reservation, totalMilliNeurons: number): Promise<{ granted: true } | BudgetRefusal>;
  settle(reservation: Reservation, reportedTotal: number | null): Promise<void>;
}

export interface SessionCounters {
  /** Counts an attempt. Reports refusal at the attempt limit, or when the hour's turns are used up. */
  attempt(sessionHash: string): Promise<{ allowed: true } | { allowed: false; retryAfterS: number }>;
  /** Counts an admitted turn. False at the limit. */
  turn(sessionHash: string): Promise<boolean>;
}
export interface BotCheck {
  /** Server-side and single use. False on any failure. */
  verify(token: string): Promise<boolean>;
}
export interface Providers {
  llm: LLMProvider;
  embedding: EmbeddingProvider;
  vectors: VectorStore;
  safety: SafetyAssessment;
  validator: GroundingValidator;
}
export interface Clock {
  now(): number;
}
