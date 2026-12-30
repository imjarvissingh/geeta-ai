// Geeta AI — Byte-Based Bounded Inference Pricing (COST_MODEL.md, ADR-017, FEAF-006, EVAL-181, EVAL-182)
import { CALLS_MAX, SAFETY_MODEL } from "./safety-check.js";
import { ABOUT_MAX_CHARS, MATTER_PROMPT } from "../retrieval/matters.js";
import { MILLI_NEURONS_PER_NEURON, PROVISIONAL_RATES } from "../shared/constants.js";

export type ReasoningBillingMode = "none" | "included_in_max_tokens" | "unknown";

export interface ModelPricingConfig {
  modelVersion: string;
  reasoningBilling: ReasoningBillingMode;
  chatInputPerMillion?: number;
  chatOutputPerMillion?: number;
  embeddingInputPerMillion?: number;
  /** The safety check may run on a model of its own. Falls back to the chat rates. */
  safetyInputPerMillion?: number;
  safetyOutputPerMillion?: number;
  safetyMargin?: number;
}

/**
 * Neurons per million tokens, from Cloudflare's price list. Checked on 2026-12-29 against this account's own
 * Workers AI usage totals, which match for the three used until then (COST_MODEL.md).
 */
export const MODEL_RATES: Readonly<Record<string, { input: number; output: number }>> = {
  "@cf/google/gemma-4-26b-a4b-it": { input: 9_091, output: 27_273 },
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast": { input: 26_668, output: 204_805 },
  "@cf/meta/llama-3.1-8b-instruct-fast": { input: 4_119, output: 34_868 },
  "@cf/baai/bge-m3": { input: 1_075, output: 0 },
};

/** Cost settings for the live models, or null when a price is unknown and spending cannot be bounded (CST-04). */
export function livePricingConfig(
  modelVersion: string,
  reasoningBilling: ReasoningBillingMode,
  safetyModel: string = SAFETY_MODEL
): ModelPricingConfig | null {
  const chat = MODEL_RATES[modelVersion];
  const safety = MODEL_RATES[safetyModel];
  if (!chat || !safety) return null;
  return {
    modelVersion,
    reasoningBilling,
    chatInputPerMillion: chat.input,
    chatOutputPerMillion: chat.output,
    safetyInputPerMillion: safety.input,
    safetyOutputPerMillion: safety.output,
  };
}

/**
 * Workers AI often reports tokens but no Neurons. Fill the Neurons in from the price list, so a finished turn is
 * charged what it cost and not its whole reservation. A model without a listed price stays unreported.
 */
export function withPricedUsage(ai: Ai): Ai {
  const run = async (model: string, ...rest: unknown[]): Promise<unknown> => {
    const res = await (ai.run as (...args: unknown[]) => Promise<unknown>).call(ai, model, ...rest);
    const usage = (res as { usage?: { prompt_tokens?: number; completion_tokens?: number; neurons?: number } } | null)?.usage;
    const rates = MODEL_RATES[model];
    if (!usage || !rates || (usage.neurons ?? 0) > 0 || !((usage.prompt_tokens ?? 0) > 0)) return res;
    // A model that writes also charges for what it wrote. Without that number the cost is unknown, not zero.
    if (rates.output > 0 && usage.completion_tokens === undefined) return res;
    const neurons = (usage.prompt_tokens! * rates.input + (usage.completion_tokens ?? 0) * rates.output) / 1_000_000;
    return { ...(res as object), usage: { ...usage, neurons } };
  };
  return { run } as unknown as Ai;
}

const utf8Encoder = new TextEncoder();

export function utf8ByteLength(text: string): number {
  return utf8Encoder.encode(text).byteLength;
}

/** CST-04 / EVAL-182: Refuse to enable chat if configured model has unknown reasoning-token billing. */
export function isModelCostBoundable(cfg: ModelPricingConfig): { ok: boolean; reason?: string } {
  if (cfg.reasoningBilling === "unknown") {
    return {
      ok: false,
      reason: "Configured model has unknown reasoning-token billing; chat stays disabled (CST-04).",
    };
  }
  return { ok: true };
}

/**
 * Compute upper bound in milli-Neurons for one chat/safety/validator call from actual UTF-8 input bytes.
 * 1 token per byte is the provisional upper bound (COST_MODEL.md).
 */
export function priceChatCallMilli(
  inputText: string,
  maxOutputTokens: number,
  cfg?: Partial<ModelPricingConfig>
): number {
  const inputRate = cfg?.chatInputPerMillion ?? PROVISIONAL_RATES.chatInputPerMillion;
  const outputRate = cfg?.chatOutputPerMillion ?? PROVISIONAL_RATES.chatOutputPerMillion;
  const margin = Math.max(1, cfg?.safetyMargin ?? PROVISIONAL_RATES.safetyMargin);
  const inputBytes = utf8ByteLength(inputText) + PROVISIONAL_RATES.chatOverheadBytes;

  // Neurons = (inputBytes * inputRate + maxOutputTokens * outputRate) / 1_000_000
  // milli-Neurons = ceil(Neurons * 1000 * margin)
  const neurons = (inputBytes * inputRate + maxOutputTokens * outputRate) / 1_000_000;
  return Math.max(1, Math.ceil(neurons * MILLI_NEURONS_PER_NEURON * margin));
}

export function priceEmbeddingCallMilli(
  inputText: string,
  cfg?: Partial<ModelPricingConfig>
): number {
  const embRate = cfg?.embeddingInputPerMillion ?? PROVISIONAL_RATES.embeddingInputPerMillion;
  const margin = Math.max(1, cfg?.safetyMargin ?? PROVISIONAL_RATES.safetyMargin);
  const inputBytes = utf8ByteLength(inputText) + 64;
  const neurons = (inputBytes * embRate) / 1_000_000;
  return Math.max(1, Math.ceil(neurons * MILLI_NEURONS_PER_NEURON * margin));
}

/** The most that one contextual safety call can cost. */
export function priceSafetyCallMilli(safetyPrompt: string, cfg?: Partial<ModelPricingConfig>): number {
  return priceChatCallMilli(safetyPrompt, PROVISIONAL_RATES.safetyMaxOutputTokens, {
    ...cfg,
    chatInputPerMillion: cfg?.safetyInputPerMillion ?? cfg?.chatInputPerMillion,
    chatOutputPerMillion: cfg?.safetyOutputPerMillion ?? cfg?.chatOutputPerMillion,
  });
}

/** The most that one call to read what a message is about can cost. */
export function priceMatterCallMilli(message: string, cfg?: Partial<ModelPricingConfig>): number {
  return priceChatCallMilli(MATTER_PROMPT + message, PROVISIONAL_RATES.matterMaxOutputTokens, cfg);
}

/** The search by meaning goes by the message, or by the short line that says what it is about. */
export function priceSearchEmbeddingMilli(message: string, cfg?: Partial<ModelPricingConfig>): number {
  return priceEmbeddingCallMilli(message + "x".repeat(ABOUT_MAX_CHARS), cfg);
}

/** The danger check, and for a message that is searched for (not null) the reading and the search by meaning. */
export function priceStage1Milli(
  safetyPrompt: string,
  searchText: string | null,
  cfg?: Partial<ModelPricingConfig>
): number {
  const safetyMilli = priceSafetyCallMilli(safetyPrompt, cfg);
  const searchMilli = searchText ? priceMatterCallMilli(searchText, cfg) * CALLS_MAX + priceSearchEmbeddingMilli(searchText, cfg) : 0;
  return safetyMilli * CALLS_MAX + searchMilli;
}

/** The most that one call to write an answer can cost. */
export function priceGenerationCallMilli(generationPrompt: string, cfg?: Partial<ModelPricingConfig>): number {
  return priceChatCallMilli(generationPrompt, PROVISIONAL_RATES.generationMaxOutputTokens, cfg);
}

/** The most that one call to check an answer can cost. */
export function priceValidationCallMilli(evidenceText: string, cfg?: Partial<ModelPricingConfig>): number {
  // Validator input is evidence bytes + max draft output bytes at 4 bytes per token
  const valInputApprox = evidenceText + "x".repeat(PROVISIONAL_RATES.generationMaxOutputTokens * 4);
  return priceChatCallMilli(valInputApprox, PROVISIONAL_RATES.validationMaxOutputTokens, cfg);
}

/** Both calls may be asked twice when the first one is stuck, so both are reserved twice. */
export function priceStage2GenerationAndValidationMilli(
  generationPrompt: string,
  evidenceText: string,
  cfg?: Partial<ModelPricingConfig>
): number {
  return (priceGenerationCallMilli(generationPrompt, cfg) + priceValidationCallMilli(evidenceText, cfg)) * CALLS_MAX;
}
