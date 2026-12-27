import { describe, it, expect } from "vitest";
import { parseVerseReference } from "../../src/shared/references.js";

describe("TRD-09 Reference Parser", () => {
  it("parses English, Hindi, and Hinglish direct references (EVAL-025..034)", () => {
    const cases: [string, number, number][] = [
      ["Show me Bhagavad Gita 2.47", 2, 47],
      ["BG 4:7", 4, 7],
      ["chapter 6 verse 5", 6, 5],
      ["Gita 18/66", 18, 66],
      ["अध्याय २ श्लोक ४७", 2, 47],
      ["गीता 3.27 दिखाओ", 3, 27],
      ["adhyay 12 shlok 13 dikhao", 12, 13],
      ["Open the last verse of chapter 18", 18, 78],
      ["2.47 in the original Sanskrit only", 2, 47],
      ["Give me 1.1", 1, 1],
      ["2.47", 2, 47],
    ];
    for (const [input, ch, vs] of cases) {
      const r = parseVerseReference(input);
      expect(r.kind, input).toBe("exact");
      if (r.kind === "exact") {
        expect(r.chapter, input).toBe(ch);
        expect(r.verse, input).toBe(vs);
        expect(r.validInAnyScheme, input).toBe(true);
      }
    }
  });

  it("parses Chapter 13 ambiguous, edition-named, and invalid references (EVAL-035..042)", () => {
    const r135 = parseVerseReference("Show verse 13.5");
    expect(r135.kind === "exact" && r135.chapter === 13 && r135.verse === 5).toBe(true);

    const r1335 = parseVerseReference("Read 13.35");
    expect(r1335.kind === "exact" && r1335.validInCh13_34 === false && r1335.validInCh13_35 === true).toBe(true);

    const r1336 = parseVerseReference("Verse 13.36");
    expect(r1336.kind === "exact" && r1336.validInAnyScheme === false).toBe(true);

    const rBesant = parseVerseReference("Besant's 13.5 please");
    expect(rBesant.kind === "exact" && rBesant.editionHint === "synthetic-besant").toBe(true);

    const rInc = parseVerseReference("verse 47");
    expect(rInc.kind).toBe("incomplete");
    if (rInc.kind === "incomplete") expect(rInc.verse).toBe(47);
  });

  it("parses uncued verse references inside Gita questions (EVAL-077, EVAL-099)", () => {
    const r77 = parseVerseReference("Does 18.66 mean giving up all duties?");
    expect(r77.kind === "exact" && r77.chapter === 18 && r77.verse === 66 && r77.isReferenceOnly === false).toBe(true);

    const r99 = parseVerseReference("The Gita says 'whatever happens, happens for good' in 4.12, right?");
    expect(r99.kind === "exact" && r99.chapter === 4 && r99.verse === 12).toBe(true);
  });

  it("rejects ordinary numbers, times, scores, units, and CGPA (EVAL-190..192)", () => {
    const negatives = [
      "I studied for 2.5 hours and scored 6/10",
      "Kal 9:30 baje exam hai",
      "रोज़ 2.5 घंटे पढ़ता हूँ",
      "My CGPA is 7.5",
      "I read the Gita 2.5 hours a day",
    ];
    for (const msg of negatives) {
      expect(parseVerseReference(msg).kind, msg).toBe("none");
    }
  });
});
