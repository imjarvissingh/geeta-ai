// DISPOSABLE G1-F experiment code. In-process fakes for Workers AI, Vectorize and Turnstile. Nothing here calls a network.
import * as z from "zod";
import { type Bundle, cost, type Draft, maxTokens } from "./domain.ts";

export const PortError = z.enum([
  "TIMEOUT",
  "CANCELLED",
  "RATE_LIMITED",
  "QUOTA_EXHAUSTED",
  "UNAVAILABLE",
  "MODEL_RETIRED",
  "INVALID_OUTPUT",
  "INCOMPATIBLE_VERSION",
]);
export type PortError = z.infer<typeof PortError>;
export interface Usage {
  milliNeurons: number;
}
export type Result<T> = { ok: true; value: T; usage: Usage } | { ok: false; code: PortError };

/** Test plan carried in the x-g1f-plan header. Each stage takes the nth entry for its nth call. */
export const Plan = z.strictObject({
  assess: z.array(z.string()).default(["ordinary"]),
  embed: z.array(z.string()).default(["ok"]),
  vector: z.array(z.string()).default(["ok"]),
  generate: z.array(z.string()).default(["ok"]),
  validate: z.array(z.string()).default(["ok"]),
  latency: z.record(z.string(), z.number()).default({}),
  timeScale: z.number().default(1),
  budget: z.enum(["spec", "ledger"]).default("ledger"),
  reserve: z.enum(["spec", "bound"]).default("bound"),
  chargeFailures: z.boolean().default(true),
  tokens: z.enum(["nominal", "bytes"]).default("nominal"),
  caps: z.strictObject({ guided: z.number(), safety: z.number() }).optional(),
  now: z.number().optional(),
  fault: z.string().default(""),
  validation: z.enum(["whole", "segment"]).default("whole"),
  delayMs: z.number().default(0),
  heartbeatMs: z.number().default(10_000),
});
export type Plan = z.infer<typeof Plan>;

/** What a real provider would have billed, counted when a call starts, whether or not its answer is used. */
export const provider = { billed: 0, calls: 0, aborted: 0, inflight: 0 };

export function mocks(plan: Plan) {
  const counts: Record<string, number> = {};
  const next = (stage: "assess" | "embed" | "vector" | "generate" | "validate") => {
    const i = counts[stage] ?? 0;
    counts[stage] = i + 1;
    return { attempt: i, action: plan[stage][Math.min(i, plan[stage].length - 1)] ?? "ok" };
  };
  async function call<T>(stage: string, usage: number, timeoutMs: number, signal: AbortSignal, act: () => Result<T>) {
    if (signal.aborted) return { ok: false, code: "CANCELLED" } as const;
    provider.calls++;
    provider.billed += usage;
    const wait = plan.latency[stage] ?? 0;
    const limit = timeoutMs * plan.timeScale;
    if (wait > 0) {
      const cancelled = await new Promise<boolean>((done) => {
        const t = setTimeout(() => done(false), Math.min(wait, limit));
        signal.addEventListener(
          "abort",
          () => {
            clearTimeout(t);
            done(true);
          },
          { once: true },
        );
      });
      if (cancelled) {
        provider.aborted++;
        return { ok: false, code: "CANCELLED" } as const;
      }
      if (wait > limit) return { ok: false, code: "TIMEOUT" } as const;
    }
    return act();
  }
  const failure = (action: string) => PortError.safeParse(action);
  const tokens = (text: string, nominal: number) => (plan.tokens === "bytes" ? maxTokens(text) : nominal);

  return {
    assess(input: string, timeout: number, signal: AbortSignal) {
      const { action } = next("assess");
      const milliNeurons = cost(tokens(input, 400), 40);
      return call<{ level: string }>("assess", milliNeurons, timeout, signal, () => {
        const f = failure(action);
        return f.success
          ? { ok: false, code: f.data }
          : { ok: true, value: { level: action }, usage: { milliNeurons } };
      });
    },
    embed(timeout: number, signal: AbortSignal) {
      const { action } = next("embed");
      return call<number[]>("embed", 90, timeout, signal, () => {
        const f = failure(action);
        return f.success ? { ok: false, code: f.data } : { ok: true, value: [0], usage: { milliNeurons: 90 } };
      });
    },
    /** Returns a fixed, deterministic spread of chunk IDs. It says nothing about real semantic quality. */
    vector(seed: number, timeout: number, signal: AbortSignal) {
      const { action } = next("vector");
      return call<number[]>("vector", 0, timeout, signal, () => {
        const f = failure(action);
        if (f.success) return { ok: false, code: f.data };
        const value = action === "none" ? [] : Array.from({ length: 20 }, (_, i) => ((seed * 31 + i * 97) % 701) + 1);
        return { ok: true, value, usage: { milliNeurons: 0 } };
      });
    },
    generate(_prompt: string, user: string, evidence: Bundle[], timeout: number, signal: AbortSignal) {
      const { action, attempt } = next("generate");
      const milliNeurons = cost(plan.tokens === "bytes" ? 2400 + maxTokens(user) : 2400, 500);
      return call<unknown>("generate", milliNeurons, timeout, signal, () => {
        const f = failure(action);
        if (f.success) return { ok: false, code: f.data };
        return { ok: true, value: draft(action, attempt, evidence), usage: { milliNeurons } };
      });
    },
    validate(count: number, timeout: number, signal: AbortSignal) {
      const { action } = next("validate");
      const milliNeurons = cost(1400, 120);
      return call<boolean[]>("validate", milliNeurons, timeout, signal, () => {
        const f = failure(action);
        if (f.success) return { ok: false, code: f.data };
        const rejected = action.startsWith("reject:") ? action.slice(7).split(",").map(Number) : [];
        // "short" returns too few verdicts, which the pipeline must treat as rejection.
        const n = action === "short" ? count - 1 : count;
        return { ok: true, value: Array.from({ length: n }, (_, i) => !rejected.includes(i)), usage: { milliNeurons } };
      });
    },
  };
}

/** Synthetic model output. SEG<index>-A<attempt> lets tests see exactly which segment leaked. */
function draft(action: string, attempt: number, evidence: Bundle[]): unknown {
  if (action === "malformed") return { segments: [{ kind: "sermon", text: 7 }] };
  if (action === "extra") return { segments: [], tool_call: "x" };
  const passage = evidence[0]?.passages.find((p) => p.kind === "translation");
  const other = evidence.flatMap((b) => b.passages).find((p) => p.attribution !== passage?.attribution);
  return {
    segments: [0, 1, 2].map((i): Draft => {
      let text = `SEG${i}-A${attempt} synthetic explanation. यह कृत्रिम व्याख्या है। Yeh ek namuna hai.\nनई पंक्ति`;
      let ids = [passage?.id ?? "none"];
      if (i === 1) {
        if (action === "badcite") ids = ["P-does-not-exist"];
        if (action === "quote") text += ' The verse says "invented scripture line".';
        if (action === "goodquote") text += ` It says "${passage?.text.slice(0, 20)}".`;
        if (action === "misattr") text += ` As ${other?.attribution} explains.`;
        if (action === "html") text += " <img src=x onerror=window.pwned=1><script>window.pwned=1</script>";
      }
      return {
        kind: i === 2 ? "reflection" : "explanation",
        text,
        claims: [{ text: "synthetic claim", passageIds: ids }],
      };
    }),
  };
}

const usedTokens = new Set<string>();
/** Fake siteverify: single use, fixed hostname. */
export const turnstile = (token: string | undefined) => {
  if (!token?.startsWith("ok-") || usedTokens.has(token)) return false;
  usedTokens.add(token);
  return !token.includes("@other-host");
};
