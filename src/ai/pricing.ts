// Geeta AI — Byte-Based Bounded Inference Pricing (COST_MODEL.md, ADR-017, FEAF-006, EVAL-181, EVAL-182)
import { MILLI_NEURONS_PER_NEURON, PROVISIONAL_RATES } from "../shared/constants.js";

export type ReasoningBillingMode = "none" | "included_in_max_tokens" | "unknown";

export interface ModelPricingConfig {
  modelVersion: string;
  reasoningBilling: ReasoningBillingMode;
  chatInputPerMillion?: number;
  chatOutputPerMillion?: number;
  embeddingInputPerMillion?: number;
  safetyMargin?: number;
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

export function priceStage1Milli(
  safetyPrompt: string,
  embedText: string | null,
  cfg?: Partial<ModelPricingConfig>
): number {
  const safetyMilli = priceChatCallMilli(safetyPrompt, PROVISIONAL_RATES.safetyMaxOutputTokens, cfg);
  const embedMilli = embedText ? priceEmbeddingCallMilli(embedText, cfg) : 0;
  return safetyMilli + embedMilli;
}

export function priceStage2GenerationAndValidationMilli(
  generationPrompt: string,
  evidenceText: string,
  cfg?: Partial<ModelPricingConfig>
): number {
  const genMilli = priceChatCallMilli(generationPrompt, PROVISIONAL_RATES.generationMaxOutputTokens, cfg);
  // Validator input is evidence bytes + max draft output bytes (approx 4 bytes/token worst case)
  const valInputApprox = evidenceText + "x".repeat(PROVISIONAL_RATES.generationMaxOutputTokens * 2);
  const valMilli = priceChatCallMilli(valInputApprox, PROVISIONAL_RATES.validationMaxOutputTokens, cfg);
  return genMilli + valMilli;
}
