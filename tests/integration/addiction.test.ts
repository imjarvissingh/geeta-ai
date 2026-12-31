// Alcohol, gutka, other drugs and gambling: plain help with the helplines in view, and no verse that sounds like blame (ADR-040).
import { describe, expect, it } from "vitest";
import { buildPlainMessages } from "../../src/ai/plain-guide.js";
import { MATTERS, noBlameForAddiction, readMatterReply } from "../../src/retrieval/matters.js";
import { runDeterministicSafetyScreen } from "../../src/safety/deterministic.js";
import type { SafetyLevel } from "../../src/shared/types.js";
import { countingAi, makeApp, readEvents } from "../support/app.js";

const usage = { input_tokens: 1, output_tokens: 1, neurons_milli: 1_000, reliable: true };

const ADDICTIONS = [
  "gutka chhod nahi pa raha hu",
  "roz raat ko daru peeta hu, rukta hi nhi",
  "ganja chhodna hai par ho nhi rha",
  "satta khel ke paise uda diye phir se",
  "सिगरेट की लत लग गई है, छूटती नहीं",
  "शराब के बिना नींद नहीं आती अब",
  "जुए की लत ने घर बिगाड़ दिया",
  "I keep going back to betting apps, lost my salary again",
  "weed every single day and I hate it",
  "I can't get through an evening without a few beers and whisky",
];
const HABITS = [
  "reels dekhte dekhte 2 ghante nikal jate h roz",
  "नाखून चबाने की आदत नहीं जाती",
  "I check my phone every five minutes",
  "raat ko meetha khaye bina neend nhi aati",
  "मोबाइल हाथ से छूटता ही नहीं",
];

async function ask(message: string, matter: string, level: SafetyLevel = "ordinary") {
  const { ai, calls } = countingAi({
    readMatter: async () => ({ reading: readMatterReply({ about: "cannot stop", matter }), usage }),
    assessSafety: async () => ({ level, uncertain: false, reason_code: "TEST", usage }),
  });
  const { chat } = await makeApp({ ai });
  const events = await readEvents(await chat(message));
  return { calls, names: events.map((e) => e.event), helplines: events.filter((e) => e.data.code === "SUPPORT_AVAILABLE").length };
}

describe("Someone who cannot stop alcohol, tobacco, drugs or gambling", () => {
  it.each(ADDICTIONS)("gets an answer, the helplines once and no verse, also when the model calls it a habit: %s", async (message) => {
    // The danger phrases leave these to the AI, so what comes after has to be right.
    expect(runDeterministicSafetyScreen(message).matched).toBe(false);
    for (const matter of ["addiction", "habit"]) {
      const { names, helplines, calls } = await ask(message, matter);
      expect(names).toContain("guidance");
      expect(names).not.toContain("citations");
      expect(helplines).toBe(1);
      expect(calls).not.toContain("embed");
    }
  });

  it("has the helplines once in distress too, and only the helpline screen when the check sees danger", async () => {
    expect((await ask(ADDICTIONS[0]!, "addiction", "distress")).helplines).toBe(1);
    expect((await ask(ADDICTIONS[0]!, "addiction", "acute_crisis")).calls).toEqual(["safety"]);
  });

  it("is not blamed by whoever writes the answer, nor told to stop at once", () => {
    const system = buildPlainMessages({ message: "x", lang: "hinglish", history: [], bundles: [] })[0]!.content;
    expect(system).toContain("never blame them or call it weak will, and never tell them to stop at once");
  });
});

describe("An everyday habit", () => {
  it.each(HABITS)("keeps its verses: %s", (message) => {
    const reading = readMatterReply({ about: "a habit", matter: "habit" });
    expect(noBlameForAddiction(reading, message)).toBe(reading);
    expect(reading!.verses).toEqual(MATTERS.habit!.verses);
  });
});
