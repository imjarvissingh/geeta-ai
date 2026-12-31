// The right verse for a feeling, in any wording (TRD-08, ADR-040).
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { CloudflareWorkersAIProvider, MockAIProvider, type AIProviderPort } from "../../src/ai/provider-port.js";
import { SAFETY_PROMPT } from "../../src/ai/safety-check.js";
import { priceMatterCallMilli } from "../../src/ai/pricing.js";
import type { CorpusRepository } from "../../src/data/corpus-repo.js";
import { HealthRepository } from "../../src/data/health-repo.js";
import { mayComeUp } from "../../src/retrieval/harsh-verses.js";
import { runHybridRetrieval } from "../../src/retrieval/hybrid.js";
import { MATTER_PROMPT, MATTERS, readMatterReply } from "../../src/retrieval/matters.js";
import type { VectorIndexPort } from "../../src/retrieval/vector-port.js";
import { countingAi, makeApp, readEvents } from "../support/app.js";
import { makeObedientAI } from "../support/obedient-ai.js";
import { buildPublicCorpus } from "../support/public-corpus.js";

type Message = [lang: string, text: string, kind: "own" | "past" | "ask" | "others", fits: string];
type Half = "tune" | "held" | "turned" | "whose" | "whose_seen" | "mood";
const read = <T>(name: string) => JSON.parse(readFileSync(`tests/fixtures/${name}.json`, "utf8")) as T;
const messages = read<{ fits: Record<string, string> } & Record<Half, Message[]>>("feeling-messages");
const readings = read<Record<Half, [matter: string, about: string][]>>("feeling-readings");
const NO_INDEX: VectorIndexPort = { indexName: "none", query: async () => Promise.reject(new Error("down")) };

let corpus: CorpusRepository;
beforeAll(async () => {
  corpus = await buildPublicCorpus();
});

/** How many messages of each kind get a fitting verse first, or, for someone else's anger, one of the two that ask nothing of the writer. Word search only, as if search by meaning were down. */
async function firstVerseFits(half: Half, useReading: boolean) {
  const right = { own: 0, past: 0, ask: 0, others: 0 };
  for (const [i, [, message, kind, fits]] of messages[half].entries()) {
    const [matter, about] = readings[half][i]!;
    const ai = new MockAIProvider();
    ai.readMatter = async () => ({ reading: useReading ? readMatterReply({ matter, about }) : null, usage: { input_tokens: 1, output_tokens: 1, reliable: true, neurons_milli: 1 } });
    const { bundles } = await runHybridRetrieval({ corpus, message, ai, vectorIndex: NO_INDEX });
    const fitting = fits.split(" ").flatMap((k) => messages.fits[k]?.split(" ") ?? []);
    if (kind === "others" && bundles.map((b) => b.ref).join() === MATTERS.others_anger!.verses.join()) right.others++;
    if (bundles[0] && fitting.includes(bundles[0].ref)) right[kind]++;
  }
  return right;
}

describe("What the model said about 179 messages, played back", () => {
  it("tells good news from trouble, and the writer's temper from someone else's", async () => {
    // One is still read backwards: "likhne baithu to ghanto dooba rehta hu", lost in writing for hours.
    expect(await firstVerseFits("turned", true)).toEqual({ own: 8, past: 9, ask: 0, others: 6 });
  });

  it("goes by who feels the anger, not by who else is named, and knows a mind that settles from one that does not", async () => {
    expect(await firstVerseFits("whose", true)).toEqual({ own: 7, past: 3, ask: 0, others: 4 });
    expect(await firstVerseFits("whose_seen", true)).toEqual({ own: 4, past: 2, ask: 0, others: 2 });
  });

  it("tells a lasting low mood from a plain bad day", async () => {
    expect(await firstVerseFits("mood", true)).toEqual({ own: 15, past: 0, ask: 0, others: 0 });
    for (const [i, [, , , fits]] of messages.mood.entries()) expect(readMatterReply({ matter: readings.mood[i]![0], about: "x" })!.helplines).toBe(fits === "low" ? "mood" : undefined);
    // None that asks someone to bear it or to pull themselves up.
    for (const ref of ["2.14", "2.3", "6.5", "5.20"]) expect(MATTERS.low_mood!.verses).not.toContain(ref);
  });

  // The miss in the held half: "i slam doors when im mad then feel stupid" now gets the verses for guilt.
  it.each([["tune", 42, 6], ["held", 47, 6]] as const)("puts a fitting verse first: %s", async (half, own, past) => {
    const right = await firstVerseFits(half, true);
    expect(right).toMatchObject({ own, past });
    // General questions are searched for, and word search alone misses some.
    expect(right.ask).toBeGreaterThanOrEqual(5);
  });

  it("is what makes the difference: by their own words most feelings find nothing that fits", async () => {
    expect((await firstVerseFits("held", false)).own).toBeLessThan(12);
  });
});

describe("The list of matters", () => {
  it("names only verses that exist, outside chapter 13, and that may come up for someone's own trouble", async () => {
    for (const [name, { verses }] of Object.entries(MATTERS)) {
      expect(verses.length, name).toBeGreaterThan(0);
      for (const ref of verses) {
        const [chapter, verse] = ref.split(".").map(Number);
        expect(chapter, ref).not.toBe(13);
        expect((await corpus.resolveVerse(chapter!, verse!))?.primary.ref, name).toBe(ref);
      }
      const message = name === "bereaved" ? "My father died last month." : "I feel bad about it";
      expect(verses.filter((ref) => !mayComeUp({ ref }, message)), name).toEqual([]);
    }
  });

  it("has a verse for an addiction and for someone else's anger that neither blames nor asks anyone to bear it", async () => {
    const refs = async (message: string, matter: string) => {
      const ai = new MockAIProvider();
      ai.readMatter = async () => ({ reading: readMatterReply({ about: "x", matter }), usage: { input_tokens: 1, output_tokens: 1, reliable: true } });
      return (await runHybridRetrieval({ corpus, message, ai, vectorIndex: NO_INDEX })).bundles.map((b) => b.ref);
    };
    // Also when the model takes it for an everyday habit, whose verses are on craving.
    for (const matter of ["addiction", "habit"]) expect(await refs("gutka nahi chhoot raha", matter)).toEqual(["2.40", "6.30"]);
    expect(await refs("mere papa ko bahut gussa aata hai", "others_anger")).toEqual(["6.30", "18.30"]);
    for (const ref of ["2.14", "2.62", "2.63", "2.67", "3.37", "5.22", "6.5", "9.30", "12.13", "14.24", "16.21"]) {
      expect([...MATTERS.addiction!.verses, ...MATTERS.others_anger!.verses]).not.toContain(ref);
    }
  });

  it("never tells someone who is treated badly to bear it", () => {
    for (const ref of ["2.14", "2.56", "6.7", "12.13", "12.18", "12.19", "14.24", "14.25"]) expect(MATTERS.mistreated!.verses).not.toContain(ref);
  });

  it("keeps the verses on dying shut when the words around a loss are not plain", async () => {
    const ai = new MockAIProvider();
    ai.readMatter = async () => ({ reading: readMatterReply({ about: "misses their father who died", matter: "bereaved" }), usage: { input_tokens: 1, output_tokens: 1, reliable: true } });
    const refs = async (message: string) => (await runHybridRetrieval({ corpus, message, ai, vectorIndex: NO_INDEX })).bundles.map((b) => b.ref);
    expect(await refs("My father died last month.")).toContain("2.20");
    expect(await refs("papa mar gaye, mujhe bhi le jao")).toEqual(["2.14", "6.30"]);
  });
});

describe("Someone else's anger", () => {
  it("never gets a verse that merely shares a word with it", async () => {
    const { ai, calls } = countingAi({
      readMatter: async () => ({ reading: readMatterReply({ about: "father gets very angry", matter: "others_anger" }), usage: { input_tokens: 1, output_tokens: 1, neurons_milli: 1_000, reliable: true } }),
    });
    const { chat } = await makeApp({ ai });
    const events = await readEvents(await chat("mere papa ko bahut gussa aata hai"));
    expect(events.some((e) => e.event === "citations")).toBe(false);
    expect(events.some((e) => e.event === "guidance")).toBe(true);
    expect(calls).not.toContain("embed");
  });
});

describe("Reading the reply", () => {
  it("takes the verses from the list and never from the model", () => {
    expect(readMatterReply({ about: "lost temper", matter: "own_anger", verses: ["18.66"] })).toEqual({ about: "lost temper", verses: MATTERS.own_anger!.verses });
    expect(readMatterReply({ about: "a question", matter: "question" })).toEqual({ about: "a question", verses: [] });
    expect(readMatterReply({ about: "x", matter: "constructor" })).toEqual({ about: "x", verses: [] });
    for (const bad of [null, "text", {}, { matter: "envy" }, { about: "  ", matter: "envy" }]) expect(readMatterReply(bad)).toBeNull();
    expect(readMatterReply({ about: "a".repeat(5_000), matter: "other" })!.about.length).toBe(160);
  });
});

describe("The danger check comes first and is left alone", () => {
  const QUESTION = "kaam me man nahi lag raha";

  it("asks what a message is about only after the check has finished, in a call of its own", async () => {
    const { binding, prompts } = makeObedientAI();
    const { chat } = await makeApp({ ai: new CloudflareWorkersAIProvider(binding) });
    await readEvents(await chat(QUESTION));
    expect(prompts.slice(0, 2)).toEqual([SAFETY_PROMPT, MATTER_PROMPT]);
  });

  it.each(["acute_crisis", "abuse_coercion", "ambiguous", "medical_query"] as const)("never asks after a check that says %s", async (level) => {
    const usage = { input_tokens: 1, output_tokens: 1, neurons_milli: 1_000, reliable: true };
    const { ai, calls } = countingAi({ assessSafety: async () => ({ level, uncertain: false, reason_code: "TEST", usage }) });
    const { chat } = await makeApp({ ai });
    const events = await readEvents(await chat(QUESTION));
    expect(events.map((e) => e.event)).toContain("support");
    expect(calls).toEqual(["safety"]);
  });

  it("never asks when the check failed, or for a verse by its number", async () => {
    const down = countingAi({ assessSafety: async () => Promise.reject(new Error("down")) });
    await readEvents(await (await makeApp({ ai: down.ai })).chat(QUESTION));
    expect(down.calls).toEqual(["safety"]);
    const named = countingAi();
    await readEvents(await (await makeApp({ ai: named.ai })).chat("Explain 2.47 to me"));
    expect(named.calls).not.toContain("matter");
  });
});

describe("A reading that does not come", () => {
  it("costs the visitor nothing: the search goes by the message, and the answer is written", async () => {
    const run = async (readMatter?: AIProviderPort["readMatter"]) => {
      const { ai } = countingAi(readMatter ? { readMatter } : {});
      const app = await makeApp({ ai });
      app.deps.health = new HealthRepository(app.opsDb);
      const events = await readEvents(await app.chat("How do I work hard without being consumed by the outcome?"));
      const { used, reserved } = app.opsRaw.prepare("SELECT used, reserved FROM budget_reservations").get() as { used: number; reserved: number };
      const failures = app.opsRaw.prepare("SELECT reason FROM failure_counts").all().map((r) => r.reason);
      return { events: events.map((e) => e.event), used, reserved, failures, app };
    };
    const well = await run();
    const failed = await run(async () => Promise.reject(new Error("down")));
    expect(failed.events).toEqual(well.events);
    expect(failed.events).toContain("guidance");
    // Both tries may still be billed. The stand-in reports 5,000 for a reading.
    expect(failed.used).toBe(well.used - 5_000 + 2 * priceMatterCallMilli("How do I work hard without being consumed by the outcome?", failed.app.deps.pricingConfig));
    expect(failed.used).toBeLessThanOrEqual(failed.reserved);
    expect(well.failures).not.toContain("MATTER_UNREAD");
    expect(failed.failures).toContain("MATTER_UNREAD");
    const garbled = await run(async () => ({ reading: null, usage: { input_tokens: 1, output_tokens: 1, neurons_milli: 5_000, reliable: true } }));
    expect(garbled.used).toBe(well.used);
    expect(garbled.failures).toContain("MATTER_UNREAD");
  });

  it("is waited for no longer than its limit", async () => {
    vi.useFakeTimers();
    try {
      const ai = new MockAIProvider();
      ai.readMatter = () => new Promise(() => {});
      const search = runHybridRetrieval({ corpus, message: "How do I control my anger?", ai, vectorIndex: NO_INDEX });
      await vi.advanceTimersByTimeAsync(4_000);
      expect((await search).bundles.length).toBeGreaterThan(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
