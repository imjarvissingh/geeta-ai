// Shared set-up for integration tests: the real router and databases (in memory), a stand-in for the AI.
import { DatabaseSync } from "node:sqlite";
import { NodeSqlAdapter } from "../../src/data/sqlite-adapter.js";
import { buildCorpusDatabase, initOperationsDatabase } from "../../src/data/corpus-builder.js";
import { CorpusRepository } from "../../src/data/corpus-repo.js";
import { OperationsRepository } from "../../src/data/ops-repo.js";
import { MockAIProvider, type AIProviderPort } from "../../src/ai/provider-port.js";
import { LocalMockVectorIndex } from "../../src/retrieval/vector-port.js";
import { LocalMockTurnstileVerifier } from "../../src/worker/chat-orchestrator.js";
import { routeRequest, type RouterDeps } from "../../src/worker/router.js";
import { GeetaSseParser } from "../../src/shared/sse-client.js";
import type { ParsedSseMessage } from "../../src/shared/types.js";

export const ORIGIN = "https://geeta.local";

export async function makeApp(over: Partial<RouterDeps> = {}) {
  const corpusRaw = new DatabaseSync(":memory:");
  const opsRaw = new DatabaseSync(":memory:");
  const corpusDb = new NodeSqlAdapter(corpusRaw);
  const opsDb = new NodeSqlAdapter(opsRaw);
  await buildCorpusDatabase(corpusDb);
  await initOperationsDatabase(opsDb);
  const corpus = new CorpusRepository(corpusDb);
  const ai = new MockAIProvider();
  const deps: RouterDeps = {
    corpus,
    ops: new OperationsRepository(opsDb),
    ai,
    vectorIndex: new LocalMockVectorIndex("test", await corpus.getAllChunks()),
    turnstile: new LocalMockTurnstileVerifier(),
    sessionSecret: "test-secret-key",
    pricingConfig: { modelVersion: ai.modelVersion, reasoningBilling: "none" },
    ...over,
  };
  let cookie = "";
  const post = async (path: string, body: unknown): Promise<Response> => {
    const res = await routeRequest(
      new Request(ORIGIN + path, {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: ORIGIN, ...(cookie ? { Cookie: cookie } : {}) },
        body: JSON.stringify(body),
      }),
      deps
    );
    cookie = res.headers.get("Set-Cookie")?.split(";")[0] ?? cookie;
    return res;
  };
  const chat = (message: string) =>
    post("/api/chat", { v: 1, message, lang: "auto", turnstile_token: "mock-valid-token" });
  return { corpus, corpusRaw, opsRaw, opsDb, deps, post, chat };
}

export async function readEvents(res: Response): Promise<ParsedSseMessage[]> {
  const events: ParsedSseMessage[] = [];
  const parser = new GeetaSseParser({ onEvent: (m) => events.push(m) });
  parser.push(new Uint8Array(await res.arrayBuffer()));
  parser.end();
  return events;
}

/** The stand-in AI with a record of which calls were started. */
export function countingAi(over: Partial<AIProviderPort> = {}) {
  const mock = new MockAIProvider();
  const calls: string[] = [];
  const ai: AIProviderPort = {
    modelVersion: mock.modelVersion,
    assessSafety: (p) => (calls.push("safety"), (over.assessSafety ?? mock.assessSafety.bind(mock))(p)),
    readMatter: (m, s) => (calls.push("matter"), (over.readMatter ?? mock.readMatter.bind(mock))(m, s)),
    embed: (t, s) => (calls.push("embed"), (over.embed ?? mock.embed.bind(mock))(t, s)),
    sortForVoice: (p) => (calls.push("sort"), (over.sortForVoice ?? mock.sortForVoice.bind(mock))(p)),
    pickForVoice: (p) => (calls.push("pick"), (over.pickForVoice ?? mock.pickForVoice.bind(mock))(p)),
    generateGuidance: (p) => (calls.push("generate"), (over.generateGuidance ?? mock.generateGuidance.bind(mock))(p)),
    validateSemantics: (p) => (calls.push("validate"), (over.validateSemantics ?? mock.validateSemantics.bind(mock))(p)),
  };
  return { ai, calls };
}
