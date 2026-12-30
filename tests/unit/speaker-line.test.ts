import { describe, expect, it } from "vitest";
import { sanskritLines } from "../../web/src/verse.js";

// "श्रीभगवान् उवाच" is written as one word, श्रीभगवानुवाच. That line only says who speaks, so it is never taken for the verse.
describe("The line that names the speaker", () => {
  it.each(["श्रीभगवानुवाच ।", "अर्जुन उवाच ।", "सञ्जय उवाच ।", "धृतराष्ट्र उवाच ।"])("%s stands apart", (line) => {
    const lines = sanskritLines(`${line}\nअनाश्रितः कर्मफलं कार्यं कर्म करोति यः ।`);
    expect(lines.map((l) => l.speaker)).toEqual([true, false]);
  });
  it("does not take a verse that has such a word in it for a speaker", () => {
    expect(sanskritLines("तमुवाच हृषीकेशः प्रहसन्निव भारत ।")[0]!.speaker).toBe(false);
  });
});
