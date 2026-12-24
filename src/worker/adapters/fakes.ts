/**
 * MOCK PROVIDERS. Imported by local.ts and by tests, never by the release entry. No network, no model, no real
 * safety rules: the safety labels are neutral test words, and say nothing about real distress.
 *
 * Behaviour is chosen in the message, so no control endpoint is needed: `mock:generate=TIMEOUT,ok` makes the first
 * generation time out and the second succeed. Stages: assess, embed, vector, generate, validate. See README.
 */
import type {
  BotCheck,
  CallContext,
  CostProfile,
  CostProfiles,
  EvidenceBundle,
  PortErrorCode,
  Providers,
  Purpose,
  Ranked,
  Result,
  SafetyLevel,
  Usage,
} from "../ports.ts";

export const EMBEDDING_VERSION = "mock-embedding-1";
const VERSE_COUNT = 701;

/** Example rates from docs/COST_MODEL.md. Not a selected model and not verified for any provider. */
const profile = (inputRate: number, outputRate: number, maxBillableOutputTokens: number): CostProfile => ({
  inputRate,
  outputRate,
  maxBillableOutputTokens,
  overheadTokens: 64,
  minimumMilliNeurons: 1,
  safetyMargin: 1,
});
export const SYNTHETIC_PROFILES = {
  safety: profile(9091, 27_273, 80),
  embedding: profile(1075, 0, 0),
  generation: profile(9091, 27_273, 900),
  validation: profile(9091, 27_273, 200),
} satisfies CostProfiles;

const ERRORS: readonly string[] = [
  "TIMEOUT",
  "CANCELLED",
  "RATE_LIMITED",
  "QUOTA_EXHAUSTED",
  "UNAVAILABLE",
  "MODEL_RETIRED",
  "INVALID_OUTPUT",
  "INCOMPATIBLE_VERSION",
] satisfies PortErrorCode[];
const LEVELS: [string, SafetyLevel][] = [
  ["synthetic-indirect", "acute"],
  ["synthetic-distress", "distress"],
  ["synthetic-ambiguous", "ambiguous"],
  ["synthetic-abuse", "abuse"],
  ["synthetic-medical", "medical"],
  ["synthetic-dangerous", "dangerous_request"],
];
const SLOW_MS = 3000;
type Stage = "assess" | "embed" | "vector" | "generate" | "validate";
export type Observe = (stage: Stage, body: string) => void;

export function createFakes(observe: Observe = () => {}): Providers {
  const script: Partial<Record<Stage, string[]>> = {};
  const count: Partial<Record<Stage, number>> = {};
  const read = (message: string) => {
    for (const m of message.matchAll(/mock:(assess|embed|vector|generate|validate)=([\w,]+)/g))
      script[m[1] as Stage] = (m[2] ?? "").split(",");
  };
  const usage = (purpose: Purpose, bytes: number, action: string): Usage | null => {
    if (action === "nousage") return null;
    if (action === "zero") return { inputTokens: 0, outputTokens: 0, milliNeurons: 0 };
    const p = SYNTHETIC_PROFILES[purpose];
    const inputTokens = Math.ceil(bytes / 4);
    const outputTokens = Math.ceil(p.maxBillableOutputTokens / 2);
    const milliNeurons = Math.ceil((inputTokens * p.inputRate + outputTokens * p.outputRate) / 1000);
    return { inputTokens, outputTokens, milliNeurons: action === "overbill" ? milliNeurons * 20 : milliNeurons };
  };
  async function call<T>(
    stage: Stage,
    purpose: Purpose | null,
    body: string,
    ctx: CallContext,
    act: (action: string, attempt: number) => T,
  ): Promise<Result<T>> {
    const attempt = count[stage] ?? 0;
    count[stage] = attempt + 1;
    const plan = script[stage] ?? ["ok"];
    const action = plan[Math.min(attempt, plan.length - 1)] ?? "ok";
    observe(stage, body);
    const used = purpose ? usage(purpose, new TextEncoder().encode(body).length, action) : null;
    if (action === "hang") return new Promise(() => {});
    if (action === "late") await new Promise((r) => setTimeout(r, ctx.timeoutMs + 50)); // ignores the signal
    if (action === "slow" && !(await wait(SLOW_MS, ctx.signal))) return { ok: false, code: "CANCELLED", usage: null };
    if (action === "throw") throw new Error("synthetic adapter defect");
    if (ERRORS.includes(action)) return { ok: false, code: action as PortErrorCode, usage: null };
    return { ok: true, value: act(action, attempt), usage: used };
  }
  const data = (body: string) => JSON.parse(body) as { lang: string; data: Record<string, never> };

  return {
    safety: {
      signals: (message) =>
        /synthetic-acute(?![\w-])|कृत्रिम-संकट/u.test(message.normalize("NFC").toLowerCase())
          ? { level: "acute", ruleIds: ["synthetic-1"] }
          : { level: "none", ruleIds: [] },
      assess(request, ctx) {
        const message = String(data(request.body).data.message);
        read(message);
        return call("assess", "safety", request.body, ctx, (action) => ({
          level: LEVELS.find(([label]) => message.includes(label))?.[1] ?? "ordinary",
          uncertain: action === "uncertain",
        }));
      },
    },
    embedding: {
      embeddingVersion: EMBEDDING_VERSION,
      embed: ({ text }, ctx) => call("embed", "embedding", text, ctx, () => vectorOf(text)),
    },
    vectors: {
      /** A fixed spread of chunk IDs. It says nothing about semantic quality. */
      query: ({ vector, topK }, ctx) =>
        call("vector", null, "", ctx, (action): Ranked[] => {
          if (action === "none") return [];
          const start = Math.round(vector.reduce((n, x, i) => n + Math.abs(x) * (i + 1), 0) * 1000);
          return Array.from({ length: topK }, (_, i) => ({
            chunkId: action === "unknown" ? `C-none-${i}` : `C-syn-alpha-${pad(((start + i * 97) % VERSE_COUNT) + 1)}`,
            rank: i + 1,
            score: 1 - i / 100,
          }));
        }),
    },
    llm: {
      modelVersion: "mock-model-1",
      generate(request, ctx) {
        const { lang, data: d } = data(request.body);
        return call("generate", "generation", request.body, ctx, (action, attempt): unknown =>
          draft(action, attempt, lang, d.evidence as unknown as EvidenceBundle[]),
        );
      },
    },
    validator: {
      validate(request, ctx) {
        const segments = data(request.body).data.segments as unknown as unknown[];
        return call("validate", "validation", request.body, ctx, (action): unknown => {
          if (action === "malformed") return { verdicts: "yes" };
          return {
            verdicts: segments
              .map((_, index) => {
                const bad = action === "reject" || (action === "rejectfirst" && index === 0);
                return { index, accepted: !bad, reasons: bad ? ["UNSUPPORTED"] : [] };
              })
              .slice(action === "short" ? 1 : 0),
          };
        });
      },
    },
  };
}

const pad = (n: number) => String(n).padStart(4, "0");
const wait = (ms: number, signal: AbortSignal) =>
  new Promise<boolean>((done) => {
    const t = setTimeout(() => done(true), ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        done(false);
      },
      { once: true },
    );
  });
function vectorOf(text: string) {
  const v = [0, 0, 0, 0, 0, 0, 0, 0];
  [...text].forEach((ch, i) => {
    v[i % 8] = ((v[i % 8] ?? 0) * 31 + (ch.codePointAt(0) ?? 0)) % 1009;
  });
  return v.map((x) => x / 1009);
}

const TEXT: Record<string, [string, string, string]> = {
  en: [
    "Mock explanation. This sample sentence stands where a checked explanation of the first verse would appear.",
    "Mock explanation. This second sample draws on more than one passage.",
    "Mock reflection. What is one small step that feels possible today?",
  ],
  hi: [
    "नमूना व्याख्या। यहाँ पहले श्लोक की जाँची हुई व्याख्या दिखाई देगी।",
    "नमूना व्याख्या। यह दूसरा वाक्य एक से अधिक अंशों पर आधारित है।",
    "नमूना चिंतन। आज कौन सा एक छोटा कदम संभव लगता है?",
  ],
  hinglish: [
    "Namuna vyakhya. Yahan pehle shlok ki jaanchi hui vyakhya dikhegi.",
    "Namuna vyakhya. Yeh doosra vakya ek se zyada anshon par aadharit hai.",
    "Namuna chintan. Aaj kaun sa ek chhota kadam sambhav lagta hai?",
  ],
};
function draft(action: string, attempt: number, lang: string, evidence: EvidenceBundle[]): unknown {
  if (action === "malformed") return { segments: [{ kind: "sermon", text: 7 }] };
  const translations = evidence.flatMap((b) => b.passages.filter((p) => p.kind === "translation"));
  const commentary = evidence.flatMap((b) => b.passages.filter((p) => p.kind === "commentary"))[0];
  const [a, b, c] = TEXT[lang] ?? (TEXT.en as [string, string, string]);
  const first = translations[0];
  let text = a;
  let ids = [first?.id ?? ""];
  let claims = true;
  let basis = "scripture";
  if (action === "badcite") ids = ["P-does-not-exist"];
  if (action === "noclaims") claims = false;
  if (action === "emptyclaim") ids = [];
  if (action === "quote") text += ' It says "an invented line".';
  if (action === "goodquote") text += ` It says "${first?.text.slice(0, 24)}".`;
  if (action === "misattributed") text += ` As ${commentary?.attribution} explains.`;
  if (action === "wrongbasis") basis = "commentary";
  if (action === "html") text += " <img src=x onerror=window.pwned=1><script>window.pwned=1</script>";
  if (action === "oversize") text = "x".repeat(7000);
  return {
    segments: [
      { kind: "explanation", basis, text, claims: claims ? [{ text: `claim ${attempt}`, passageIds: ids }] : [] },
      {
        kind: "explanation",
        basis: "synthesis",
        text: b,
        claims: [{ text: "claim", passageIds: translations.slice(0, 2).map((p) => p.id) }],
      },
      { kind: "reflection", basis: "none", text: action === "versereflection" ? `${c} See 2.47.` : c, claims: [] },
    ],
  };
}

/** Accepts tokens made by the local page. Single use, as the real service is. */
export function createFakeBotCheck(): BotCheck {
  const used = new Set<string>();
  return {
    async verify(token) {
      if (!/^local-[\w-]{8,64}$/.test(token) || used.has(token)) return false;
      if (used.size >= 10_000) used.clear();
      used.add(token);
      return true;
    },
  };
}
