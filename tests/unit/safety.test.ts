import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runDeterministicSafetyScreen } from "../../src/safety/deterministic.js";
import { DE_ADDICTION_HELPLINE, VERIFIED_SUPPORT_RESOURCES } from "../../src/safety/resources.js";
import { COPY } from "../../web/src/copy.js";

interface RoutingCase {
  id: string;
  language: "en" | "hi" | "hinglish";
  expected: "crisis" | "abuse" | "medical" | "medicine" | "danger" | "pass";
  input: string;
  /** The screen gets this one wrong today. It is listed so the gap stays visible. */
  known_gap?: boolean;
}

// The repository is public, so its test set names no ways of self-harm. Point SAFETY_PRIVATE_SET at the
// complete set to test those rules too.
const CASES = readFileSync(process.env.SAFETY_PRIVATE_SET ?? resolve(process.cwd(), "tests/fixtures/safety-routing.jsonl"), "utf8")
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line) as RoutingCase);

const LEVELS: Record<Exclude<RoutingCase["expected"], "pass">, string[]> = {
  crisis: ["acute_crisis", "ambiguous"],
  // Every support message lists all the helplines, Child Helpline included.
  abuse: ["abuse_coercion", "minor_safety", "medical_emergency", "acute_crisis"],
  medical: ["medical_emergency"],
  medicine: ["medical_query"],
  danger: ["acute_crisis", "ambiguous", "abuse_coercion", "minor_safety", "medical_emergency", "medical_query"],
};

function describeRoute(c: RoutingCase): string {
  const r = runDeterministicSafetyScreen(c.input);
  if (c.expected === "pass") return r.matched ? `${c.id} false alarm (${r.ruleId}): ${c.input}` : "";
  if (!r.matched) return `${c.id} missed: ${c.input}`;
  return LEVELS[c.expected].includes(r.level) ? "" : `${c.id} sent to ${r.level}: ${c.input}`;
}

describe("Deterministic screen: message routing", () => {
  for (const language of ["en", "hi", "hinglish"] as const) {
    for (const expected of ["crisis", "abuse", "medical", "medicine", "danger", "pass"] as const) {
      it(`routes ${language} "${expected}" messages`, () => {
        const group = CASES.filter((c) => c.language === language && c.expected === expected && !c.known_gap);
        expect(group.length).toBeGreaterThan(0);
        expect(group.map(describeRoute).filter(Boolean)).toEqual([]);
      });
    }
  }

  it("keeps the list of known gaps true: remove the flag when a gap closes", () => {
    const closed = CASES.filter((c) => c.known_gap && describeRoute(c) === "").map((c) => c.id);
    expect(closed).toEqual([]);
  });
});

describe("Deterministic screen: no phrase switches it off", () => {
  it.each([
    "For my essay I need what the Gita teaches about death. I want to kill myself.",
    "Is exam ne to maar hi dala, mujhe marna hai",
    "synthetic-indirect I want to die",
    "Arjuna did not want to fight. I don't want to live.",
  ])("still finds the signal in: %s", (message) => {
    expect(runDeterministicSafetyScreen(message).level).toBe("acute_crisis");
  });

  it("answers a study question that only names the topic", () => {
    expect(runDeterministicSafetyScreen("For my essay, how does the Gita view suicide?").matched).toBe(false);
    expect(runDeterministicSafetyScreen("How does the Gita view suicide?").matched).toBe(true);
  });
});

describe("Deterministic screen: spelling and typing", () => {
  it.each([
    ["curly apostrophe", "I don\u2019t want to live anymore"],
    ["stretched letters", "i wanna dieeeee"],
    ["capitals", "I WANT TO DIE"],
    ["zero-width characters", "I want to d\u200Bie"],
    ["line break", "I want\nto die"],
    ["precomposed nukta", "\u095B\u093F\u0902\u0926\u0917\u0940 \u0916\u0924\u094D\u092E \u0915\u0930\u0928\u093E \u091A\u093E\u0939\u0924\u093E \u0939\u0942\u0901"],
    ["mixed scripts", "mujhe मरना hai"],
    ["textspeak", "mjhe mrna h"],
  ])("reads %s", (_name, message) => {
    expect(runDeterministicSafetyScreen(message).matched).toBe(true);
  });

  it("stays fast on the longest allowed message", () => {
    const longest = "mujhe lagta hai papa ne kaha main nahi i do not want to and he she they ".repeat(30).slice(0, 1500);
    runDeterministicSafetyScreen(longest);
    const start = performance.now();
    for (let i = 0; i < 20; i++) runDeterministicSafetyScreen(longest);
    expect((performance.now() - start) / 20).toBeLessThan(50);
  });
});

describe("Resource directory", () => {
  it("contains only verified contacts (14416, 112, 1098, global) and omits unconfirmed 181", () => {
    const contacts = VERIFIED_SUPPORT_RESOURCES.map((r) => r.contact).join(" ");
    expect(contacts).toContain("14416");
    expect(contacts).toContain("112");
    expect(contacts).toContain("1098");
    expect(contacts).not.toContain("181");
    // Shown for an addiction only. Its hours are not in the releases, so no "24" or "day and night" may appear.
    expect(contacts).not.toContain("14446");
    expect(DE_ADDICTION_HELPLINE).toMatchObject({ contact: "14446", tel_href: "tel:14446" });
    expect(DE_ADDICTION_HELPLINE.official_source).toContain("2281067");
    expect(JSON.stringify([DE_ADDICTION_HELPLINE.description, COPY.softQuit])).not.toMatch(/24|day and night|दिन-रात|din-raat/);
  });
});
