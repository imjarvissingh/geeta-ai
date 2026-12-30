// Geeta AI — Cloudflare Workers Entry Point (Fetch + Scheduled Cron)
// Production activation is DISABLED by default (G2_LOCAL_APPROVAL.md, CST-04).
import { D1SqlAdapter } from "../data/sqlite-adapter.js";
import { CorpusRepository } from "../data/corpus-repo.js";
import { OperationsRepository } from "../data/ops-repo.js";
import { HealthRepository } from "../data/health-repo.js";
import { CloudflareVectorizeAdapter, LocalMockVectorIndex, type VectorIndexPort } from "../retrieval/vector-port.js";
import { CloudflareWorkersAIProvider, MockAIProvider } from "../ai/provider-port.js";
import { MILLI_NEURONS_PER_NEURON } from "../shared/constants.js";
import { withPricedUsage, type ReasoningBillingMode } from "../ai/pricing.js";
import { dailyAddressCode } from "./address-code.js";
import { CloudflareTurnstileVerifier, liveChatConfig, withinAddressLimit } from "./live-config.js";
import { routeRequest } from "./router.js";
import { runScheduledJobs } from "./scheduled.js";
import type { AlertEmailBinding } from "./answer-alerts.js";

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
  /** Cloudflare send_email binding, sender and the owner's verified address (RUNBOOK.md, Answer warnings). */
  ALERT_EMAIL?: AlertEmailBinding;
  ALERT_FROM?: string;
  ALERT_TO?: string;
  /** "true" lets the hourly job delete old rows for good. Left off until a release has been checked (docs/GO_LIVE.md). */
  OLD_ROW_DELETION_ENABLED?: string;
}

/** Search by meaning then fails as it would in an outage, so word search takes over and LEXICAL_ONLY is counted. */
const MISSING_VECTOR_INDEX: VectorIndexPort = {
  indexName: "missing",
  query: async () => Promise.reject(new Error("NO_VECTOR_INDEX")),
};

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
        : live
        ? MISSING_VECTOR_INDEX
        : new LocalMockVectorIndex(expectedIndexName);

    const turnstile = live
      ? new CloudflareTurnstileVerifier(live.turnstileSecret, new URL(request.url).hostname)
      : { verify: async () => ({ ok: false as const, code: "NOT_SET_UP" }) };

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
      chatConfigured: live !== null,
      checkAddressLimit: (req, purpose) => withinAddressLimit(req, env.ADDRESS_LIMITER, purpose),
      dailyAddressCode: live ? (req, dayUtc) => dailyAddressCode(req, live.sessionSecret, dayUtc) : undefined,
      sessionSecret: live?.sessionSecret ?? crypto.randomUUID(),
      pricingConfig: live?.pricing ?? { modelVersion: ai.modelVersion, reasoningBilling: "unknown" },
      guidedCapMilli,
      safetyCapMilli,
      waitUntil: (p) => ctx.waitUntil(p),
      serveStatic: env.ASSETS
        ? async (req) => {
            // Cloudflare keeps support.html at /support and answers /support.html with a redirect, so ask for the address
            // as it came. Asking for the .html file here once turned the helpline page into "Not found" (PRV-05).
            const r = await env.ASSETS!.fetch(req);
            return r.status === 404 ? null : r;
          }
        : undefined,
    });
  },

  async scheduled(_controller: ScheduledController, env: WorkerEnv): Promise<void> {
    // Nobody waits for this one, and clearing old rows may take a while.
    const db = new D1SqlAdapter(env.OPS_DB, 30_000);
    await runScheduledJobs({
      ops: new OperationsRepository(db),
      health: new HealthRepository(db),
      settings: { binding: env.ALERT_EMAIL, from: env.ALERT_FROM, to: env.ALERT_TO },
      deleteOldRows: env.OLD_ROW_DELETION_ENABLED === "true",
      nowSec: Math.floor(Date.now() / 1000),
      // Written only from scheduled runs, so no visitor's request is attached to a log line.
      log: (entry) => console.log(JSON.stringify(entry)),
    });
  },
};
