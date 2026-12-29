// Corrected typing mistakes in the verses (docs/SANSKRIT_CHECK.md).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { correctVerses, LEFTOVER_NUMBER, SANSKRIT_CORRECTIONS } from "../../scripts/corpus-corrections.js";
import type { VerseBundle } from "../../src/shared/types.js";

const { verses } = JSON.parse(readFileSync(resolve(process.cwd(), "web/public/data/chapters.json"), "utf8")) as { verses: VerseBundle[] };
const raw = SANSKRIT_CORRECTIONS.map(([ref, wrong]) => {
  const [chapter, verseNo] = ref.split(".").map(Number) as [number, number];
  return { chapter, verseNo, speaker: null, sanskrit: wrong, english: "It is the fifth. (15)\u200b" };
});

describe("Corrections to the Wikisource text", () => {
  it.each(SANSKRIT_CORRECTIONS)("the app has the corrected %s", (ref, wrong, right) => {
    const [chapter, no] = ref.split(".").map((n) => n.padStart(2, "0"));
    const text = verses.find((v) => v.verse_id === `BG-${chapter}-${no}`)!.sanskrit!.text;
    expect(text).toContain(right);
    expect(text).not.toContain(wrong);
  });

  it("no English verse ends in a leftover verse number", () => {
    expect(verses.filter((v) => LEFTOVER_NUMBER.test(v.translations[0]!.text)).map((v) => v.ref)).toEqual([]);
  });

  it("corrects a fresh copy, and stops when the source has changed", () => {
    const fixed = correctVerses(raw);
    expect(fixed.map((v) => v.sanskrit)).toEqual(SANSKRIT_CORRECTIONS.map(([, , right]) => right));
    expect(fixed[0]!.english).toBe("It is the fifth.");
    expect(() => correctVerses(fixed)).toThrow("Verse 2.3");
    expect(() => correctVerses(raw.slice(1))).toThrow("Verses missing: 2.3");
  });
});
