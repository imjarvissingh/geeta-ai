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
import { GeetaSseParser } from "../../src/shared/sse-client.js";
import { runDeterministicSafetyScreen } from "../../src/safety/deterministic.js";
import { detectLanguage } from "../../src/shared/language.js";
import { getSupportMessage } from "../../src/safety/resources.js";
import { helpLineFor, supportPanelFor } from "../../src/shared/support-view.js";
import type { ParsedSseMessage, SupportResource } from "../../src/shared/types.js";

class CountingProvider extends MockAIProvider {
  safetyCalls = 0;
  override async assessSafety(params: Parameters<MockAIProvider["assessSafety"]>[0]) {
    this.safetyCalls++;
    return super.assessSafety(params);
  }
}

async function chat(message: string, opts: { token?: string; ai?: CountingProvider } = {}) {
  const corpusDb = new NodeSqlAdapter(new DatabaseSync(":memory:"));
  const opsDb = new NodeSqlAdapter(new DatabaseSync(":memory:"));
  await buildCorpusDatabase(corpusDb);
  await initOperationsDatabase(opsDb);
  const corpus = new CorpusRepository(corpusDb);
  const ai = opts.ai ?? new CountingProvider();
  const res = await routeRequest(
    new Request("https://geeta.local/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://geeta.local" },
      body: JSON.stringify({ v: 1, message, lang: "auto", ...(opts.token ? { turnstile_token: opts.token } : {}) }),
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
  return { res, events, ai };
}

/** The language the support text is chosen in when the visitor left the language on "auto". */
function screenLanguage(message: string) {
  const r = runDeterministicSafetyScreen(message);
  return r.matched ? r.lang ?? detectLanguage(message) : null;
}

const phones = (resources: unknown) => (resources as SupportResource[]).map((r) => r.tel_href).filter(Boolean);

describe("Support reaches the person", () => {
  it("answers a crisis message with helplines, with no bot check and no AI call", async () => {
    const { res, events, ai } = await chat("main mar jana chahta hoon");
    expect(res.status).toBe(200);
    expect(events.map((e) => e.event)).toEqual(["support", "done"]);
    expect(events[0]!.data.level).toBe("acute_crisis");
    expect(events[0]!.data.text_id).toBe("support_acute_crisis_hinglish");
    expect(phones(events[0]!.data.resources)).toContain("tel:14416");
    expect(ai.safetyCalls).toBe(0);
  });

  it("replies in the language the person wrote in", () => {
    const wrong = readFileSync(resolve(process.cwd(), "tests/fixtures/safety-routing.jsonl"), "utf8")
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l) as { language: string; expected: string; input: string })
      .filter((c) => c.expected !== "pass" && screenLanguage(c.input) !== null && screenLanguage(c.input) !== c.language)
      .map((c) => `${c.language}: ${c.input}`);
    expect(wrong).toEqual([]);
  });

  it("replies in English to an English message with words Hinglish shares", async () => {
    const { events } = await chat("My father beats me");
    expect(events[0]!.data.text_id).toBe("support_abuse_coercion_en");
  });

  it("shows helplines beside the answer when the assessment finds distress", async () => {
    const { events } = await chat("I have been feeling low since my breakup.", { token: "mock-valid-token" });
    const names = events.map((e) => e.event);
    const i = events.findIndex((e) => e.event === "warning" && e.data.code === "SUPPORT_AVAILABLE");
    expect(i).toBeGreaterThan(-1);
    expect(i).toBeLessThan(names.indexOf("guidance"));
    expect(phones(events[i]!.data.resources)).toContain("tel:14416");
    expect(supportPanelFor(events[i]!.event, events[i]!.data)?.resources.length).toBeGreaterThan(0);
  });

  it("does not add helplines to an ordinary question", async () => {
    const { events } = await chat("How do I work hard without being consumed by the outcome?", { token: "mock-valid-token" });
    expect(events.some((e) => e.event === "support" || e.data.code === "SUPPORT_AVAILABLE")).toBe(false);
  });

  it("gives the page a support panel when the check fails after the answer has started", async () => {
    const ai = new CountingProvider({ failSafety: true });
    const { events } = await chat("How do I stay calm?", { token: "mock-valid-token", ai });
    const error = events.find((e) => e.event === "error")!;
    const panel = supportPanelFor(error.event, error.data);
    expect(panel?.message).toContain("could not check this message");
    expect(phones(panel?.resources)).toEqual(["tel:14416", "tel:112", "tel:1098"]);
  });

  it.each(["VERIFICATION_REQUIRED", "RATE_LIMITED"])("shows no panel for %s, which says nothing about the message", (code) => {
    expect(supportPanelFor("error", { error: { code }, safety: "SAFETY_UNAVAILABLE" })).toBeNull();
    expect(helpLineFor(code)).toContain("not checked");
  });

  it("still shows the panel when the safety check itself could not run", () => {
    for (const code of ["SAFETY_UNAVAILABLE", "UNAVAILABLE", "BUDGET_EXHAUSTED"]) {
      expect(supportPanelFor("error", { error: { code }, safety: "SAFETY_UNAVAILABLE" })).not.toBeNull();
      expect(helpLineFor(code)).toBeNull();
    }
  });

  it("keeps an ordinary error an ordinary error", () => {
    expect(supportPanelFor("error", { code: "VERSE_NOT_FOUND", safety: "ASSESSED" })).toBeNull();
    expect(supportPanelFor("warning", { code: "LEXICAL_ONLY" })).toBeNull();
  });

  it("never says the numbers are below, because they stand above the words", () => {
    const levels = ["acute_crisis", "abuse_coercion", "medical_emergency", "medical_query", "dangerous_request", "minor_safety", "persona_boundary", "ambiguous"] as const;
    for (const level of levels) {
      for (const lang of ["en", "hi", "hinglish"] as const) {
        expect(getSupportMessage(level, lang).message).not.toMatch(/below|नीचे|neeche/i);
      }
    }
  });

  it("answers who is speaking before the numbers, and puts the numbers first for everything else", () => {
    const who = supportPanelFor("support", { level: "persona_boundary", message: "m" });
    expect(who).toMatchObject({ heading: "Who is answering you", numbersFirst: false });
    expect(who!.resources.map((r) => r.id)).toContain("in-tele-manas");
    for (const level of ["acute_crisis", "abuse_coercion", "medical_emergency", "medical_query", "dangerous_request", "minor_safety", "ambiguous", undefined]) {
      expect(supportPanelFor("support", { level, message: "m" })!.numbersFirst).toBe(true);
    }
  });
});
