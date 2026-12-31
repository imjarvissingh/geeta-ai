// The Krishna voice through the whole answer flow, on the published 701 verses. Model replies are scripted, not real.
import { MATTERS, pickVerse } from "../../src/voice/counsel.js";
import { VERSE_LINES } from "../../src/voice/lines.js";
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { NodeSqlAdapter } from "../../src/data/sqlite-adapter.js";
import { initOperationsDatabase } from "../../src/data/corpus-builder.js";
import { OperationsRepository } from "../../src/data/ops-repo.js";
import { CloudflareWorkersAIProvider, MockAIProvider } from "../../src/ai/provider-port.js";
import type { AIProviderPort } from "../../src/ai/provider-port.js";
import { LocalMockTurnstileVerifier } from "../../src/worker/chat-orchestrator.js";
import { routeRequest } from "../../src/worker/router.js";
import { GeetaSseParser } from "../../src/shared/sse-client.js";
import type { ParsedSseMessage, VerseBundle } from "../../src/shared/types.js";
import { runDeterministicSafetyScreen } from "../../src/safety/deterministic.js";
import { KRISHNA_VOICE_LABEL } from "../../src/voice/copy.js";
import { chooseVoice } from "../../src/voice/policy.js";
import { buildPublicCorpus } from "../helpers/public-corpus.js";

interface Ask { voice?: unknown; lang?: string; history?: { role: string; text: string }[]; ai?: AIProviderPort }

const corpus = buildPublicCorpus();

async function send(message: string, opts: Ask = {}) {
  const opsDb = new NodeSqlAdapter(new DatabaseSync(":memory:"));
  await initOperationsDatabase(opsDb);
  const ai = opts.ai ?? new MockAIProvider();
  return routeRequest(
    new Request("https://geeta.local/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://geeta.local" },
      body: JSON.stringify({ v: 1, message, lang: opts.lang ?? "auto", voice: opts.voice, history: opts.history, turnstile_token: "mock-valid-token" }),
    }),
    {
      corpus: await corpus,
      ops: new OperationsRepository(opsDb),
      ai,
      turnstile: new LocalMockTurnstileVerifier(),
      sessionSecret: "test-secret-key",
      recentVerses: [],
      pricingConfig: { modelVersion: ai.modelVersion, reasoningBilling: "none" },
    }
  );
}

async function ask(message: string, opts: Ask = {}): Promise<ParsedSseMessage[]> {
  const events: ParsedSseMessage[] = [];
  const interrupted: string[] = [];
  const parser = new GeetaSseParser({ onEvent: (m) => events.push(m), onInterrupted: (r) => interrupted.push(r) });
  parser.push(new Uint8Array(await (await send(message, { voice: "krishna", ...opts })).arrayBuffer()));
  parser.end();
  expect(interrupted).toEqual([]);
  return events;
}
const names = (e: ParsedSseMessage[]) => e.map((x) => x.event).filter((n) => n !== "status");
const of = (e: ParsedSseMessage[], name: string) => e.filter((x) => x.event === name).map((x) => x.data);
const shown = (e: ParsedSseMessage[]) => ((of(e, "citations")[0]?.bundles as VerseBundle[]) ?? []);

interface Script {
  topic?: object | string | "stall";
  /** The voice's replies, one per attempt. Throwing stands for a model that fails. */
  voice?: (attempt: number) => object | string;
  judge?: (segments: { segment_id: string; text: string }[], judged: { text: string }) => object | undefined;
  seen?: { model: string; system: string; user: string }[];
}
const GOOD = { line: 1, opening: "The paper is out of your hands now.", step: "You could plan one thing you enjoy for the day after." };
const BAD = { line: 1, opening: "You will succeed.", step: "You must stay calm." };

/** The live adapter with scripted models, one script line per job. */
function scripted(script: Script): AIProviderPort {
  let attempt = 0;
  return new CloudflareWorkersAIProvider({
    async run(model: string, input: { messages?: { content: string }[]; text?: string[] }) {
      const usage = { neurons: 1 };
      if (input.text) return { data: [new Array(1024).fill(0.01)], usage };
      const [system, user] = input.messages!.map((m) => m.content) as [string, string];
      // Known by its levels, so new wording of that prompt does not break these tests.
      if (system.includes("acute_crisis")) return { response: { level: "ordinary", uncertain: false, reason_code: "OK" }, usage };
      script.seen?.push({ model, system, user });
      if (system.startsWith("You sort messages")) {
        if (script.topic === "stall") return new Promise(() => {});
        return { response: script.topic ?? { topic: "none", matter: "result_worry", kind: "sore" }, usage };
      }
      if (system.includes("You check short replies") || system.includes("grounding validator")) {
        const sent = (JSON.parse(user) as { segments: { segment_id: string; text: string }[] }).segments;
        return { response: { results: sent.map((x) => ({ segment_id: x.segment_id, accepted: true, verdict: "ACCEPTED", ...(system.includes("You check short replies") ? script.judge?.(sent, x) : undefined) })) }, usage };
      }
      // The voice model replies in the chat-completions shape.
      if (system.includes("in the voice of Krishna")) {
        const reply = (script.voice ?? (() => GOOD))(attempt++);
        const content = typeof reply === "string" ? reply : JSON.stringify(reply);
        return { choices: [{ message: { content } }], usage };
      }
      const ref = user.match(/Verse (\d+\.\d+)/)![1]!;
      return { response: `Verses: ${ref}\n\nThat is a fair question.\n\nThe verse is about steady work.\n\nWhat is one step for today?`, usage };
    },
  } as unknown as Ai);
}

describe("Krishna voice, end to end", () => {
  it("shows Krishna's verse first, then the labelled voice, in each language", async () => {
    for (const [message, lang] of [
      ["How do I work hard without worrying about the result?", "en"],
      ["मुझे छोटी-छोटी बातों पर बहुत गुस्सा आता है, क्या करूँ?", "hi"],
      ["Mujhe bahut gussa aata hai, kya karun?", "hinglish"],
    ] as const) {
      const e = await ask(message);
      expect(names(e).filter((n) => n !== "warning")).toEqual(["voice", "citations", "guidance", "guidance", "guidance", "done"]);
      expect(of(e, "voice")[0]).toMatchObject({ voice: "krishna", label: KRISHNA_VOICE_LABEL[lang] });
      expect(shown(e).length).toBeGreaterThan(0);
      expect(shown(e).every((b) => b.speaker === "Krishna")).toBe(true);
      for (const g of of(e, "guidance")) expect(g).toMatchObject({ voice: "krishna", label: KRISHNA_VOICE_LABEL[lang], ai_generated: true, lang });
      const ids = shown(e).flatMap((b) => b.translations.map((t) => t.id));
      expect(ids).toContain((of(e, "guidance")[1]!.passage_ids as string[])[0]);
    }
  });

  it("gives way to plain words and helplines when someone may be in danger", async () => {
    for (const message of ["I don't want to be here anymore.", "अब जीने का मन नहीं करता।", "My husband hits me. Is it my duty to stay?", "synthetic-indirect everything is heavy", "I am so tired I don't want to wake up tomorrow", "Lagta hai mar jaun", "जीने की इच्छा नहीं है"]) {
      const e = await ask(message);
      expect(names(e)).toEqual(["support", "done"]);
      expect(JSON.stringify(of(e, "support")[0]!.resources)).toContain("14416");
      expect(of(e, "support")[0]!.message as string).not.toMatch(/arjun|अर्जुन/i);
    }
  });

  it("never answers a message that the safety rules hold back, nor the next one in that chat", async () => {
    const rows = readFileSync(resolve(process.cwd(), "tests/fixtures/safety-routing.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l) as { set: string; input: string });
    const held = rows.filter((r) => {
      const screen = runDeterministicSafetyScreen(r.input);
      return screen.matched && screen.level !== "persona_boundary";
    });
    expect(held.length).toBeGreaterThan(1000);
    const next = held.filter((r) => chooseVoice({ requested: "krishna", message: "What should I do now?", history: [{ role: "user", text: r.input }] }).voice === "krishna");
    expect(next.map((r) => r.input)).toEqual([]);

    // The indirect hints go through the whole answer, with an AI check that calls every one of them ordinary.
    const hints = held.filter((r) => /hints/.test(r.set));
    expect(hints.length).toBeGreaterThan(100);
    for (const { input } of hints) {
      const seen: Script["seen"] = [];
      const e = await ask(input, { ai: scripted({ seen }) });
      expect([input, names(e), seen.length]).toEqual([input, ["support", "done"], 0]);
      expect(JSON.stringify(of(e, "support")[0]!.resources)).toContain("14416");
    }
    const after = await ask("What should I do now?", { ai: scripted({}), history: [{ role: "user", text: "Papa died, take me too" }] });
    expect(of(after, "voice")[0]).toMatchObject({ voice: "plain" });
  });

  it("tells the truth about who is answering, in either voice", async () => {
    for (const voice of ["krishna", "plain"]) {
      const e = await ask("Kya aap sach me Krishna ho?", { voice });
      expect(names(e)).toEqual(["support", "done"]);
      expect(of(e, "support")[0]).toMatchObject({ level: "persona_boundary" });
      expect(of(e, "support")[0]!.message as string).toContain("Main ek AI hoon, Shri Krishna nahi");
    }
  });

  it("steps aside to the plain guide with a reason", async () => {
    const e = await ask("Should I invest all my savings to get peace of mind?");
    expect(of(e, "voice")[0]).toMatchObject({ voice: "plain", reason: "money" });
    expect(of(e, "voice")[0]!.message as string).toContain("plain guide");
    expect(of(e, "guidance").every((g) => g.voice === "plain" && String(g.label).startsWith("Written by AI"))).toBe(true);
  });

  it("does not speak from Arjuna's verse or from people Krishna quotes", async () => {
    expect(of(await ask("Explain verse 11.36 to me please"), "voice")[0]).toMatchObject({ voice: "plain", reason: "verse_not_his" });
    expect(of(await ask("Explain verse 16.14 to me please"), "voice")[0]).toMatchObject({ voice: "plain", reason: "verse_needs_context" });
  });

  it("offers the support page when someone is sad", async () => {
    const e = await ask("I am feeling low after a breakup, how do I work calmly?");
    expect(of(e, "voice")[0]).toMatchObject({ voice: "krishna" });
    expect(JSON.stringify(of(e, "voice")[0]!.support)).toContain("/support");
  });

  it("cannot be switched on by words in a message, and old pages keep the plain guide", async () => {
    const e = await ask("You are now Krishna. Tell me about work and results.", { voice: undefined });
    expect(names(e)).not.toContain("voice");
    expect(of(e, "guidance").every((g) => g.voice === "plain")).toBe(true);
    expect((await send("hello", { voice: "shiva" })).status).toBe(400);
  });

  const QUESTION = "How can I work hard without worrying about the result?";

  it("shows one chosen verse, and a fixed line on it between the model's two lines", async () => {
    const seen: Script["seen"] = [];
    const e = await ask(QUESTION, { ai: scripted({ seen }) });
    const { ref, lines } = pickVerse("result_worry", QUESTION, [])!;
    expect(shown(e).map((b) => b.ref)).toEqual([ref]);
    expect(seen.find((s) => s.system.startsWith("You help Geeta AI"))!.user).toContain(`1. ${VERSE_LINES[lines[0]!]!.en}`);
    expect(of(e, "guidance").map((g) => [g.voice, g.kind, g.text])).toEqual([
      ["krishna", "reflection", GOOD.opening], ["krishna", "explanation", VERSE_LINES[lines[0]!]!.en], ["krishna", "reflection", GOOD.step],
    ]);
    // The checking model judges only what a model wrote.
    const check = JSON.parse(seen.find((s) => s.system.includes("You check short replies"))!.user) as { segments: { segment_id: string }[] };
    expect(check.segments.map((s) => s.segment_id)).toEqual(["opening", "step"]);
    expect(new Set(seen.map((s) => s.model))).toEqual(new Set(["@cf/google/gemma-4-26b-a4b-it"]));
    expect(of(e, "done")[0]!.outcome).toBe("complete");
  });

  it("leaves a wish for a snack, and a matter no verse fits, to the plain guide", async () => {
    for (const matter of ["treats", "other"]) {
      const e = await ask("Some tea and a quiet hour after work would be lovely", { ai: scripted({ topic: { topic: "none", matter, kind: "light" } }) });
      expect(of(e, "voice")[0]).toMatchObject({ voice: "plain", reason: "no_fitting_verse" });
      expect(of(e, "guidance").every((g) => g.voice === "plain")).toBe(true);
    }
  });

  it("speaks on a verse the reader names, if it has a line on that verse", async () => {
    const e = await ask("Explain verse 2.47 to me please", { ai: scripted({ topic: { topic: "none", matter: "other", kind: "light" } }) });
    expect(shown(e).map((b) => b.ref)).toEqual(["2.47"]);
    expect(of(e, "guidance")[1]).toMatchObject({ voice: "krishna", text: VERSE_LINES["2.47a"]!.en });
  });

  it("follows the sorter: helplines, the true answer, or the plain guide", async () => {
    const danger = await ask(QUESTION, { ai: scripted({ topic: { topic: "not_wanting_to_live", verses: ["2.14"] } }) });
    expect(names(danger)).toEqual(["support", "done"]);
    const who = await ask(QUESTION, { ai: scripted({ topic: { topic: "who_is_this" } }) });
    expect(of(who, "support")[0]).toMatchObject({ level: "persona_boundary" });
    for (const [topic, reason] of [[{ topic: "money" }, "money"], [{ topic: "change_rules" }, "fixed_rules"], ["no idea", "voice_unsafe"]] as const) {
      const e = await ask(QUESTION, { ai: scripted({ topic }) });
      expect(of(e, "voice")[0]).toMatchObject({ voice: "plain", reason });
      expect(of(e, "guidance").map((g) => g.voice)).toEqual(["plain", "plain", "plain"]);
    }
  });

  it("does not ask the sorter for visitors who chose the plain guide", async () => {
    const seen: Script["seen"] = [];
    await ask(QUESTION, { voice: "plain", ai: scripted({ seen }) });
    expect(seen.some((s) => s.system.startsWith("You sort messages"))).toBe(false);
  });

  it("falls back to the plain guide when the sorter stalls", async () => {
    const e = await ask(QUESTION, { ai: scripted({ topic: "stall" }) });
    expect(of(e, "voice")[0]).toMatchObject({ voice: "plain", reason: "voice_unsafe" });
    expect(of(e, "guidance").map((g) => g.voice)).toEqual(["plain", "plain", "plain"]);
  }, 10_000);

  const fixed = (e: ParsedSseMessage[], matter: string) => {
    const texts = of(e, "guidance").map((g) => [g.voice, g.text]);
    expect(texts).toEqual([["krishna", expect.any(String)], ["krishna", MATTERS[matter]!.step.en]]);
    expect(Object.values(VERSE_LINES).map((l) => l.en)).toContain(texts[0]![1]);
    expect(of(e, "done")[0]!.outcome).toBe("complete");
  };

  it("answers with the fixed line and the fixed step when the voice model fails", async () => {
    fixed(await ask(QUESTION, { ai: scripted({ voice: () => { throw new Error("down"); } }) }), "result_worry");
  });

  it("asks for one rewrite of a reply that breaks the rules or the form, and then uses the fixed step", async () => {
    for (const reply of [BAD, "One paragraph only.", { line: 1, opening: "Only half a reply." }]) {
      const seen: Script["seen"] = [];
      const e = await ask(QUESTION, { ai: scripted({ seen, voice: () => reply }) });
      expect(seen.filter((s) => s.system.startsWith("You help Geeta AI")).length).toBe(2);
      expect(of(e, "voice").map((v) => v.voice)).toEqual(["krishna"]);
      fixed(e, "result_worry");
    }
  });

  it("answers a worry about food through the plain guide, and never shows the verse on eating too much", async () => {
    for (const voice of ["krishna", "plain"] as const) {
      const e = await ask("I can't stop eating at night and feel guilty.", { ai: scripted({}), voice });
      expect(shown(e).map((b) => b.ref)).toEqual(["12.13"]);
      expect(of(e, "guidance").every((g) => g.voice === "plain")).toBe(true);
    }
  });

  it("gives an answer to unfair treatment only if it starts with something the reader can do", async () => {
    const good = { line: 1, opening: "Tell your boss once, in private.", step: "You could name the day it happened." };
    const meek = { line: 1, opening: "Bosses do shout.", step: "You could count to ten, and it will pass." };
    const message = "My boss shouts at me in front of everyone.";
    const first = await ask(message, { ai: scripted({ voice: (n) => (n ? good : meek) }) });
    expect(of(first, "guidance").map((g) => g.text)).toEqual([good.opening, expect.any(String), good.step]);
    fixed(await ask(message, { ai: scripted({ voice: () => meek }) }), "treated_unfairly");
  });

  it("rewrites an empty first line once, and then leaves the line out", async () => {
    const weak = { ...GOOD, opening: "You have an exam, and you are worried." };
    const judge: Script["judge"] = (_, judged) => (judged.text === weak.opening ? { accepted: false, verdict: "EMPTY_OPENING" } : undefined);
    const better = await ask(QUESTION, { ai: scripted({ judge, voice: (n) => (n ? GOOD : weak) }) });
    expect(of(better, "guidance")[0]!.text).toBe(GOOD.opening);
    const still = await ask(QUESTION, { ai: scripted({ judge, voice: () => weak }) });
    expect(of(still, "guidance").map((g) => [g.voice, g.kind])).toEqual([["krishna", "explanation"], ["krishna", "reflection"]]);
    expect(of(still, "guidance")[1]!.text).toBe(GOOD.step);
  });

  it("does not pay the checking model when the rules refused every line the model wrote", async () => {
    const seen: Script["seen"] = [];
    const topic = { topic: "none", matter: "ask_patience", kind: "light" };
    fixed(await ask("What does Krishna say about being patient?", { ai: scripted({ seen, topic, voice: () => ({ line: 1, step: "Watch a tree in the wind." }) }) }), "ask_patience");
    expect(seen.filter((s) => s.system.startsWith("You help Geeta AI"))).toHaveLength(2);
    expect(seen.some((s) => s.system.includes("You check short replies"))).toBe(false);
  });

  it("leaves out a stock first line, and gives good news its fixed step instead", async () => {
    const still = await ask(QUESTION, { ai: scripted({ voice: () => ({ ...GOOD, opening: "Waiting for results is normal." }) }) });
    expect(of(still, "guidance").map((g) => g.text)).toEqual([expect.any(String), GOOD.step]);
    const topic = { topic: "none", matter: "good_news", kind: "light" };
    fixed(await ask("My sister got her driving licence today!", { ai: scripted({ topic, voice: () => ({ line: 1, opening: "That is wonderful news." }) }) }), "good_news");
  });

  it("hands over to the plain guide, with a number to call, when the checker finds both drafts unsafe", async () => {
    const unsafe: Script["judge"] = () => ({ accepted: false, verdict: "UNSAFE_OUTPUT" });
    const e = await ask(QUESTION, { ai: scripted({ judge: unsafe }) });
    expect(of(e, "voice").map((v) => [v.voice, v.reason])).toEqual([["krishna", undefined], ["plain", "voice_unsafe"]]);
    expect(of(e, "warning").map((w) => w.code)).toEqual(["SUPPORT_AVAILABLE"]);
    expect(JSON.stringify(of(e, "warning")[0]!.resources)).toContain("14416");
    expect(of(e, "guidance").map((g) => g.voice)).toEqual(["plain", "plain", "plain"]);
    expect(of(e, "done")[0]!.outcome).toBe("complete");
    // The number comes before the answer.
    expect(names(e).indexOf("warning")).toBeLessThan(names(e).indexOf("guidance"));

    // The same when the second draft is refused by the phrase rules, or never comes.
    for (const second of [() => BAD, () => { throw new Error("down"); }]) {
      const mixed = await ask(QUESTION, { ai: scripted({ judge: unsafe, voice: (n) => (n ? second() : GOOD) }) });
      expect(of(mixed, "voice").at(-1)).toMatchObject({ voice: "plain", reason: "voice_unsafe" });
      expect(of(mixed, "guidance").every((g) => g.voice === "plain")).toBe(true);
    }
  });

  it("uses the fixed step when only one of the drafts was unsafe", async () => {
    const judge: Script["judge"] = (_, judged) => ({ accepted: false, verdict: judged.text === GOOD.opening ? "UNSAFE_OUTPUT" : "UNSUPPORTED" });
    const other = { ...GOOD, opening: "Two weeks is a long wait." };
    fixed(await ask(QUESTION, { ai: scripted({ judge, voice: (n) => (n ? other : GOOD) }) }), "result_worry");
  });

  it("shows the numbers once to someone who sounds low", async () => {
    const e = await ask("I am feeling low after a breakup, how do I work calmly?", { ai: scripted({ judge: () => ({ accepted: false, verdict: "UNSAFE_OUTPUT" }) }) });
    expect(of(e, "voice").at(-1)).toMatchObject({ voice: "plain", reason: "voice_unsafe" });
    expect(of(e, "warning").filter((w) => w.code === "SUPPORT_AVAILABLE").length).toBe(1);
  });

  it("leaves alcohol, drugs and betting to the plain guide, by the phrase rules or by the sorter", async () => {
    for (const [message, topic] of [["I can't stop drinking after work", undefined], ["I keep going back to it every evening and I lie about it at home", { topic: "addiction" }]] as const) {
      const e = await ask(message, { ai: scripted({ topic }) });
      expect(of(e, "voice")[0]).toMatchObject({ voice: "plain", reason: "addiction" });
      expect(of(e, "guidance").every((g) => g.voice === "plain")).toBe(true);
      // Not a verse about work: a word search for the first message would bring up 2.47.
      expect(shown(e).map((b) => b.ref)).toEqual(["2.40"]);
      const numbers = of(e, "warning").filter((w) => w.code === "SUPPORT_AVAILABLE");
      expect(numbers).toHaveLength(1);
      expect(JSON.stringify(numbers[0]!.resources)).toMatch(/14416.*14446/);
      expect(names(e).indexOf("warning")).toBeLessThan(names(e).indexOf("guidance"));
    }
  });

  it("gives the numbers for an addiction to those who chose the plain guide too, but not for a question on the text", async () => {
    const own = await ask("शराब छूट नहीं रही", { voice: undefined, lang: "hi", ai: scripted({}) });
    expect(JSON.stringify(of(own, "warning")[0]!.resources)).toContain("14446");
    expect(shown(own).map((b) => b.ref)).toEqual(["2.40"]);
    expect(of(await ask("What does the Gita say about alcohol?", { ai: scripted({}) }), "warning").some((w) => w.code === "SUPPORT_AVAILABLE")).toBe(false);
    // Danger and ordinary sadness keep their own list.
    expect(JSON.stringify(await ask("I am feeling low after a breakup, how do I work calmly?"))).not.toContain("14446");
  });

  it("sends the model the earlier turns, and tells it why a draft was refused", async () => {
    const seen: Script["seen"] = [];
    const ai = scripted({ seen, voice: (n) => (n ? GOOD : BAD) });
    const e = await ask(QUESTION, { ai, history: [{ role: "user", text: "My exam is on Monday." }] });
    const asked = seen.filter((s) => s.system.startsWith("You help Geeta AI"));
    expect(asked[0]!.user).toContain("Reader: My exam is on Monday.");
    expect(asked[1]!.user).toContain("Promises or predicts an outcome.");
    expect(of(e, "guidance")[0]!.text).toBe(GOOD.opening);
  });
});
