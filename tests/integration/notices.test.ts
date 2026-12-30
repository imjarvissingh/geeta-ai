// What the server says beside an answer comes in the language of the answer (UXR-07).
import { describe, expect, it } from "vitest";
import type { LangCode } from "../../src/shared/types.js";
import { routeRequest } from "../../src/worker/router.js";
import { makeApp, ORIGIN, readEvents } from "../support/app.js";

async function ask(message: string, lang: LangCode) {
  const { deps } = await makeApp();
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
