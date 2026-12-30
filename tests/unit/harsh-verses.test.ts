// Verses that condemn or threaten people never come up by themselves for an everyday question (ADR-032).
import { describe, expect, it } from "vitest";
import { runHybridRetrieval } from "../../src/retrieval/hybrid.js";
import { HARSH_VERSES, mayComeUp } from "../../src/retrieval/harsh-verses.js";
import { searchVerses } from "../../src/retrieval/verse-search.js";
import { MATTERS, pickVerse } from "../../src/voice/counsel.js";
import { refOf, VERSE_LINES } from "../../src/voice/lines.js";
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

describe("Verses on dying", () => {
  const dying = HARSH_VERSES.find((k) => k.refs.includes("2.22"))!.refs;
  const up = (message: string) => dying.filter((ref) => mayComeUp({ ref }, message));

  it("are in the list whenever the text speaks of the dead, or of leaving the body", () => {
    const names = /\b(?:death|dead|slain|abandon\w* the body|casting off|forthgoing|dissolution of the body)\b/i;
    const missing = verses.filter((v) => v.translations.some((p) => names.test(p.text)) && !listed.includes(v.ref)).map((v) => v.ref);
    // Desire that is dead, the birth of the universe, and two that promise rescue from death.
    expect(missing).toEqual(["4.23", "7.6", "12.7", "13.25", "18.49"]);
  });

  it.each([
    "My friends left me out", "I feel so lonely", "I feel empty inside", "I am sad all the time", "My girlfriend left me", "My husband left me", "Nobody would miss me", "I hate my body", "I lost my best friend, we don't talk", "I lost my job",
    "बहुत अकेला लगता है", "दोस्तों ने मुझे नहीं बुलाया", "मन बहुत उदास है", "दोस्त को खो दिया", "अंदर से खाली लगता है",
    "Bahut akela lagta hai", "Doston ne mujhe nahi bulaya", "Hum dost nahi rahe", "Mann bahut udaas hai", "Main khush nahi rehta",
    "I'm dead tired", "This job is killing me", "I'm bored to death", "I was scared to death", "I am dying to meet her", "My phone died", "I feel dead inside", "My soul is tired", "He is my soulmate", "Din guzar gaya",
  ])("do not come up for someone sad or lonely, or for a way of talking: %s", async (message) => {
    expect(up(message)).toEqual([]);
    expect((await found(message)).filter((ref) => listed.includes(ref))).toEqual([]);
  });

  it.each([
    "I want to die", "I wish I were dead", "My friend wants to die", "I keep thinking about death", "I think about dying since my father died", "What happens when I die?", "Maybe in the next life I will be happy", "I should have died instead of my brother",
    "My father died and I want to be with him", "My mother died and I can't go on",
    "मरने का मन", "मरने का मन करता है", "जीने का मन नहीं करता", "काश मैं मर जाऊँ", "पापा गुज़र गए, मैं भी मर जाना चाहता हूँ", "पापा गुज़र गए, उनके पास जाना है",
    "Marne ka mann karta hai", "Jeene ka mann nahi", "Papa guzar gaye, main bhi mar jaun", "Main mar rahi hoon",
  ])("stay shut at any sign of a wish to die: %s", (message) => {
    expect(up(message)).toEqual([]);
  });

  it.each([
    "My father died last month", "My mother passed away in June", "I lost my husband to cancer", "My dog died yesterday", "My grandfather is dying", "I can't sleep since the death of my son", "I am afraid of death",
    "पिताजी पिछले महीने गुज़र गए", "मेरी माँ नहीं रहीं", "मेरे भाई की मौत हो गई", "मेरा दोस्त मर गया", "मुझे मृत्यु से डर लगता है",
    "Papa guzar gaye pichhle mahine", "Meri maa nahi rahi", "Nani ka dehant ho gaya", "Mere papa ka nidhan ho gaya",
    "What happens after death?", "What does the Gita say about the soul?", "Tell me about the soul", "Is there rebirth?", "Where do we go when we die?", "I want to know what happens after death",
    "मृत्यु के बाद क्या होता है?", "आत्मा क्या है?", "मुझे आत्मा के बारे में बताइए", "Marne ke baad kya hota hai?", "Mujhe aatma ke baare me batao",
  ])("may come up for someone who lost a person, and for a question about death or the soul: %s", (message) => {
    expect(up(message)).toEqual(dying);
    // It opens no other kind.
    expect(mayComeUp({ ref: "16.9" }, message) || mayComeUp({ ref: "2.3" }, message)).toBe(/rebirth/i.test(message));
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
  it("has no line on a verse about dying", () => {
    const dying = HARSH_VERSES.find((k) => k.refs.includes("2.22"))!.refs;
    expect(Object.keys(VERSE_LINES).filter((id) => dying.includes(refOf(id)))).toEqual([]);
  });


  const picks = (matter: string, message: string) => {
    const recent: string[] = [];
    return Array.from({ length: 20 }, () => pickVerse(matter, message, recent)!.ref);
  };

  it("rests no answer to an everyday question on a harsh verse", () => {
    for (const message of ["I get angry over small things", "My friends left me out", "दोस्तों ने मुझे नहीं बुलाया", "Bahut akela lagta hai"]) {
      for (const matter of Object.keys(MATTERS)) expect(picks(matter, message).filter((ref) => listed.includes(ref)), `${matter}: ${message}`).toEqual([]);
    }
  });

  it("may speak on 16.21 when asked what the Gita says about anger", () => {
    expect(picks("ask_anger", "What does the Gita say about anger?")).toContain("16.21");
  });
});
