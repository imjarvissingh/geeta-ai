import { afterEach, describe, expect, it, vi } from "vitest";
import { openPage, settle } from "../support/page.js";

afterEach(() => vi.unstubAllGlobals());

const verse = {
  verse_id: "V-2.47", chapter: 2, verse_no: 47, ref: "2.47",
  translations: [{ id: "t", lang: "en", text: "Example.", author: "Example" }],
  commentaries: [],
};

const meanings = {
  review_status: "pending", unmatched: [], withheld: [], licence: "L", licence_url: "u", attribution: "readgita.com",
  meanings: [{ verse_id: "V-2.47", source_ref: "2.47", text: "अर्थ।" }],
};

/** Today's verse for a Hindi reader, on a phone with these voices. */
async function listen(voices: { lang: string; localService: boolean }[]) {
  const spoken: unknown[] = [];
  const page = await openPage(
    async (url) => Response.json(url.includes("hindi-meanings") ? meanings : { primary: verse }),
    { saved: { geeta_ai_reading_v1: '{"lang":"hi"}' } }
  );
  Object.assign((globalThis as unknown as { window: object }).window, {
    speechSynthesis: { getVoices: () => voices, cancel: () => {}, speak: (u: unknown) => spoken.push(u) },
  });
  vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(readonly text: string) {} });
  await page.go("today");
  await settle();
  const button = page.$("today-verse").all("button").find((b) => b.className.includes("listen"))!;
  button.fire("click");
  button.fire("click");
  return { page, button, spoken };
}

describe("Listening in Hindi", () => {
  it("says once why nothing is read on a phone with no Hindi voice of its own", async () => {
    // A voice that needs the network is not used, so it does not count.
    const { page, button, spoken } = await listen([{ lang: "en-IN", localService: true }, { lang: "hi-IN", localService: false }]);
    expect(button.hidden).toBe(false);
    expect(page.$("today-verse").textContent.match(/हिंदी आवाज़ नहीं है/g)).toHaveLength(1);
    expect(spoken).toHaveLength(0);
  });

  it("adds no note on a phone that has one", async () => {
    const { page, spoken } = await listen([{ lang: "hi-IN", localService: true }, { lang: "en-IN", localService: true }]);
    expect(page.$("today-verse").textContent).not.toContain("हिंदी आवाज़ नहीं है");
    expect(spoken.length).toBeGreaterThan(0);
  });
});
