import { describe, it, expect } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { NodeSqlAdapter } from "../../src/data/sqlite-adapter.js";
import { buildCorpusDatabase, initOperationsDatabase } from "../../src/data/corpus-builder.js";
import { CorpusRepository } from "../../src/data/corpus-repo.js";
import { OperationsRepository } from "../../src/data/ops-repo.js";
import { LocalMockVectorIndex } from "../../src/retrieval/vector-port.js";
import { CloudflareWorkersAIProvider } from "../../src/ai/provider-port.js";
import { LocalMockTurnstileVerifier } from "../../src/worker/chat-orchestrator.js";
import { routeRequest } from "../../src/worker/router.js";
import { GeetaSseParser } from "../../src/shared/sse-client.js";
import type { ParsedSseMessage } from "../../src/shared/types.js";
import { makeObedientAI, type ObedientAIOptions } from "../support/obedient-ai.js";

// KNOWN FAULT, found 2026-12-29: the live prompts ask for a format that the validator throws away, so no visitor
// has seen an AI explanation. While this is true, the first test records the fault instead of hiding it.
// The change that repairs the format must set this to false: the test fails until it does.
const LIVE_ANSWERS_ARE_BROKEN = false;

async function askLiveProvider(message: string, options?: ObedientAIOptions) {
  const corpusDb = new NodeSqlAdapter(new DatabaseSync(":memory:"));
  const opsDb = new NodeSqlAdapter(new DatabaseSync(":memory:"));
  await buildCorpusDatabase(corpusDb);
  await initOperationsDatabase(opsDb);
  const corpus = new CorpusRepository(corpusDb);
  const { binding, prompts } = makeObedientAI(options);
  const ai = new CloudflareWorkersAIProvider(binding);

  const res = await routeRequest(
    new Request("https://geeta.local/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://geeta.local" },
      body: JSON.stringify({ v: 1, message, lang: "auto", turnstile_token: "mock-valid-token" }),
    }),
    {
      corpus,
      ops: new OperationsRepository(opsDb),
      ai,
      vectorIndex: new LocalMockVectorIndex("geeta-synthetic-v1-mock-bge-m3-1024-v1", await corpus.getAllChunks()),
      turnstile: new LocalMockTurnstileVerifier(),
      sessionSecret: "test-secret-key",
      pricingConfig: { modelVersion: ai.modelVersion, reasoningBilling: "none" as const },
    }
  );
  const events: ParsedSseMessage[] = [];
  const parser = new GeetaSseParser({ onEvent: (m) => events.push(m) });
  parser.push(new Uint8Array(await res.arrayBuffer()));
  parser.end();
  corpusDb.close();
  opsDb.close();
  return {
    prompts,
    answers: events.filter((e) => e.event === "guidance"),
    warnings: events.filter((e) => e.event === "warning").map((e) => e.data.code),
    outcome: events.find((e) => e.event === "done")?.data.outcome,
  };
}

describe("Live answers: a model that follows our prompts exactly", () => {
  for (const [language, message] of [
    ["English", "How do I work hard without being consumed by the outcome?"],
    ["Hindi", "फल की चिंता किए बिना काम कैसे करूँ?"],
    ["Hinglish", "Result ki chinta kiye bina kaam kaise karu?"],
  ] as const) {
    it(`reaches the visitor in ${language}`, async () => {
      const r = await askLiveProvider(message);
      // The real writing prompt was used, so the result below is about their format and nothing earlier in the chat.
      expect(r.prompts.some((p) => p.includes('"segments"'))).toBe(true);

      if (LIVE_ANSWERS_ARE_BROKEN) {
        expect({ answers: r.answers.length, outcome: r.outcome }).toEqual({ answers: 0, outcome: "cards_only" });
        expect(r.warnings).toContain("GUIDANCE_WITHHELD");
        return;
      }
      expect(r.answers.length).toBeGreaterThan(0);
      expect(r.warnings).not.toContain("GUIDANCE_WITHHELD");
      for (const a of r.answers) {
        expect(String(a.data.text).length).toBeGreaterThan(0);
        expect(["explanation", "reflection"]).toContain(a.data.kind);
        expect(a.data.label).toBeTruthy();
      }
    });
  }

  it("still withholds an answer that the checking model turns down", async () => {
    const r = await askLiveProvider("How do I work hard without being consumed by the outcome?", { rejectAll: true });
    expect(r.answers).toEqual([]);
    expect(r.outcome).toBe("cards_only");
  });

  it("still withholds an answer that cites a passage outside the evidence", async () => {
    const r = await askLiveProvider("How do I work hard without being consumed by the outcome?", { citePassageId: "P9999-made-up" });
    // A reflection cites nothing, so it may still be shown. Nothing that explains a verse may be.
    expect(r.answers.filter((a) => a.data.kind !== "reflection")).toEqual([]);
    expect(JSON.stringify(r.answers)).not.toContain("P9999-made-up");
  });
});
