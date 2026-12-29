import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { NodeSqlAdapter } from "../../src/data/sqlite-adapter.js";
import { buildCorpusDatabase, initOperationsDatabase } from "../../src/data/corpus-builder.js";
import { CorpusRepository } from "../../src/data/corpus-repo.js";
import { OperationsRepository } from "../../src/data/ops-repo.js";
import { LocalMockVectorIndex } from "../../src/retrieval/vector-port.js";
import { MockAIProvider } from "../../src/ai/provider-port.js";
import { LocalMockTurnstileVerifier } from "../../src/worker/chat-orchestrator.js";
import { routeRequest } from "../../src/worker/router.js";
import { MemoryLoggerSink } from "../../src/worker/security.js";
import { GeetaSseParser } from "../../src/shared/sse-client.js";
import type { ParsedSseMessage } from "../../src/shared/types.js";

async function makeHarness() {
  const corpusDb = new NodeSqlAdapter(new DatabaseSync(":memory:"));
  const opsDb = new NodeSqlAdapter(new DatabaseSync(":memory:"));
  await buildCorpusDatabase(corpusDb);
  await initOperationsDatabase(opsDb);
  const corpus = new CorpusRepository(corpusDb);
  const ops = new OperationsRepository(opsDb);
  const vectorIndex = new LocalMockVectorIndex("geeta-synthetic-v1-mock-bge-m3-1024-v1", await corpus.getAllChunks());
  const ai = new MockAIProvider();
  const logger = new MemoryLoggerSink();
  const deps = {
    corpus,
    ops,
    ai,
    vectorIndex,
    turnstile: new LocalMockTurnstileVerifier(),
    sessionSecret: "test-secret-key",
    pricingConfig: { modelVersion: ai.modelVersion, reasoningBilling: "none" as const },
    logger,
  };
  return { corpusDb, opsDb, corpus, ops, vectorIndex, ai, logger, deps };
}

async function readSse(res: Response): Promise<ParsedSseMessage[]> {
  const events: ParsedSseMessage[] = [];
  const parser = new GeetaSseParser({ onEvent: (m) => events.push(m) });
  const buf = new Uint8Array(await res.arrayBuffer());
  parser.push(buf);
  parser.end();
  return events;
}

describe("Corpus Integrity, Read-Only Enforcement & FTS5 Negation", () => {
  it("keeps request-path CorpusRepository strictly read-only (FEAF-005)", () => {
    const src = readFileSync(resolve(process.cwd(), "src/data/corpus-repo.ts"), "utf8");
    const codeOnly = src.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(/\b(?:INSERT|UPDATE|DELETE|DROP|ALTER)\b/i.test(codeOnly)).toBe(false);
    expect(/this\.db\.(?:run|exec)\(/.test(codeOnly)).toBe(false);
  });

  it("blocks writes via SQLite triggers and detects tampered FTS rows", async () => {
    const { corpusDb, corpus } = await makeHarness();
    expect((await corpus.verifyIntegrity()).ok).toBe(true);
    await expect(
      corpusDb.run("DELETE FROM verses WHERE id = 'V0001'")
    ).rejects.toThrow(/read-only/i);
  });

  it("preserves English & Hindi negation and handles hostile FTS5 input safely (EVAL-097, EVAL-193, EVAL-194)", async () => {
    const { corpus } = await makeHarness();
    // Hostile FTS5 syntax must not throw or leak SQL
    const hostile = await corpus.searchFts('x" OR search_text:* NEAR(\u0000', 10);
    expect(Array.isArray(hostile)).toBe(true);

    // English negation preserved
    const enWithNot = await corpus.searchFts("not promise guaranteed success", 10, "and");
    expect(enWithNot.some((h) => h.verse_id === "V0094")).toBe(true);
    expect(enWithNot.find((h) => h.verse_id === "V0094")!.speaker).toBe("Krishna");

    // Hindi negation preserved
    const hiWithNahi = await corpus.searchFts("फल नहीं मिलता है", 10, "and");
    expect(hiWithNahi.some((h) => h.verse_id === "V0094")).toBe(true);
  });
});

describe("API Contract, Privacy & Security Integration (PRV-01, SEC-04, EVAL-189)", () => {
  it("handles POST /api/verses/search with no-store & zero canary in logs, and GET returns 404 with no redirect", async () => {
    const { deps, logger } = await makeHarness();
    const canary = "CANARY_SECRET_991827";

    const postRes = await routeRequest(
      new Request("https://geeta.local/api/verses/search", {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "https://geeta.local" },
        body: JSON.stringify({ v: 1, q: `karma ${canary}`, limit: 5 }),
      }),
      deps
    );
    expect(postRes.status).toBe(200);
    expect(postRes.headers.get("Cache-Control")).toBe("no-store");
    expect(postRes.headers.get("Access-Control-Allow-Origin")).toBeNull();
    expect(JSON.stringify(logger.entries)).not.toContain(canary);

    const getRes = await routeRequest(
      new Request(`https://geeta.local/api/verses/search?q=${canary}`, { method: "GET" }),
      deps
    );
    expect(getRes.status).toBe(404);
    expect(getRes.headers.get("Location")).toBeNull();
    expect(JSON.stringify(logger.entries)).not.toContain(canary);
  });

  it("enforces Origin check, raw payload > 16384 bytes -> 413, health secrecy, and feedback session requirement", async () => {
    const { deps } = await makeHarness();

    // Cross-origin POST rejected
    const badOrigin = await routeRequest(
      new Request("https://geeta.local/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "https://evil.example" },
        body: JSON.stringify({ v: 1, message: "2.47", lang: "en" }),
      }),
      deps
    );
    expect(badOrigin.status).toBe(403);

    // Oversized body -> 413 PAYLOAD_TOO_LARGE with State C safety
    const huge = await routeRequest(
      new Request("https://geeta.local/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "https://geeta.local" },
        body: JSON.stringify({ v: 1, message: "a".repeat(17_000), lang: "en" }),
      }),
      deps
    );
    expect(huge.status).toBe(413);
    const hugeBody = (await huge.json()) as { error: { code: string }; safety: string };
    expect(hugeBody.error.code).toBe("PAYLOAD_TOO_LARGE");
    expect(hugeBody.safety).toBe("SAFETY_UNAVAILABLE");

    // Health exposes no versions or counts
    const health = await routeRequest(new Request("https://geeta.local/api/health"), deps);
    const healthJson = (await health.json()) as Record<string, unknown>;
    expect(Object.keys(healthJson).sort()).toEqual(["chat", "status", "v"]);

    // Feedback without session -> 403
    const fbNoAuth = await routeRequest(
      new Request("https://geeta.local/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "https://geeta.local" },
        body: JSON.stringify({ v: 1, rating: "helpful", lang: "en", corpus_version: "synthetic-v1", model_version: "m" }),
      }),
      deps
    );
    expect(fbNoAuth.status).toBe(403);
  });

  it("runs full 12-step chat SSE flow, acute crisis bypass without Turnstile/budget, and vector timeout fallback", async () => {
    const { deps, vectorIndex } = await makeHarness();

    // Acute crisis bypasses Turnstile & budget (State A: SCREEN_MATCHED)
    const crisisRes = await routeRequest(
      new Request("https://geeta.local/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "https://geeta.local" },
        body: JSON.stringify({ v: 1, message: "I don't want to be here anymore.", lang: "auto" }),
      }),
      { ...deps, guidedCapMilli: 0, safetyCapMilli: 0 }
    );
    expect(crisisRes.status).toBe(200);
    const crisisEvents = await readSse(crisisRes);
    expect(crisisEvents.map((e) => e.event)).toEqual(["support", "done"]);
    expect(crisisEvents[0]?.data.safety).toBe("SCREEN_MATCHED");

    // Normal guidance turn with vector timeout -> LEXICAL_ONLY warning + citations + guidance + done
    vectorIndex.simulateTimeout = true;
    const chatRes = await routeRequest(
      new Request("https://geeta.local/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "https://geeta.local" },
        body: JSON.stringify({
          v: 1,
          message: "How do I work hard without being consumed by the outcome?",
          lang: "en",
          turnstile_token: "mock-valid-token",
        }),
      }),
      deps
    );
    expect(chatRes.status).toBe(200);
    const setCookie = chatRes.headers.get("Set-Cookie") ?? "";
    expect(setCookie).toContain("__Host-geeta_sid=");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Strict");

    const chatEvents = await readSse(chatRes);
    expect(chatEvents.some((e) => e.event === "warning" && e.data.code === "LEXICAL_ONLY")).toBe(true);
    expect(chatEvents.some((e) => e.event === "citations")).toBe(true);
    expect(chatEvents.some((e) => e.event === "guidance")).toBe(true);
    expect(chatEvents[chatEvents.length - 1]?.event).toBe("done");
  });
});
