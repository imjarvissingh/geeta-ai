// Geeta AI — Protocol & Operational Constants (TRD.md, COST_MODEL.md, API_CONTRACT.md)

export const CONTRACT_VERSION = 1 as const;
export const WORKER_VERSION = "0.3.0-g2-local";

// Request & size limits (TRD.md & API_CONTRACT.md)
export const MAX_RAW_BODY_BYTES = 16_384;
export const MAX_MESSAGE_CHARS = 1_500;
export const MAX_HISTORY_TURNS = 6;
export const MAX_HISTORY_ITEM_CHARS = 1_000;
export const MAX_SEARCH_QUERY_CHARS = 200;
export const MAX_SEARCH_LIMIT = 20;
export const DEFAULT_SEARCH_LIMIT = 10;

// Rate & session limits (API_CONTRACT.md)
export const SESSION_COOKIE_NAME = "__Host-geeta_sid";
export const SESSION_TTL_SECONDS = 3600;
export const SESSION_ATTEMPTS_PER_HOUR = 30;
export const SESSION_TURNS_PER_HOUR = 10;
export const ADDRESS_REQUESTS_PER_MINUTE = 60; // enforced by the ADDRESS_LIMITER binding in wrangler.toml
export const SESSION_FEEDBACK_PER_HOUR = 30;
// One address in one UTC day (ADR-029). The day's budget is a few hundred answers for everyone together.
/** Answers, or messages, after which an address may use only the first half of the day's budget. */
export const ADDRESS_ANSWERS_SHARE = 20;
export const ADDRESS_MESSAGES_SHARE = 60;
/** After this many, messages from the address get helplines and verses but no AI call. */
export const ADDRESS_MESSAGES_PER_DAY = 300;

// Shared deadline & stage ceilings in ms (API_CONTRACT.md)
export const TOTAL_REQUEST_DEADLINE_MS = 40_000;
export const SETTLEMENT_RESERVE_MS = 1_000;
export const MIN_REMAINING_FOR_GENERATION_MS = 12_000;
export const HEARTBEAT_INTERVAL_MS = 2_000;

export const STAGE_CEILINGS_MS = {
  safety: 4_000,
  matter: 4_000,
  embedding: 2_000,
  vector: 1_000,
  generation: 20_000,
  voice_sorting: 4_000,
  voice_picking: 4_000,
  validation: 20_000, // was 8 s, until both tries at one check took 12 s and more (2026-12-30)
} as const;

// Now and then a model call gets stuck, and one stuck call used to cost the visitor the whole answer. A call that takes
// longer than this is asked a second time, and whichever answers first is used. Usual times and stuck calls: ADR-033.
export const SECOND_ANSWER_AFTER_MS = 5_000;
export const SECOND_CHECK_AFTER_MS = 3_000;

// Provisional Neuron rates per 1,000,000 tokens (COST_MODEL.md, example Gemma-4 / BGE-M3 rates)
// Stored as milli-Neurons (1 Neuron = 1,000 milli-Neurons) in the budget ledger.
export const MILLI_NEURONS_PER_NEURON = 1_000;

export const PROVISIONAL_RATES = {
  chatInputPerMillion: 9_091,
  chatOutputPerMillion: 27_273,
  embeddingInputPerMillion: 1_075,
  chatOverheadBytes: 512, // instructions and chat formatting, in tokens
  // The four output limits match max_tokens in ai/provider-port.ts. A test compares them.
  safetyMaxOutputTokens: 30,
  matterMaxOutputTokens: 60,
  generationMaxOutputTokens: 600,
  validationMaxOutputTokens: 200,
  sorterMaxOutputTokens: 60,
  pickerMaxOutputTokens: 20,
  safetyMargin: 1.0,
} as const;

// Default daily pools in milli-Neurons (8,000 guided + 1,000 safety = 9,000 < 10,000 free limit)
export const DEFAULT_GUIDED_POOL_MILLI = 8_000 * MILLI_NEURONS_PER_NEURON;
export const DEFAULT_SAFETY_POOL_MILLI = 1_000 * MILLI_NEURONS_PER_NEURON;

// Standard Bhagavad Gita verse counts per chapter (ch13-34 = 700 verses; ch13-35 = 701 verses)
export const CHAPTER_VERSE_COUNTS_CH13_34: Readonly<Record<number, number>> = {
  1: 47, 2: 72, 3: 43, 4: 42, 5: 29, 6: 47,
  7: 30, 8: 28, 9: 34, 10: 42, 11: 55, 12: 20,
  13: 34, 14: 27, 15: 20, 16: 24, 17: 28, 18: 78,
};

export const CHAPTER_VERSE_COUNTS_CH13_35: Readonly<Record<number, number>> = {
  ...CHAPTER_VERSE_COUNTS_CH13_34,
  13: 35,
};

/** The one label over everything an AI wrote. Naming each paragraph by its kind made a short answer look like a form. */
export const AI_LABEL = { en: "Written by AI", hi: "AI का लिखा हुआ", hinglish: "AI ka likha hua" } as const;
