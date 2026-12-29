// Geeta AI — Cloudflare Workers Entry Point (Fetch + Scheduled Cron)
// Production activation is DISABLED by default (G2_LOCAL_APPROVAL.md, CST-04).
import { D1SqlAdapter } from "../data/sqlite-adapter.js";
import { CorpusRepository } from "../data/corpus-repo.js";
import { OperationsRepository } from "../data/ops-repo.js";
import { HealthRepository } from "../data/health-repo.js";
import { CloudflareVectorizeAdapter, LocalMockVectorIndex } from "../retrieval/vector-port.js";
import { CloudflareWorkersAIProvider, MockAIProvider } from "../ai/provider-port.js";
import { MILLI_NEURONS_PER_NEURON } from "../shared/constants.js";
import type { ReasoningBillingMode } from "../ai/pricing.js";
import { LocalMockTurnstileVerifier, type TurnstileVerifier } from "./chat-orchestrator.js";
import { routeRequest } from "./router.js";
import { runScheduledJobs } from "./scheduled.js";
import type { AlertEmailBinding } from "./answer-alerts.js";

export interface WorkerEnv {
  CORPUS_DB: D1Database;
  OPS_DB: D1Database;
  VECTOR_INDEX?: VectorizeIndex;
  AI?: Ai;
  ASSETS?: { fetch(req: Request): Promise<Response> };
  APP_ENV?: string;
  PRODUCTION_ACTIVATION_ENABLED?: string;
  PROVIDER_MODE?: string;
  CORPUS_VERSION?: string;
  EMBEDDING_VERSION?: string;
  MODEL_VERSION?: string;
  MODEL_REASONING_BILLING?: ReasoningBillingMode;
  GUIDED_POOL_DAILY_NEURONS?: string;
  SAFETY_POOL_DAILY_NEURONS?: string;
  SESSION_SIGNING_SECRET?: string;
  SESSION_SECRET?: string;
  TURNSTILE_SECRET_KEY?: string;
  /** Cloudflare send_email binding, sender and the owner's verified address (RUNBOOK.md, Answer warnings). */
  ALERT_EMAIL?: AlertEmailBinding;
  ALERT_FROM?: string;
  ALERT_TO?: string;
}

class CloudflareTurnstileVerifier implements TurnstileVerifier {
  constructor(private readonly secret: string) {}
  async verify(token: string): Promise<boolean> {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret: this.secret, response: token }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  }
}

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: ExecutionContext): Promise<Response> {
    const corpus = new CorpusRepository(new D1SqlAdapter(env.CORPUS_DB));
    const ops = new OperationsRepository(new D1SqlAdapter(env.OPS_DB));

    const prodEnabled = env.PRODUCTION_ACTIVATION_ENABLED === "true";
    const useLiveProviders = prodEnabled && env.PROVIDER_MODE === "cloudflare" && Boolean(env.AI);

    const ai = useLiveProviders && env.AI
      ? new CloudflareWorkersAIProvider(env.AI, env.MODEL_VERSION)
      : new MockAIProvider();

    const expectedIndexName = env.CORPUS_VERSION === "pd-besant-1922-v1" ? "geeta-corpus-v1-bge-m3" : `geeta-${env.CORPUS_VERSION ?? "synthetic-v1"}-${env.EMBEDDING_VERSION ?? "mock-bge-m3-1024-v1"}`;
    const vectorIndex =
      useLiveProviders && env.VECTOR_INDEX
        ? new CloudflareVectorizeAdapter(env.VECTOR_INDEX, expectedIndexName)
        : new LocalMockVectorIndex(expectedIndexName);

    const turnstile =
      useLiveProviders && env.TURNSTILE_SECRET_KEY
        ? new CloudflareTurnstileVerifier(env.TURNSTILE_SECRET_KEY)
        : new LocalMockTurnstileVerifier();

    const guidedCapMilli =
      Number(env.GUIDED_POOL_DAILY_NEURONS ?? "8000") * MILLI_NEURONS_PER_NEURON;
    const safetyCapMilli =
      Number(env.SAFETY_POOL_DAILY_NEURONS ?? "1000") * MILLI_NEURONS_PER_NEURON;

    return routeRequest(request, {
      corpus,
      ops,
      health: new HealthRepository(new D1SqlAdapter(env.OPS_DB)),
      ai,
      vectorIndex,
      turnstile,
      sessionSecret: env.SESSION_SIGNING_SECRET ?? env.SESSION_SECRET ?? "local-dev-ephemeral-secret-not-for-prod",
      pricingConfig: {
        modelVersion: env.MODEL_VERSION ?? ai.modelVersion,
        reasoningBilling: env.MODEL_REASONING_BILLING ?? "none",
      },
      guidedCapMilli,
      safetyCapMilli,
      waitUntil: (p) => ctx.waitUntil(p),
      serveStatic: env.ASSETS
        ? async (req) => {
            const url = new URL(req.url);
            // Serve /support directly from /support.html with no redirect (PRV-05, UX_SPEC.md)
            if (url.pathname === "/support") {
              const mapped = new Request(new URL("/support.html", url.origin), req);
              const r = await env.ASSETS!.fetch(mapped);
              return r.ok ? r : null;
            }
            const r = await env.ASSETS!.fetch(req);
            return r.status === 404 ? null : r;
          }
        : undefined,
    });
  },

  async scheduled(_controller: ScheduledController, env: WorkerEnv): Promise<void> {
    const db = new D1SqlAdapter(env.OPS_DB);
    await runScheduledJobs({
      ops: new OperationsRepository(db),
      health: new HealthRepository(db),
      settings: { binding: env.ALERT_EMAIL, from: env.ALERT_FROM, to: env.ALERT_TO },
      nowSec: Math.floor(Date.now() / 1000),
      // Written only from scheduled runs, so no visitor's request is attached to a log line.
      log: (entry) => console.log(JSON.stringify(entry)),
    });
  },
};
