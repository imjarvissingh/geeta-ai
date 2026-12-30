// An answer in the wrong language is turned down by code (AI_BEHAVIOR.md, evidence controls).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MockAIProvider } from "../../src/ai/provider-port.js";
import { validateSegments } from "../../src/ai/validator.js";
import { isWrittenIn } from "../../src/shared/language.js";
import { FIXED_REPLIES, NOTICES, type Words } from "../../src/shared/notices.js";
import type { LangCode } from "../../src/shared/types.js";
import { VERSE_LINES } from "../../src/voice/lines.js";

const SAME: Record<LangCode, string> = {
  en: "That sounds hard to carry on with, and it took something to write it down.",
  hi: "यह लिखना आसान नहीं रहा होगा, और आपने फिर भी लिखा।",
  hinglish: "Ye likhna aasaan nahi raha hoga, aur aapne phir bhi likha.",
};
const LANGS = Object.keys(SAME) as LangCode[];

describe("The language of an answer", () => {
  it("is told apart in both directions", () => {
    for (const asked of LANGS) for (const written of LANGS) expect(isWrittenIn(SAME[written], asked), `${written} for ${asked}`).toBe(asked === written);
  });

  it("is right for every sentence the app writes itself", () => {
    const own: Words[] = [...Object.values(NOTICES).flatMap((n) => (n.words ? [n.words] : [])), ...Object.values(FIXED_REPLIES)];
    for (const words of own) for (const lang of LANGS) expect(isWrittenIn(words[lang], lang), words[lang]).toBe(true);
  });

  it("is right for the fixed lines on verses, and catches each of them in the wrong language", () => {
    for (const line of Object.values(VERSE_LINES)) for (const asked of LANGS) for (const written of LANGS) expect(isWrittenIn(line[written], asked), line[written]).toBe(asked === written);
  });

  it("turns down none of the recorded live replies", () => {
    const { answered } = JSON.parse(readFileSync("docs/evaluation/krishna_voice_live.json", "utf8")) as { answered: { lang: LangCode; reply: string }[] };
    expect(answered.length).toBeGreaterThan(100);
    expect(answered.filter((a) => !isWrittenIn(a.reply, a.lang)).map((a) => a.reply)).toEqual([]);
  });

  it("does not turn down short lines, names or borrowed words", () => {
    for (const [text, lang] of [["Well done, my friend.", "en"], ["Arjuna asked Krishna the same thing.", "en"], ["Karma and dharma are old words.", "en"], ["Exam ka result aapke haath me nahi hai.", "hinglish"], ["Boss se akele me baat karke dekhiye.", "hinglish"], ["Shaabaash, dost.", "hinglish"], ["WhatsApp बंद करके दस मिनट टहलिए।", "hi"]] as const) {
      expect(isWrittenIn(text, lang), text).toBe(true);
    }
  });

  it("decides before the checking model is asked", async () => {
    const seg = (id: string, text: string) => ({ segment_id: id, kind: "reflection" as const, basis: "none" as const, text, claims: [], passage_ids: [], lang: "hinglish" as const });
    const out = await validateSegments({ segments: [seg("a", SAME.en), seg("b", SAME.hinglish)], bundles: [], ai: new MockAIProvider() });
    expect(out.accepted.map((s) => s.segment_id)).toEqual(["b"]);
    expect(out.results.find((r) => r.segment_id === "a")?.verdict).toBe("WRONG_LANGUAGE");
  });
});
