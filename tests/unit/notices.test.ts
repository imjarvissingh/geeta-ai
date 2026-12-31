// Every notice a reader can meet has plain words in all three languages, or never reaches the screen (UXR-07).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AI_LABEL } from "../../src/shared/constants.js";
import { FIXED_REPLIES, NOTICES, noticeWords, type NoticeName, type Words } from "../../src/shared/notices.js";
import { quoteNoteFor } from "../../src/shared/quoted-speech.js";
import { KRISHNA_VOICE_LABEL, PLAIN_VOICE_LABEL, STEP_ASIDE_MESSAGE } from "../../src/voice/copy.js";
import { COPY, ERRORS } from "../../web/src/copy.js";

const spoken = Object.entries(NOTICES).filter(([, n]) => n.words !== null) as [string, { words: Words }][];
const all: [string, Partial<Words>][] = [
  ...spoken.map(([name, n]): [string, Words] => [`notice ${name}`, n.words]),
  ...Object.entries(FIXED_REPLIES).map(([name, w]): [string, Words] => [`reply ${name}`, w]),
  ...Object.entries(COPY).map(([name, w]): [string, Words] => [`page ${name}`, w]),
  ...["BG-01-03", "BG-02-42", "BG-03-10", "BG-03-11", "BG-03-12", "BG-16-08", "BG-16-13", "BG-18-03"].map((id): [string, Words] => [`quote ${id}`, quoteNoteFor(id)!]),
  ...Object.entries(STEP_ASIDE_MESSAGE).map(([name, w]): [string, Words] => [`reply plain guide, ${name}`, w]),
  ["AI label", AI_LABEL],
  ["voice label", KRISHNA_VOICE_LABEL],
  ["plain guide label", PLAIN_VOICE_LABEL],
];

describe("Notices", () => {
  it("have words in English, Hindi and Hinglish, every one", () => {
    const missing = all.flatMap(([name, words]) => (["en", "hi", "hinglish"] as const).filter((lang) => !words[lang]?.trim()).map((lang) => `${name}: ${lang}`));
    expect(missing).toEqual([]);
  });

  it("are in their own language and script", () => {
    for (const [name, words] of all.filter(([name]) => !name.startsWith("page"))) {
      expect(words.hi, name).toMatch(/[\u0900-\u097f]/);
      expect(words.hinglish, name).not.toMatch(/[\u0900-\u097f]/);
      expect(words.hinglish, name).not.toBe(words.en);
    }
  });

  it("are words for people: no codes, no editors' names for a numbering, nothing about how the app is built", () => {
    for (const [name, words] of all) {
      for (const text of Object.values(words)) expect(text, name).not.toMatch(/[A-Z]{3,}_[A-Z]|ch13|segment|retriev|guidance|validat|budget|AI-assisted/i);
    }
  });

  it("keeps two notices off the screen on purpose, and only those", () => {
    const silent = (Object.keys(NOTICES) as NoticeName[]).filter((n) => noticeWords(n, "en") === null);
    expect(silent).toEqual(["word_search", "out_of_scope"]);
  });

  it("says nothing for a notice it does not know", () => {
    for (const name of [undefined, null, "", "LEXICAL_ONLY", "constructor", "toString", 3]) expect(noticeWords(name, "hi")).toBeNull();
  });

  it("lets no notice leave the server without a name from the list", () => {
    const code = readFileSync("src/worker/chat-orchestrator.ts", "utf8");
    const sent = code.split('emit("warning"').slice(1).map((rest) => rest.slice(0, 60));
    // One sends the listed notices. The other two send the helplines, above or under the answer, and the page has its own line for them.
    expect(sent).toHaveLength(3);
    expect(sent.filter((s) => s.includes("NOTICES[name].code"))).toHaveLength(1);
    expect(sent.filter((s) => s.includes("SUPPORT_AVAILABLE"))).toHaveLength(2);
  });

  it("has page words for every refusal", () => {
    for (const key of Object.values(ERRORS)) expect(COPY[key]).toBeDefined();
  });
});
