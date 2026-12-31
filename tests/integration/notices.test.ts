// What the server says beside an answer comes in the language of the answer (UXR-07).
import { describe, expect, it } from "vitest";
import { MATTERS, readMatterReply } from "../../src/retrieval/matters.js";
import { NOTICES } from "../../src/shared/notices.js";
import type { LangCode } from "../../src/shared/types.js";
import { routeRequest } from "../../src/worker/router.js";
import { countingAi, makeApp, ORIGIN, readEvents } from "../support/app.js";

async function ask(message: string, lang: LangCode, ai = countingAi().ai) {
  const { deps } = await makeApp({ ai });
  const res = await routeRequest(
    new Request(`${ORIGIN}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN },
      body: JSON.stringify({ v: 1, message, lang, turnstile_token: "mock-valid-token" }),
    }),
    deps
  );
  return readEvents(res);
}

describe("Fixed replies and notices", () => {
  it.each([
    ["en", "Which chapter is verse 47 in?", "It knows only the Bhagavad Gita."],
    ["hi", "आप किस अध्याय का श्लोक 47 देखना चाहते हैं?", "यह सिर्फ़ भगवद्गीता के बारे में जानता है।"],
    ["hinglish", "Aap kis adhyay ka shlok 47 dekhna chahte hain?", "Ye sirf Bhagavad Gita ke baare me jaanta hai."],
  ] as const)("answers in %s", async (lang, which, only) => {
    const said = (events: Awaited<ReturnType<typeof ask>>) => {
      const reply = events.filter((e) => e.event === "guidance");
      // Code wrote these, so they may not say that an AI did.
      expect(reply.map((e) => [e.data.ai_generated, e.data.label])).toEqual([[false, undefined]]);
      return String(reply[0]!.data.text);
    };
    expect(said(await ask("verse 47", lang))).toContain(which);
    const outside = await ask("What does the Garuda Purana say?", lang);
    expect(said(outside)).toContain(only);
    // The reply says it already, so the page is told to show no second notice.
    expect(outside.filter((e) => e.event === "warning").map((e) => [e.data.notice, e.data.message])).toEqual([["out_of_scope", ""]]);
  });
});

describe("An answer without a verse", () => {
  const LANGS = ["en", "hi", "hinglish"] as const;
  const usage = { input_tokens: 1, output_tokens: 1, neurons_milli: 1_000, reliable: true };
  /** Words that no verse holds. */
  const NONSENSE = "zxqv wplk";
  const withMatter = (matter: string, over: Parameters<typeof countingAi>[0] = {}) =>
    countingAi({ readMatter: async () => ({ reading: readMatterReply({ about: NONSENSE, matter }), usage }), ...over }).ai;
  const said = (events: Awaited<ReturnType<typeof ask>>) => events.filter((e) => e.data.notice).map((e) => [e.data.notice, e.data.message]);
  const down = async () => {
    throw new Error("down");
  };
  const byDesign = Object.keys(MATTERS).filter((name) => MATTERS[name]!.onlyList);

  it("happens to no matter on the list, and two of them never search beyond it", () => {
    for (const [name, { verses }] of Object.entries(MATTERS)) expect(verses.length, name).toBeGreaterThan(0);
    expect(byDesign.sort()).toEqual(["addiction", "others_anger"]);
  });

  it.each(byDesign.flatMap((matter) => LANGS.map((lang) => [matter, lang] as const)))("looks no further when the book here lacks the listed verses, and says nothing of it: %s, %s", async (matter, lang) => {
    const events = await ask(NONSENSE, lang, withMatter(matter));
    expect(events.some((e) => e.event === "guidance")).toBe(true);
    expect(events.some((e) => e.event === "citations")).toBe(false);
    expect(said(events)).toEqual([]);
  });

  it.each(LANGS)("still says so when it looked and found none: %s", async (lang) => {
    const events = await ask(NONSENSE, lang, withMatter("other", { embed: down }));
    expect(events.some((e) => e.event === "citations")).toBe(false);
    expect(said(events)).toContainEqual(["no_verse", NOTICES.no_verse.words[lang]]);
  });

  it("is not left blank when the AI cannot write: then only that is said", async () => {
    const events = await ask(NONSENSE, "hinglish", withMatter("addiction", { generateGuidance: down }));
    expect(said(events)).toEqual([["not_written", NOTICES.not_written.words.hinglish]]);
  });
});
