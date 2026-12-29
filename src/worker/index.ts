// Geeta AI — Cloudflare Workers Entry Point (Fetch + Scheduled Cron)
// Production activation is DISABLED by default (G2_LOCAL_APPROVAL.md, CST-04).
import { D1SqlAdapter } from "../data/sqlite-adapter.js";
import { CorpusRepository } from "../data/corpus-repo.js";
import { OperationsRepository } from "../data/ops-repo.js";
import { CloudflareVectorizeAdapter, LocalMockVectorIndex } from "../retrieval/vector-port.js";
import { CloudflareWorkersAIProvider, MockAIProvider } from "../ai/provider-port.js";
import { MILLI_NEURONS_PER_NEURON } from "../shared/constants.js";
import { withPricedUsage, type ReasoningBillingMode } from "../ai/pricing.js";
import { CloudflareTurnstileVerifier, liveChatConfig, withinAddressLimit } from "./live-config.js";
import { routeRequest } from "./router.js";

export interface WorkerEnv {
  CORPUS_DB: D1Database;
  OPS_DB: D1Database;
  VECTOR_INDEX?: VectorizeIndex;
  AI?: Ai;
  ADDRESS_LIMITER?: RateLimit;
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
}

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: ExecutionContext): Promise<Response> {
    const corpus = new CorpusRepository(new D1SqlAdapter(env.CORPUS_DB));
    const ops = new OperationsRepository(new D1SqlAdapter(env.OPS_DB));

    // Without a full live setup, chat is off (chatConfigured) and the stand-ins below are never asked anything.
    const live = liveChatConfig(env);
    const ai = live
      ? new CloudflareWorkersAIProvider(withPricedUsage(live.ai), live.pricing.modelVersion)
      : new MockAIProvider();

    const expectedIndexName = env.CORPUS_VERSION === "pd-besant-1922-v1" ? "geeta-corpus-v1-bge-m3" : `geeta-${env.CORPUS_VERSION ?? "synthetic-v1"}-${env.EMBEDDING_VERSION ?? "mock-bge-m3-1024-v1"}`;
    const vectorIndex =
      live && env.VECTOR_INDEX
        ? new CloudflareVectorizeAdapter(env.VECTOR_INDEX, expectedIndexName)
        : new LocalMockVectorIndex(expectedIndexName);

    const turnstile = live
      ? new CloudflareTurnstileVerifier(live.turnstileSecret, new URL(request.url).hostname)
      : { verify: async () => false };

    const guidedCapMilli =
      Number(env.GUIDED_POOL_DAILY_NEURONS ?? "8000") * MILLI_NEURONS_PER_NEURON;
    const safetyCapMilli =
      Number(env.SAFETY_POOL_DAILY_NEURONS ?? "1000") * MILLI_NEURONS_PER_NEURON;

    return routeRequest(request, {
      corpus,
      ops,
      ai,
      vectorIndex,
      turnstile,
      chatConfigured: live !== null,
      checkAddressLimit: (req, purpose) => withinAddressLimit(req, env.ADDRESS_LIMITER, purpose),
      sessionSecret: live?.sessionSecret ?? crypto.randomUUID(),
      pricingConfig: live?.pricing ?? { modelVersion: ai.modelVersion, reasoningBilling: "unknown" },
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
    const ops = new OperationsRepository(new D1SqlAdapter(env.OPS_DB));
    const nowSec = Math.floor(Date.now() / 1000);
    // Settle abandoned reservations older than 5 minutes at full reserved amount
    await ops.settleAbandoned(nowSec - 300, nowSec);
    // Delete reconciled ledger rows older than 30 days
    await ops.cleanupOldReconciled(nowSec - 30 * 86400);
  },
};
