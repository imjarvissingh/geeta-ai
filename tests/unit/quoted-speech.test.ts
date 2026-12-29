import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { quoteNoteFor } from "../../src/shared/quoted-speech.js";
import type { VerseBundle } from "../../src/shared/types.js";

const corpus = JSON.parse(readFileSync(resolve(process.cwd(), "web/public/data/chapters.json"), "utf8")) as {
  verses: VerseBundle[];
};
const verse = (id: string) => corpus.verses.find((v) => v.verse_id === id)!;

describe("Verses that quote someone else", () => {
  it("says the boast in 16.13 to 16.15 is not Krishna speaking about himself", () => {
    expect(verse("BG-16-14").translations[0]!.text).toContain("I am the Lord");
    for (const id of ["BG-16-13", "BG-16-14", "BG-16-15"]) {
      expect(verse(id).speaker).toBe("Krishna");
      expect(quoteNoteFor(id)!.en).toContain("not speaking about himself");
      expect(quoteNoteFor(id)!.hi).toContain("अपने बारे में नहीं");
    }
  });

  it("marks the other places where Krishna repeats someone else's words", () => {
    for (const id of ["BG-02-42", "BG-03-10", "BG-16-08", "BG-18-03"]) {
      expect(verse(id).speaker).toBe("Krishna");
      expect(verse(id).translations[0]!.text).toMatch(/["“]/);
      expect(quoteNoteFor(id)).not.toBeNull();
    }
  });

  it("names Duryodhana in 1.3 to 1.11, where the speaker shown is Sanjaya", () => {
    const noted = corpus.verses.filter((v) => v.chapter === 1 && quoteNoteFor(v.verse_id));
    expect(noted.map((v) => v.ref)).toEqual(["1.3", "1.4", "1.5", "1.6", "1.7", "1.8", "1.9", "1.10", "1.11"]);
    expect(noted.every((v) => v.speaker === "Sanjaya")).toBe(true);
  });

  it("needs no note where the speaker shown is right, as in Arjuna's 1.41 to 1.43", () => {
    for (const id of ["BG-01-41", "BG-01-42", "BG-01-43"]) {
      expect(verse(id).speaker).toBe("Arjuna");
      expect(quoteNoteFor(id)).toBeNull();
    }
    expect(quoteNoteFor("BG-02-47")).toBeNull();
  });
});
