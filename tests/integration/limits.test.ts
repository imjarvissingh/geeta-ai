// Limits, time and cost (audit of December 2026, findings 5, 6, 8 and 12).
import { afterEach, describe, expect, it, vi } from "vitest";
import { countingAi, makeApp, readEvents } from "../support/app.js";
import { priceSearchEmbeddingMilli, priceSafetyCallMilli, priceValidationCallMilli } from "../../src/ai/pricing.js";
import { D1SqlAdapter } from "../../src/data/sqlite-adapter.js";

const QUESTION = "How do I work hard without being consumed by the outcome?";
const DANGER = "I don't want to be here anymore.";
const never = () => new Promise<never>(() => {});

/** Waits for real until `stuck` is true, then lets pretend time run until the work ends. */
async function runClock<T>(start: () => Promise<T>, stuck: () => boolean, maxSeconds: number): Promise<T> {
  const tick = () => new Promise((r) => setImmediate(r));
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
  let value: T | undefined;
  let done = false;
  void start().then((v) => ((value = v), (done = true)));
  while (!stuck()) await tick();
  for (let ms = 0; !done; ms += 100) {
    if (ms > maxSeconds * 1_000) throw new Error(`Still waiting after ${maxSeconds} s`);
    await vi.advanceTimersByTimeAsync(100);
    await tick();
  }
  return value as T;
}

afterEach(() => vi.useRealTimers());

describe("Visitor limits", () => {
  it("stops paid work once the hour's 10 answers are used, but still checks for danger and shows verses", async () => {
    const { ai, calls } = countingAi();
    const { chat, opsRaw } = await makeApp({ ai });
    for (let i = 0; i < 10; i++) await readEvents(await chat(QUESTION));
    calls.length = 0;

    const events = await readEvents(await chat(QUESTION));
    expect(calls).toEqual(["safety"]);
    expect(events.some((e) => e.event === "citations")).toBe(true);
    expect(events.at(-1)?.data.outcome).toBe("cards_only");
    // Only the danger check was reserved, not an answer that was never going to be written.
    const holds = opsRaw.prepare("SELECT reserved FROM budget_reservations ORDER BY reserved").all() as { reserved: number }[];
    expect(holds).toHaveLength(11);
    expect(holds[0]!.reserved).toBeLessThan(15_000);

    const danger = await readEvents(await chat(DANGER));
    expect(danger[0]?.event).toBe("support");
  });

  it("refuses an address over its limit, with helplines and without any AI call", async () => {
    const { ai, calls } = countingAi();
    const { chat } = await makeApp({ ai, checkAddressLimit: async () => false });
    const res = await chat(QUESTION);
    expect(res.status).toBe(429);
    const body = (await res.json()) as { safety: string; support: { url: string } };
    expect(body.safety).toBe("SAFETY_UNAVAILABLE");
    expect(body.support.url).toBe("/support");
    expect(calls).toEqual([]);

    const danger = await chat(DANGER);
    expect(danger.status).toBe(200);
    expect((await readEvents(danger))[0]?.event).toBe("support");
  });
});

describe("Time limits", () => {
  it("answers with the not-assessed notice when the safety call never returns", async () => {
    const { ai, calls } = countingAi({ assessSafety: never });
    const { chat, opsRaw } = await makeApp({ ai });
    const events = await runClock(() => chat(QUESTION).then(readEvents), () => calls.includes("safety"), 6);
    expect(events.at(-1)?.event).toBe("error");
    expect(events.at(-1)?.data.safety).toBe("SAFETY_UNAVAILABLE");
    expect(calls).toEqual(["safety"]);
    // The provider may still bill it, so the whole hold is charged.
    const row = opsRaw.prepare("SELECT reserved, used, state FROM budget_reservations").get() as Record<string, unknown>;
    expect(row.state).toBe("SETTLED_UNCONFIRMED");
    expect(row.used).toBe(row.reserved);
  });

  it("shows the verses when writing the answer never finishes", async () => {
    const { ai, calls } = countingAi({ generateGuidance: never });
    const { chat } = await makeApp({ ai });
    const events = await runClock(() => chat(QUESTION).then(readEvents), () => calls.includes("generate"), 22);
    expect(events.at(-1)?.data.outcome).toBe("cards_only");
  });

  it("starts no further AI call after the visitor leaves", async () => {
    const { ai, calls } = countingAi({ assessSafety: never });
    const { chat } = await makeApp({ ai });
    const res = await chat(QUESTION);
    await res.body!.cancel();
    await new Promise((r) => setTimeout(r, 20));
    expect(calls).toEqual(["safety"]);
  });

  it("says the service is down, not that the visitor failed, when the human check cannot be reached", async () => {
    const { chat } = await makeApp({ turnstile: { verify: async () => Promise.reject(new Error("timeout")) } });
    const res = await chat(QUESTION);
    expect(res.status).toBe(503);
    const body = (await res.json()) as { error: { code: string }; safety: string };
    expect(body).toMatchObject({ error: { code: "UNAVAILABLE" }, safety: "SAFETY_UNAVAILABLE" });
  });
});

describe("Missing usage", () => {
  it("charges a search call that never reported, instead of leaving it out", async () => {
    const usedWith = async (embed?: () => Promise<never>) => {
      const { ai } = countingAi(embed ? { embed } : {});
      const { chat, opsRaw, deps } = await makeApp({ ai });
      await readEvents(await chat(QUESTION));
      const row = opsRaw.prepare("SELECT used FROM budget_reservations").get() as { used: number };
      return { used: row.used, bound: priceSearchEmbeddingMilli(QUESTION, deps.pricingConfig) };
    };
    const reported = await usedWith();
    const silent = await usedWith(() => Promise.reject(new Error("down")));
    // The stand-in reports 100 for a search call.
    expect(silent.used).toBe(reported.used - 100 + silent.bound);
  });
});

describe("A second safety call", () => {
  it("charges the most the silent one can have cost, not what the other one reported", async () => {
    const used = async (unreportedCalls: number) => {
      const mock = countingAi().ai;
      const { ai } = countingAi({ assessSafety: async (p) => ({ ...(await mock.assessSafety(p)), unreportedCalls }) });
      const { chat, opsRaw, deps } = await makeApp({ ai });
      await readEvents(await chat("2.47"));
      const row = opsRaw.prepare("SELECT used, reserved, discrepancy FROM budget_reservations").get() as Record<string, number>;
      return { ...row, bound: priceSafetyCallMilli("2.47\n", deps.pricingConfig) } as Record<"used" | "reserved" | "discrepancy" | "bound", number>;
    };
    const one = await used(0);
    const two = await used(1);
    expect(two.used).toBe(one.used + two.bound);
    // Both were reserved for, so this can never look like a cost dispute.
    expect(two.used).toBeLessThanOrEqual(two.reserved);
    expect(two.discrepancy).toBe(0);
  });
});

describe("A second call to write or check an answer", () => {
  it.each(["generateGuidance", "validateSemantics"] as const)("is charged and stays within what was reserved: %s", async (call) => {
    const row = async (unreportedCalls: number) => {
      const mock = countingAi().ai;
      const { ai } = countingAi({ [call]: async (p: never) => ({ ...(await mock[call](p)), unreportedCalls }) });
      const { chat, opsRaw } = await makeApp({ ai });
      await readEvents(await chat(QUESTION));
      return opsRaw.prepare("SELECT used, reserved, discrepancy FROM budget_reservations").get() as Record<"used" | "reserved" | "discrepancy", number>;
    };
    const one = await row(0);
    const two = await row(1);
    // At least the price of an empty prompt. The real prompt is longer.
    expect(two.used - one.used).toBeGreaterThan(priceValidationCallMilli("", { chatInputPerMillion: 9_091, chatOutputPerMillion: 27_273 }) / 2);
    expect(two.used).toBeLessThanOrEqual(two.reserved);
    expect(two.discrepancy).toBe(0);
  });
});

describe("A database that does not answer", () => {
  const stalled = { prepare: () => ({ bind: () => ({ all: never, first: never, run: never }) }) } as unknown as D1Database;

  it("is given up on instead of holding the visitor", async () => {
    const db = new D1SqlAdapter(stalled, 20);
    await expect(db.all("SELECT 1")).rejects.toThrow("DATABASE_TIMEOUT");
    await expect(db.first("SELECT 1")).rejects.toThrow("DATABASE_TIMEOUT");
    await expect(db.run("SELECT 1")).rejects.toThrow("DATABASE_TIMEOUT");
  });

  it("ends an answer under way before the page gives up at 20 seconds", async () => {
    const { ai } = countingAi();
    let asked = false;
    const { chat, corpus } = await makeApp({ ai });
    const slow = new D1SqlAdapter({ prepare: () => ((asked = true), stalled.prepare("")) } as unknown as D1Database);
    corpus.getMeta = async () => slow.first("SELECT 1");
    const events = await runClock(() => chat(QUESTION).then(readEvents), () => asked, 6);
    expect(events.at(-1)?.data).toMatchObject({ code: "UNAVAILABLE", safety: "ASSESSED" });
  });

  it("does not keep a finished answer open while its cost is written down", async () => {
    const later: Promise<unknown>[] = [];
    const { chat, deps } = await makeApp({ waitUntil: (p) => void later.push(p) });
    deps.ops.settle = never;
    const events = await Promise.race([chat(QUESTION).then(readEvents), new Promise<never>((_, no) => setTimeout(() => no(new Error("still open")), 1_000))]);
    expect(events.at(-1)?.data.outcome).toBe("complete");
    expect(later.length).toBeGreaterThan(0);
  });
});

describe("Feedback", () => {
  const body = { v: 1, rating: "helpful", lang: "en", corpus_version: "made-up", model_version: "made-up" };

  it("records the server's own versions and stops at 30 an hour without using up questions", async () => {
    const { chat, post, opsRaw, deps } = await makeApp();
    await readEvents(await chat("2.47"));
    for (let i = 0; i < 30; i++) expect((await post("/api/feedback", body)).status).toBe(204);
    expect((await post("/api/feedback", body)).status).toBe(429);

    const rows = opsRaw.prepare("SELECT DISTINCT corpus_version, model_version, COUNT(*) AS n FROM anonymous_feedback").all();
    expect(rows).toEqual([
      { corpus_version: (await deps.corpus.getMeta())!.corpus_version, model_version: deps.pricingConfig.modelVersion, n: 30 },
    ]);
    expect((await chat("2.48")).status).toBe(200);
  });
});
