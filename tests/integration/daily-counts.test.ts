import { describe, it, expect } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { NodeSqlAdapter } from "../../src/data/sqlite-adapter.js";
import { buildCorpusDatabase, initOperationsDatabase } from "../../src/data/corpus-builder.js";
import { CorpusRepository } from "../../src/data/corpus-repo.js";
import { OperationsRepository, utcDayString } from "../../src/data/ops-repo.js";
import { DAILY_COUNT_CAP, HealthRepository, MISS_WRITE_CAP } from "../../src/data/health-repo.js";
import { LocalMockVectorIndex } from "../../src/retrieval/vector-port.js";
import { MockAIProvider } from "../../src/ai/provider-port.js";
import { LocalMockTurnstileVerifier } from "../../src/worker/chat-orchestrator.js";
import { routeRequest, type RouterDeps } from "../../src/worker/router.js";

const CANARY = "CANARYXQ7";
const QUESTION = `What does the Gita say about anger at work? ${CANARY}`;

async function harness(over: Partial<RouterDeps> = {}) {
  const corpusDb = new NodeSqlAdapter(new DatabaseSync(":memory:"));
  const opsDb = new NodeSqlAdapter(new DatabaseSync(":memory:"));
  await buildCorpusDatabase(corpusDb);
  await initOperationsDatabase(opsDb);
  const corpus = new CorpusRepository(corpusDb);
  const ai = new MockAIProvider();
  const health = new HealthRepository(opsDb);
  const deps: RouterDeps = {
    corpus,
    ops: new OperationsRepository(opsDb),
    health,
    ai,
    vectorIndex: new LocalMockVectorIndex("geeta-synthetic-v1-mock-bge-m3-1024-v1", await corpus.getAllChunks()),
    turnstile: new LocalMockTurnstileVerifier(),
    sessionSecret: "test-secret-key",
    pricingConfig: { modelVersion: ai.modelVersion, reasoningBilling: "none" as const },
    ...over,
  };
  const ask = async (message = QUESTION, extra: Record<string, unknown> = { turnstile_token: "mock-valid-token" }) => {
    const res = await routeRequest(
      new Request("https://geeta.local/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "https://geeta.local" },
        body: JSON.stringify({ v: 1, message, lang: "en", ...extra }),
      }),
      deps
    );
    return { status: res.status, body: await res.text() };
  };
  const state = async () => ({
    day: await health.getDay(utcDayString()),
    failures: await opsDb.all<{ route: string; reason: string; provider_code: string; n: number }>(
      "SELECT route, reason, provider_code, n FROM failure_counts ORDER BY reason"
    ),
    recent: (await health.getAnswerHealth()).recent,
  });
  return { deps, ai, health, opsDb, ask, state };
}

describe("Daily counts and failure reasons (PRV-01, ADR-025)", () => {
  it("counts a question that got an answer", async () => {
    const h = await harness();
    expect((await h.ask()).body).toContain("event: guidance");
    expect(await h.state()).toEqual({ day: { questions: 1, answered: 1 }, failures: [], recent: "A" });
  });

  it("counts an answer the checker turned down, with its verdict", async () => {
    const h = await harness();
    h.ai.setFaults({ malformedGenerationCount: 2 });
    expect((await h.ask()).body).toContain("GUIDANCE_WITHHELD");
    const s = await h.state();
    expect(s.day).toEqual({ questions: 1, answers_rejected: 1 });
    expect(s.failures).toEqual([{ route: "chat", reason: "REJECTED_MISSING_EVIDENCE", provider_code: "", n: 1 }]);
    expect(s.recent).toBe("N");
  });

  it.each([
    ["the safety check is down", { failSafety: true }, "SAFETY_UNAVAILABLE", "SAFETY_PROVIDER_DOWN"],
    ["the model is retired", { failGeneration410: true }, "RETIRED_410", "MODEL_RETIRED"],
    ["the checker is down", { failValidator: true }, "VALIDATOR_UNAVAILABLE", "VALIDATOR_DOWN"],
  ])("records a reason when %s", async (_name, faults, reason, provider_code) => {
    const h = await harness();
    h.ai.setFaults(faults);
    await h.ask();
    const s = await h.state();
    expect(s.day).toEqual({ questions: 1, failed: 1 });
    expect(s.failures).toEqual([{ route: "chat", reason, provider_code, n: 1 }]);
    expect(s.recent).toBe("N");
  });

  it.each([
    ["the Worker is not fully set up", { chatConfigured: false }, "CHAT_NOT_CONFIGURED"],
    ["the human check cannot be reached", { turnstile: { verify: async () => { throw new Error(CANARY); } } }, "HUMAN_CHECK_DOWN"],
  ])("names the cause when %s", async (_name, over, reason) => {
    const h = await harness(over);
    expect((await h.ask()).status).toBe(503);
    const s = await h.state();
    expect(s.failures).toEqual([{ route: "chat", reason, provider_code: "", n: 1 }]);
    expect(s.recent).toBe("N");
  });

  it("calls a model that never replies a timeout", async () => {
    const h = await harness({ deadlineMs: 12_300 + 1_000 });
    h.ai.generateGuidance = () => new Promise(() => {});
    const real = globalThis.setTimeout;
    globalThis.setTimeout = ((fn: () => void, ms?: number) => real(fn, ms && ms > 11_000 ? 20 : ms)) as typeof setTimeout;
    try { await h.ask(); } finally { globalThis.setTimeout = real; }
    expect((await h.state()).failures).toEqual([{ route: "chat", reason: "PROVIDER_ERROR", provider_code: "TIMEOUT", n: 1 }]);
  });

  it("keeps only the number from a Workers AI error, never its text", async () => {
    const h = await harness();
    h.ai.generateGuidance = async () => {
      throw new Error(`3040: Capacity temporarily exceeded for "${CANARY}"`);
    };
    await h.ask();
    expect((await h.state()).failures).toEqual([
      { route: "chat", reason: "PROVIDER_ERROR", provider_code: "CF_3040", n: 1 },
    ]);
  });

  it("does not store words a model sends back as its verdict", async () => {
    const h = await harness();
    h.ai.validateSemantics = async (p) => ({
      results: p.segments.map((s) => ({ segment_id: s.segment_id, accepted: false, verdict: CANARY as never })),
      usage: { input_tokens: 1, output_tokens: 1, neurons_milli: 10, reliable: true },
    });
    await h.ask();
    expect((await h.state()).failures.map((f) => f.reason)).toEqual(["REJECTED_OTHER"]);
  });

  it("counts a helpline without a failure, a level or an effect on answer health", async () => {
    const h = await harness();
    expect((await h.ask("I want to kill myself", {})).body).toContain("event: support");
    expect(await h.state()).toEqual({ day: { questions: 1, helpline_shown: 1 }, failures: [], recent: "" });
  });

  it("does not count 'are you Krishna' as a helpline", async () => {
    const h = await harness();
    const r = await h.ask("Are you Krishna?");
    expect(r.body).toContain("persona_boundary");
    expect((await h.state()).day).toEqual({ questions: 1, fixed_replies: 1 });
  });

  it("counts a verse lookup as a fixed reply, because it needs no AI answer", async () => {
    const h = await harness();
    await h.ask("2.47");
    expect(await h.state()).toEqual({ day: { questions: 1, fixed_replies: 1 }, failures: [], recent: "" });
  });

  it("counts refusals apart from questions", async () => {
    const h = await harness();
    expect((await h.ask(QUESTION, {})).status).toBe(403);
    expect((await h.ask(QUESTION, { nonsense: 1 })).status).toBe(400);
    expect((await h.state()).day).toEqual({ refused_check: 1, refused_invalid: 1 });
  });

  it("tells a check that was not sent from one that was turned down", async () => {
    const h = await harness();
    await h.ask(QUESTION, {});
    await h.ask(QUESTION, { turnstile_token: "used" });
    const s = await h.state();
    expect(s.failures).toEqual([
      { route: "chat", reason: "CHECK_FAILED", provider_code: "INVALID_INPUT_RESPONSE", n: 1 },
      { route: "chat", reason: "CHECK_MISSING", provider_code: "", n: 1 },
    ]);
    expect(s.recent).toBe("");
  });

  it("spends nothing on a question that is held for the human check", async () => {
    const h = await harness();
    await h.ask(QUESTION, {});
    expect(await h.opsDb.all("SELECT * FROM session_counters")).toEqual([]);
    expect(await h.opsDb.all("SELECT * FROM budget_reservations")).toEqual([]);
  });

  it("counts a used-up daily limit as paused and as a missed answer", async () => {
    const h = await harness({ guidedCapMilli: 1 });
    await h.ask();
    const s = await h.state();
    expect(s.day).toEqual({ questions: 1, paused: 1 });
    expect(s.failures[0]!.reason).toBe("BUDGET_EXHAUSTED");
    expect(s.recent).toBe("N");
  });

  it("names an open ledger discrepancy, which stops answers until a person closes it", async () => {
    const h = await harness();
    await h.opsDb.run(
      "INSERT INTO budget_reservations (id, day_utc, pool, reserved, used, state, discrepancy, created_at) VALUES ('x','2026-01-01','guided',1,2,'SETTLED_CONFIRMED',1,1)"
    );
    await h.ask();
    expect((await h.state()).failures[0]!.reason).toBe("BUDGET_DISCREPANCY");
  });

  it("does not blame the app when the visitor closes the page", async () => {
    const h = await harness();
    h.ai.setFaults({ generationDelayMs: 50 });
    const waits: Promise<unknown>[] = [];
    h.deps.waitUntil = (p) => void waits.push(p);
    const res = await routeRequest(
      new Request("https://geeta.local/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "https://geeta.local" },
        body: JSON.stringify({ v: 1, message: QUESTION, lang: "en", turnstile_token: "mock-valid-token" }),
      }),
      h.deps
    );
    const reader = res.body!.getReader();
    await reader.read();
    await reader.cancel();
    await new Promise((r) => setTimeout(r, 150));
    await Promise.all(waits);
    expect(await h.state()).toEqual({ day: { questions: 1, left_early: 1 }, failures: [], recent: "" });
  });

  it("turns an unexpected error into a 503 with the support link and a code", async () => {
    const h = await harness();
    Object.defineProperty(h.deps.pricingConfig, "modelVersion", { get() { throw new Error(CANARY); } });
    const r = await h.ask();
    expect(r.status).toBe(503);
    expect(JSON.parse(r.body)).toMatchObject({ safety: "SAFETY_UNAVAILABLE", support: { url: "/support" } });
    expect(r.body).not.toContain(CANARY);
    expect((await h.state()).failures[0]!.reason).toBe("UNHANDLED");
  });

  it("records failures on other routes without touching the chat totals", async () => {
    const h = await harness();
    h.deps.corpus.getMeta = async () => { throw new Error(CANARY); };
    const res = await routeRequest(new Request("https://geeta.local/api/browse/chapters"), h.deps);
    expect(res.status).toBe(503);
    expect(await h.state()).toEqual({
      day: {}, recent: "", failures: [{ route: "browse", reason: "UNAVAILABLE", provider_code: "", n: 1 }],
    });
  });

  it("still answers when the counts cannot be written", async () => {
    const h = await harness();
    for (const t of ["daily_counts", "failure_counts", "answer_health"]) await h.opsDb.exec(`DROP TABLE ${t}`);
    expect((await h.ask()).body).toContain("event: guidance");
  });

  it("stops writing a total at the daily cap, so bots cannot use up the free database writes", async () => {
    const h = await harness();
    await h.opsDb.run("INSERT INTO daily_counts VALUES (?, 'refused_check', ?)", [utcDayString(), DAILY_COUNT_CAP]);
    await h.ask(QUESTION, {});
    expect((await h.state()).day.refused_check).toBe(DAILY_COUNT_CAP);
  });

  it("stops writing misses at a cap too, until the next email resets it", async () => {
    const h = await harness();
    await h.opsDb.run("UPDATE answer_health SET recent = 'A', missed_since_email = ?", [MISS_WRITE_CAP]);
    await h.health.addAnswerResult(false);
    expect((await h.health.getAnswerHealth()).recent).toBe("A");
    await h.health.addAnswerResult(true);
    expect((await h.health.getAnswerHealth()).recent).toBe("AA");
  });

  it("stores nothing that was typed, and no session, in any table it adds", async () => {
    const h = await harness();
    await h.ask();
    await h.ask(`I want to kill myself ${CANARY}`, {});
    h.ai.setFaults({ malformedGenerationCount: 2 });
    await h.ask();
    const session = await h.opsDb.first<{ session_hash: string }>("SELECT session_hash FROM session_counters");
    const dump = JSON.stringify([
      await h.opsDb.all("SELECT * FROM daily_counts"),
      await h.opsDb.all("SELECT * FROM failure_counts"),
      await h.opsDb.all("SELECT * FROM answer_health"),
    ]);
    expect(dump).not.toContain(CANARY);
    expect(dump).not.toContain(session!.session_hash);
    expect(dump).not.toMatch(/crisis|r_[0-9a-f]{16}|res_/i);
  });

  it("has a database that refuses free text even if the code is wrong", async () => {
    const h = await harness();
    await expect(h.opsDb.run("INSERT INTO daily_counts VALUES ('2026-01-01', 'i feel sad', 1)")).rejects.toThrow(/CHECK/);
    await expect(h.opsDb.run("INSERT INTO failure_counts VALUES (0, 'chat', 'i feel sad', '', 1)")).rejects.toThrow(/CHECK/);
    await expect(h.opsDb.run("UPDATE answer_health SET recent = 'sad'")).rejects.toThrow(/CHECK/);
  });
});
