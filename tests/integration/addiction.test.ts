// Alcohol, gutka, other drugs and gambling: plain help with the helplines in view, and no verse on craving (ADR-040).
import { describe, expect, it } from "vitest";
import { buildPlainMessages } from "../../src/ai/plain-guide.js";
import { MATTERS, noBlameForAddiction, readMatterReply, wantsDeAddictionLine } from "../../src/retrieval/matters.js";
import { runDeterministicSafetyScreen } from "../../src/safety/deterministic.js";
import type { SafetyLevel, SupportResource } from "../../src/shared/types.js";
import { DE_ADDICTION_SUPPORT_RESOURCES, VERIFIED_SUPPORT_RESOURCES } from "../../src/safety/resources.js";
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
  const shown = events.filter((e) => e.data.code === "SUPPORT_AVAILABLE");
  const ids = shown.map((e) => (e.data.resources as SupportResource[]).map((r) => r.id));
  return { calls, events, names: events.map((e) => e.event), helplines: shown.length, ids: ids[0] ?? [] };
}

describe("Someone who cannot stop alcohol, tobacco, drugs or gambling", () => {
  it.each(ADDICTIONS)("gets an answer, the helplines once and no search for a verse, also when the model calls it a habit: %s", async (message) => {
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

describe("The de-addiction number", () => {
  const GAMBLING = /satta|जुए|betting/;
  const everyone = VERIFIED_SUPPORT_RESOURCES.map((r) => r.id);
  const withIt = ["in-tele-manas", "in-de-addiction-14446", "in-erss-112", "in-child-1098", "global-local-emergency"];

  it.each(ADDICTIONS)("comes second for a substance, and not for gambling, which its source does not name: %s", async (message) => {
    const expected = GAMBLING.test(message) ? everyone : withIt;
    expect((await ask(message, "addiction")).ids).toEqual(expected);
    // In distress the helplines come before the matter is known, so they must not wait for it.
    expect((await ask(message, "addiction", "distress")).ids).toEqual(expected);
  });

  it("comes for a substance the word list does not know, when the model names an addiction", () => {
    expect(wantsDeAddictionLine("cough syrup ke bina reh nahi pata", "addiction")).toBe(true);
    expect(wantsDeAddictionLine("cough syrup ke bina reh nahi pata")).toBe(false);
  });

  it("is on no other list: not for a low mood, nor for someone in danger", async () => {
    expect(everyone).not.toContain("in-de-addiction-14446");
    expect((await ask("kuch bhi accha nahi lagta", "low_mood")).ids).toEqual(everyone);
    const { events } = await ask(ADDICTIONS[1]!, "addiction", "acute_crisis");
    expect(JSON.stringify(events)).not.toContain("14446");
  });

  it("says where it was read and when", () => {
    expect(DE_ADDICTION_SUPPORT_RESOURCES.find((r) => r.id === "in-de-addiction-14446")).toMatchObject({
      tel_href: "tel:14446",
      official_source: "Press Information Bureau press note 160770 (11 November 2026)",
      checked_date: "2026-12-31",
    });
  });
});

describe("An everyday habit", () => {
  it.each(HABITS)("keeps its verses: %s", (message) => {
    const reading = readMatterReply({ about: "a habit", matter: "habit" });
    expect(noBlameForAddiction(reading, message)).toBe(reading);
    expect(reading!.verses).toEqual(MATTERS.habit!.verses);
  });
});
