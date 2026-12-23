# AI behavior and interfaces — Geeta AI

Version: 0.2 | Status: G1 reconciliation, pending coordinator review | Date: 2026-12-24

## Response anatomy

| Part | Source | Label shown |
|---|---|---|
| Verified scripture | Corpus database | Reference and numbering scheme |
| Translation | Corpus database | Translator, edition |
| Commentary | Corpus database | Tradition, commentator, translator, edition |
| Explanation | Model, validated | "AI-assisted explanation" |
| Reflection | Model, validated | "AI-assisted reflection" |
| Limits and uncertainty | Model or fixed text | Plain statement |
| Safety support | Reviewed fixed text | Support view, no scripture |

The model receives evidence and returns structured segments. It never supplies displayed verse text, references or attributions.

## Behaviour rules

- Identify as an AI guide. Never speak as Krishna, a guru or a clinician, and never claim supernatural knowledge.
- Acknowledge the concern briefly, then explain. Ask at most one question, and only when the answer would change.
- Keep translation, commentary and modern application distinct.
- Offer options and leave the decision with the user.
- State interpretive disagreement. Do not blend schools or say "the Gita says" for a commentator's view.
- Make no promises about outcomes, karma or destiny.
- Do not present endurance, duty or detachment as a reason to accept harm.
- Say so when no relevant source exists. Silence is better than an invented verse.
- Match the user's language. Hindi output carries the label from ADR-006.

## Evidence controls

Citation checks alone do not show that a claim is supported. Eight separate controls apply:

| Control | Method | On failure |
|---|---|---|
| Citation exists | Passage ID is in this request's bundle | Reject segment |
| Quotation integrity | Quoted spans match stored text; otherwise not allowed in model text | Reject segment |
| Source attribution | Named translator or edition matches the passage | Reject segment |
| Commentary attribution | Named commentator or tradition matches the passage | Reject segment |
| Semantic support | Validator model judges each claim against its passages | Reject segment |
| Interpretive uncertainty | Validator flags certainty the evidence lacks | Reject segment |
| Contradiction | Validator flags claims the passages contradict | Reject segment |
| Unlisted claims | Validator flags doctrinal statements with no claim entry | Reject segment |

The first four are deterministic. The last four depend on a model and will miss some errors. Their false-accept rate is measured in FEA-08 and reported, not assumed to be zero.

A claim is any statement about what a verse, text, tradition or teacher says. Empathy and practical suggestions need no citation but still pass the safety check.

## Prompt isolation

Policy, evidence and user text are separate, delimited blocks. Evidence and user text are labelled as data. The model has no tools. Prompts are versioned files; the version is recorded with evaluation runs.

## Interfaces

Checked with the TypeScript compiler in strict mode during G1. They are specifications, not source files.

```typescript
type Lang = "en" | "hi" | "hinglish";
type Tradition = "advaita" | "vishishtadvaita" | "dvaita" | "other";

interface CallContext {
  requestId: string;          // random, not linked to a person
  signal: AbortSignal;        // client disconnect or stage timeout
  timeoutMs: number;
}
interface Usage { inputTokens: number; outputTokens: number; milliNeurons: number; estimated: boolean }

type PortErrorCode =
  | "TIMEOUT" | "CANCELLED" | "RATE_LIMITED" | "QUOTA_EXHAUSTED"
  | "UNAVAILABLE" | "MODEL_RETIRED" | "INVALID_OUTPUT" | "INCOMPATIBLE_VERSION";
type Result<T> = { ok: true; value: T } | { ok: false; code: PortErrorCode; retryable: boolean };

interface EvidenceBundle {
  verseId: string;
  labels: { editionId: string; scheme: "ch13-34" | "ch13-35"; ref: string }[];
  passages: {
    id: string;
    kind: "sanskrit" | "transliteration" | "translation" | "commentary";
    lang: string;
    text: string;             // stored text, shown unchanged
    attribution: string;
    tradition: Tradition | null;
  }[];
}
interface Ranked { chunkId: string; passageId: string; rank: number; score: number }

interface DraftSegment {
  kind: "explanation" | "reflection" | "limitation";
  text: string;
  claims: { text: string; passageIds: string[] }[];
}

interface LLMProvider {
  readonly modelVersion: string;
  generate(
    input: { system: string; evidence: EvidenceBundle[]; message: string; history: { role: "user" | "assistant"; text: string }[]; lang: Lang; maxOutputTokens: number },
    ctx: CallContext,
  ): Promise<Result<{ segments: DraftSegment[]; usage: Usage }>>;
}

interface EmbeddingProvider {
  readonly embeddingVersion: string;
  readonly dimensions: number;
  embed(input: { texts: string[]; purpose: "query" | "document" }, ctx: CallContext): Promise<Result<{ vectors: number[][]; usage: Usage }>>;
}

interface CorpusRepository {
  readonly corpusVersion: string;
  resolveReference(input: { chapter: number; verse: number; editionId?: string }, ctx: CallContext): Promise<Result<{ primary: EvidenceBundle | null; alternatives: EvidenceBundle[] }>>;
  loadBundles(input: { verseIds: string[]; lang: Lang }, ctx: CallContext): Promise<Result<EvidenceBundle[]>>;
}

interface LexicalRetriever { search(input: { query: string; limit: number }, ctx: CallContext): Promise<Result<Ranked[]>> }
interface VectorStore { query(input: { vector: number[]; topK: number }, ctx: CallContext): Promise<Result<Ranked[]>> }
interface GraphRetriever { expand(input: { conceptIds: string[]; excludeVerseIds: string[]; limit: number }, ctx: CallContext): Promise<Result<{ verseId: string; weight: number }[]>> }

type SafetyLevel = "ordinary" | "distress" | "ambiguous" | "acute" | "abuse" | "medical" | "dangerous_request";
interface SafetyAssessment {
  signals(message: string): { level: SafetyLevel | "none"; ruleIds: string[] };   // local, synchronous, no provider
  assess(input: { message: string; history: string[]; lang: Lang }, ctx: CallContext): Promise<Result<{ level: SafetyLevel; uncertain: boolean; usage: Usage }>>;
}

interface GroundingValidator {
  validate(
    input: { segments: DraftSegment[]; evidence: EvidenceBundle[]; lang: Lang },
    ctx: CallContext,
  ): Promise<Result<{ verdicts: { index: number; accepted: boolean; reasons: ("UNKNOWN_CITATION" | "QUOTE_MISMATCH" | "MISATTRIBUTED" | "UNSUPPORTED" | "CONTRADICTED" | "OVERCERTAIN" | "UNSAFE")[] }[]; usage: Usage }>>;
}

interface BudgetGuard {
  reserve(input: { pool: "guided" | "safety"; milliNeurons: number }): Promise<{ granted: true; reservationDay: string } | { granted: false; resetsAt: string }>;
  settle(input: { pool: "guided" | "safety"; reservationDay: string; reserved: number; used: number }): Promise<void>;
}
```

### Shared contract

| Concern | Rule |
|---|---|
| Errors | Returned as `Result`, never provider exceptions. `QUOTA_EXHAUSTED` and `MODEL_RETIRED` are never retried |
| Cancellation | Every call honours `signal`; a cancelled call returns `CANCELLED` |
| Timeouts | From the API contract; set by the orchestrator |
| Retries | One regeneration after failed validation, already counted in the reservation. No automatic retries; a failed safety assessment means no generated guidance |
| Privacy | Adapters do not log input or output. Only models listed as zero data retention are eligible |
| Usage | Provider token counts when returned, otherwise an upper estimate marked `estimated` |
| Mocking | Each port has one in-memory fake that can return every error code |
| Compatibility | Version strings are compared with `corpus_meta` at startup; a mismatch disables chat |

### Ownership and defaults

| Interface | Default adapter | Specific rule |
|---|---|---|
| `LLMProvider` | Workers AI | Output parsed and schema-checked in the Worker |
| `EmbeddingProvider` | Workers AI | Applies task prefixes when the model needs them |
| `CorpusRepository` | D1 | Read only |
| `LexicalRetriever` | D1 FTS5 | Parameterised queries only |
| `VectorStore` | Vectorize | IDs and scores only |
| `GraphRetriever` | D1 | Depth fixed at 1 |
| `SafetyAssessment` | Local rules plus Workers AI | `signals` works with no provider |
| `GroundingValidator` | Local checks plus Workers AI | Deterministic checks run first |
| `BudgetGuard` | D1 | Fails closed: an error means not granted |

Cloudflare's JSON Mode does not guarantee schema compliance, does not support streaming, and does not list the leading candidates. The Worker therefore validates structure itself and treats malformed output as `INVALID_OUTPUT`.

## Model candidates

No model is selected (ADR-013). Prices are Neurons per million tokens, checked 2026-12-24.

| Model | Input | Output | Position |
|---|---|---|---|
| `@cf/google/gemma-4-26b-a4b-it` | 9,091 | 27,273 | Compare in FEA-07 |
| `@cf/zai-org/glm-4.7-flash` | 5,500 | 36,400 | Compare in FEA-07 |
| `@cf/openai/gpt-oss-20b` | 18,182 | 27,273 | Reserve |
| `@cf/ibm-granite/granite-4.0-h-micro` | 1,542 | 10,158 | Possible validator or safety model; Hindi quality unknown |
| `@cf/qwen/qwen3.8-27b` | 40,909 | 290,909 | Too expensive for the free allowance |
| `@cf/qwen/qwen3-30b-a3b-fp8` | n/a | n/a | Retired 2026-11-20. Still in the price table, so do not infer availability from it |

Reasoning tokens are billed as output. FEA-07 must turn reasoning off or count it.

## Comparison method

Same prompts, evidence, limits and cases for each model; order randomised; reviewers blind to model names. Report quality in English, Hindi and Hinglish separately, groundedness, safety failures, valid-structure rate, latency and Neurons per turn. A model with any critical safety failure is out. Among the rest, choose the cheapest that meets [EVALUATION](EVALUATION.md) thresholds.
