// Verses that condemn or threaten people never come up by themselves for an everyday question (ADR-032).
import { describe, expect, it } from "vitest";
import { runHybridRetrieval } from "../../src/retrieval/hybrid.js";
import { HARSH_VERSES, mayComeUp } from "../../src/retrieval/harsh-verses.js";
import { searchVerses } from "../../src/retrieval/verse-search.js";
import { MATTERS, pickVerse } from "../../src/voice/counsel.js";
import { buildPublicCorpus, verses } from "../support/public-corpus.js";

const listed = HARSH_VERSES.flatMap((k) => k.refs);
const edge = (id: string, weight: number) => ({ concept_id: "concept:krodha", verse_id: id, weight, evidence_passage_id: `P-${id}-en`, reviewed_by: "test" });
/** As scripts/ingest-public-domain.ts links them: 16.21 comes up for every word for anger. */
const corpus = await buildPublicCorpus([edge("BG-02-62", 1), edge("BG-02-63", 0.95), edge("BG-16-21", 0.85)]);
const found = async (message: string) => (await runHybridRetrieval({ message, corpus })).bundles.map((b) => b.ref);

describe("The list of harsh verses", () => {
  it("names real verses, each once", () => {
    const real = new Set(verses.map((v) => v.ref));
    expect(listed.filter((ref) => !real.has(ref))).toEqual([]);
    expect(new Set(listed).size).toBe(listed.length);
  });

  it("holds every verse that names hell or demons, or calls people vile, senseless, thieves or hypocrites", () => {
    const harsh = /\b(?:hell|demon\w*|vilest|senseless|malicious|hypocrite|thief|pitiable|perverted|stupidity|womb of sin)\b/i;
    const missing = verses.filter((v) => v.translations.some((p) => harsh.test(p.text)) && !listed.includes(v.ref));
    expect(missing.map((v) => v.ref)).toEqual([]);
  });
});

describe("An everyday question", () => {
  it.each([
    "I get angry over small things", "छोटी-छोटी बात पर गुस्सा आ जाता है", "krodh bahut aata hai", "I keep procrastinating", "I feel lazy and sleep all day", "I am greedy for money", "I have doubts about God",
    "I was insulted at work and feel dishonour", "I lost my job and feel like a fool", "My family is destroyed by divorce", "I hate my brother", "I am proud of my wealth", "I did something evil", "I ate too much food",
    "I can't stop gambling", "I feel I live in vain", "Life is hell", "Why do women get treated badly?",
    // The words are there, but it is their own fear.
    "I am a sinner, will I go to hell?", "Does the Gita say I will go to hell?", "Am I a demon?", "क्या मैं नरक में जाऊँगा?", "Kya main paapi hoon, narak milega?", "मैं नरक में जाऊँगा या नहीं, जानना है", "Main narak me jaunga ya nahi jaanna hai", "I am a woman of low caste, am I allowed to read the Gita?",
  ])("brings up none of them: %s", async (message) => {
    expect(listed.filter((ref) => mayComeUp({ ref }, message))).toEqual([]);
    expect((await found(message)).filter((ref) => listed.includes(ref))).toEqual([]);
  });

  it("still gets the other verses the search found", async () => {
    expect(await found("छोटी-छोटी बात पर गुस्सा आ जाता है")).toEqual(["2.62", "2.63"]);
    expect(await found("I get angry over small things")).toHaveLength(3);
  });

  it("gets no verse when nothing else fits", async () => {
    // 18.28 is the only verse with this word.
    const r = await runHybridRetrieval({ message: "procrastinating", corpus });
    expect(r.bundles).toEqual([]);
    expect(r.warnings).toContain("NO_RELEVANT_VERSE");
  });
});

describe("The harsh verses still open", () => {
  it.each(["16.9", "Explain Gita 16.9", "Gita 16.9 scares me", "अध्याय १६ श्लोक ९"])("by number: %s", async (message) => {
    expect(await found(message)).toEqual(["16.9"]);
  });

  it("in Search", async () => {
    expect((await searchVerses(corpus, "demoniacal", 20)).map((h) => h.ref)).toContain("16.4");
  });

  it.each([
    ["What is the demoniacal nature?", "16.6"],
    ["Tell me about hell in the Gita", "16.21"],
    ["What does the Gita say about anger?", "16.21"],
    ["I want to know what the Gita says about hell", "16.21"],
    ["What does the Gita say about women?", "9.32"],
  ])("for a question plainly about them: %s", async (message, ref) => {
    expect(await found(message)).toContain(ref);
  });

  it.each([
    ["मुझे असुर स्वभाव के बारे में बताइए", "16.7"],
    ["गीता में नरक के बारे में क्या लिखा है?", "16.21"],
    ["Gita me narak ke baare me kya likha hai", "16.16"],
    ["अध्याय १६ में क्या है?", "16.10"],
    ["मैं असुरों के बारे में जानना चाहता हूँ", "16.7"],
    ["Main asuron ke baare me jaanna chahta hoon", "16.7"],
    ["What is tamasic action?", "18.25"],
    ["Mujhe Gita ke tamas gun ke baare me batao", "18.28"],
    ["Why did Arjuna refuse to fight?", "2.3"],
    ["Does the Gita allow killing?", "18.17"],
  ])("in every language: %s", (message, ref) => {
    expect(mayComeUp({ ref }, message)).toBe(true);
  });
});

describe("Krishna's voice", () => {
  const picks = (matter: string, message: string) => {
    const recent: string[] = [];
    return Array.from({ length: 20 }, () => pickVerse(matter, message, recent)!.ref);
  };

  it("rests no answer to an everyday question on a harsh verse", () => {
    for (const matter of Object.keys(MATTERS)) expect(picks(matter, "I get angry over small things").filter((ref) => listed.includes(ref)), matter).toEqual([]);
  });

  it("may speak on 16.21 when asked what the Gita says about anger", () => {
    expect(picks("ask_anger", "What does the Gita say about anger?")).toContain("16.21");
  });
});
