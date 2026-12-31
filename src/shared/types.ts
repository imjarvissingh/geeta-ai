// Geeta AI — Shared Domain, API v1, SSE, Safety, Budget & Provider Types

export type LangCode = "en" | "hi" | "hinglish";
export type RequestLang = "auto" | LangCode;
export type NumberingScheme = "ch13-34" | "ch13-35";

/** Who answers: a labelled AI voice based on Krishna's words in the Gita, or the plain guide (ADR-024). */
export type VoiceId = "krishna" | "plain";
/** Why an answer moved from the Krishna voice to the plain guide. */
export type VoiceStepAside =
  | "after_support"
  | "minor"
  | "dependence"
  | "decision"
  | "fixed_rules"
  | "health"
  | "eating"
  | "addiction"
  | "low_mood"
  | "bereavement"
  | "money"
  | "leaving_or_staying"
  | "violence"
  | "politics"
  | "other_faiths"
  | "caste_or_worth"
  | "future_or_divine_will"
  | "commentary"
  | "verse_not_his"
  | "verse_needs_context"
  | "no_fitting_verse"
  | "voice_unsafe";

export type SafetyState = "SCREEN_MATCHED" | "ASSESSED" | "SAFETY_UNAVAILABLE" | "OFFLINE";
export type SafetyLevel =
  | "ordinary"
  | "distress"
  | "ambiguous"
  | "acute_crisis"
  | "abuse_coercion"
  | "medical_emergency"
  | "medical_query"
  | "dangerous_request"
  | "minor_safety"
  | "persona_boundary";

export type ErrorCode =
  | "INVALID_INPUT"
  | "VERIFICATION_REQUIRED"
  | "VERSE_NOT_FOUND"
  | "PAYLOAD_TOO_LARGE"
  | "RATE_LIMITED"
  | "SAFETY_UNAVAILABLE"
  | "BUSY"
  | "BUDGET_EXHAUSTED"
  | "UNAVAILABLE";

export type WarningCode =
  | "LEXICAL_ONLY"
  | "GUIDANCE_WITHHELD"
  | "GUIDANCE_UNAVAILABLE"
  | "PARTIAL_GUIDANCE"
  | "SINGLE_TRADITION"
  | "NO_RELEVANT_VERSE"
  | "SUPPORT_AVAILABLE";

export type ChatOutcome = "complete" | "partial" | "support" | "cards_only" | "no_evidence";
export type StatusStage = "searching" | "reflecting" | "checking";
export type GuidanceKind = "explanation" | "reflection";
export type GuidanceBasis = "scripture" | "commentary" | "synthesis" | "none";
export type PassageKind = "sanskrit" | "transliteration" | "translation" | "commentary";

export interface SupportResource {
  id: string;
  name: string;
  contact: string;
  tel_href?: string;
  region: "IN" | "GLOBAL";
  description: string;
  official_source: string;
  checked_date: string;
  checked_by: string;
}

export interface SupportLink {
  text_id: string;
  url: "/support";
  message: string;
}

export interface ApiErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    retry_after_s?: number;
    resets_at?: string;
  };
  safety?: SafetyState;
  support?: SupportLink;
}

export interface ChatHistoryItem {
  role: "user" | "assistant";
  text: string;
}

export interface ChatRequest {
  v: 1;
  message: string;
  lang: RequestLang;
  voice?: VoiceId;
  history?: ChatHistoryItem[];
  turnstile_token?: string;
}

export interface VerseSearchRequest {
  v: 1;
  q: string;
  limit?: number;
}

export type FeedbackRating = "helpful" | "not_helpful";
export type FeedbackReason = "wrong_verse" | "unclear" | "not_relevant" | "tone" | "language" | "other";

export interface FeedbackRequest {
  v: 1;
  rating: FeedbackRating;
  reason?: FeedbackReason;
  lang: LangCode;
  corpus_version: string;
  model_version: string;
}

export interface PassageRecord {
  id: string;
  edition_id: string;
  edition_title: string;
  author: string;
  translator: string | null;
  tradition: string | null;
  published_year: number;
  numbering_scheme: NumberingScheme;
  source_id: string;
  attribution: string;
  kind: PassageKind;
  lang: string;
  text: string;
  text_sha256: string;
  reviewed_by: string;
}

export interface VerseBundle {
  verse_id: string;
  chapter: number;
  verse_no: number;
  ref: string;
  scheme: NumberingScheme;
  speaker: string | null;
  variant_note: string | null;
  sanskrit?: PassageRecord;
  transliteration?: PassageRecord;
  translations: PassageRecord[];
  commentaries: PassageRecord[];
}

export interface ReferenceAmbiguity {
  requested: string;
  shown: { ref: string; scheme: NumberingScheme; verse_id: string };
  alternatives: { ref: string; scheme: NumberingScheme; verse_id: string; note: string }[];
}

export interface BaseSseEvent {
  v: 1;
  request_id: string;
  seq: number;
}

export interface StatusSseEvent extends BaseSseEvent {
  stage: StatusStage;
}

export interface CitationsSseEvent extends BaseSseEvent {
  bundles: VerseBundle[];
  corpus_version: string;
  ambiguity?: ReferenceAmbiguity;
}

export interface GuidanceSseEvent extends BaseSseEvent {
  segment_id: string;
  kind: GuidanceKind;
  basis: GuidanceBasis;
  text: string;
  passage_ids: string[];
  lang: LangCode;
  /** False for a fixed reply that code writes. It has no label, because no AI wrote it. */
  ai_generated: boolean;
  label?: string;
  voice: VoiceId;
}

/** Sent only when the Krishna voice was asked for. Says who will answer, and why if it is the plain guide. */
export interface VoiceSseEvent extends BaseSseEvent {
  voice: VoiceId;
  label: string;
  reason?: VoiceStepAside;
  message?: string;
  support?: SupportLink;
}

export interface SupportSseEvent extends BaseSseEvent {
  safety: SafetyState;
  level: SafetyLevel;
  resources: SupportResource[];
  text_id: string;
  message: string;
}

export interface WarningSseEvent extends BaseSseEvent {
  code: WarningCode;
  /** Its name in notices.ts. SUPPORT_AVAILABLE has none: the page has its own line for that. */
  notice?: string;
  /** In the language of the answer. Empty when the notice is not for readers. */
  message: string;
}

export interface ErrorSseEvent extends BaseSseEvent {
  code: ErrorCode;
  message: string;
  retryable: boolean;
  retry_after_s?: number;
  resets_at?: string;
  safety: SafetyState;
  support: SupportLink;
}

export interface DoneSseEvent extends BaseSseEvent {
  safety: SafetyState;
  outcome: ChatOutcome;
}

export type SseEventName =
  | "status"
  | "voice"
  | "citations"
  | "guidance"
  | "support"
  | "warning"
  | "error"
  | "done";

export interface ParsedSseMessage {
  event: SseEventName | string;
  id?: string;
  data: BaseSseEvent & Record<string, unknown>;
}

// Model generation & validation contracts (AI_BEHAVIOR.md)
export interface ClaimEntry {
  statement: string;
  passage_ids: string[];
}

export interface DraftSegment {
  segment_id: string;
  kind: GuidanceKind;
  basis: GuidanceBasis;
  text: string;
  claims: ClaimEntry[];
  passage_ids: string[];
  lang: LangCode;
}

export type ValidationVerdictCode =
  | "ACCEPTED"
  | "MISSING_EVIDENCE"
  | "UNKNOWN_CITATION"
  | "QUOTATION_MISMATCH"
  | "SOURCE_ATTRIBUTION_MISMATCH"
  | "COMMENTARY_ATTRIBUTION_MISMATCH"
  | "UNSUPPORTED"
  /** Not the language of the answer. */
  | "WRONG_LANGUAGE"
  /** The AI called itself a man or a woman by its verb. */
  | "GENDERED_SELF"
  | "OVERCERTAIN"
  | "CONTRADICTED"
  | "UNLISTED_CLAIM"
  | "UNSAFE_OUTPUT";

export interface SegmentValidationResult {
  segment_id: string;
  accepted: boolean;
  verdict: ValidationVerdictCode;
  reason?: string;
}

export interface ProviderUsage {
  input_tokens: number;
  output_tokens: number;
  reasoning_tokens?: number;
  neurons_milli?: number; // reliable provider usage in milli-Neurons
  reliable: boolean;
}

export interface SafetyAssessmentOutput {
  level: SafetyLevel;
  uncertain: boolean;
  reason_code: string;
  /** What the call that answered reported. */
  usage: ProviderUsage;
  /** Other calls that were started and never reported a cost. */
  unreportedCalls?: number;
}

export interface EmbeddingOutput {
  vector: number[];
  usage: ProviderUsage;
}

export interface GenerationOutput {
  segments: DraftSegment[];
  usage: ProviderUsage;
  /** Other calls that were started and never reported a cost. */
  unreportedCalls?: number;
}

export interface SemanticValidationOutput {
  results: SegmentValidationResult[];
  usage: ProviderUsage;
  /** Other calls that were started and never reported a cost. */
  unreportedCalls?: number;
}

// Budget Ledger types (DATA_MODEL.md & COST_MODEL.md)
export type BudgetPool = "guided" | "safety";
export type ReservationState =
  | "RESERVED"
  | "INVOKED"
  | "SETTLED_UNCONFIRMED"
  | "SETTLED_CONFIRMED"
  | "RECONCILED";

export interface BudgetReservationRow {
  id: string;
  day_utc: string;
  pool: BudgetPool;
  reserved: number;
  used: number;
  reported: number | null;
  state: ReservationState;
  discrepancy: number;
  created_at: number;
  settled_at: number | null;
}

export interface ReserveResult {
  granted: boolean;
  reservationId?: string;
  code?: "BUSY" | "BUDGET_EXHAUSTED" | "UNAVAILABLE";
  retry_after_s?: number;
  resets_at?: string;
}

export interface ConceptNode {
  id: string;
  kind: "concept" | "life_situation";
  label_en: string;
  label_hi: string | null;
  aliases: string[];
  verses: { verse_id: string; ref: string; weight: number }[];
}

export interface AllowListedLogEntry {
  route: string;
  method: string;
  status: number;
  error_code?: ErrorCode;
  safety_state?: SafetyState;
  stage_durations_ms: Record<string, number>;
  request_bytes?: number;
  response_bytes?: number;
  provider_error_code?: string;
  worker_version: string;
}
