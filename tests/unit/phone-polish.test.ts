import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COPY, TOPICS } from "../../web/src/copy.js";

describe("Phone polish and natural Hinglish/Hindi copy", () => {
  const css = readFileSync("web/src/styles.css", "utf8");
  const book = readFileSync("web/src/book.ts", "utf8");

  it("gives the question box enough room before wrapping on phones and clears the bottom tab bar", () => {
    expect(css).toMatch(/\.write textarea \{[^}]*flex:\s*999 1 11em/);
    expect(css).toMatch(/html \{[^}]*scroll-padding-bottom:\s*6rem/);
    expect(css).toMatch(/\.where select \{[^}]*color:\s*var\(--tap\)/);
  });

  it("offers Ask about this verse on search results and topic verses too", () => {
    expect(book).toContain("for (const b of found) results.appendChild(renderVerse(b, { ask: () => act.ask(b.ref), card: () => act.card(b.ref) }));");
    expect(book).toContain("for (const b of verses) home.appendChild(renderVerse(b, { ask: () => act.ask(b.ref), card: () => act.card(b.ref) }));");
  });

  it("keeps Hinglish and Hindi wording consistent and natural", () => {
    expect(COPY.refreshed.hinglish).toContain("sawal");
    expect(COPY.refreshed.hinglish).toContain("Madad");
    expect(COPY.voiceUnchecked.hinglish).toContain("scholar");
    expect(COPY.reported.hinglish).toContain("Thanks.");
    expect(COPY.privacyPage.hi).toContain("प्राइवेसी");
    expect(TOPICS["concept:self_upliftment"]!.hinglish).toBe("Mann ko shaant rakhna");
  });
});
