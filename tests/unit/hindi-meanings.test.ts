import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { hindiMeaningFor, readsHindi, type HindiMeaningsFile } from "../../src/shared/hindi-meanings.js";
import type { VerseBundle } from "../../src/shared/types.js";

const data = (name: string) => JSON.parse(readFileSync(resolve(process.cwd(), "web/public/data", name), "utf8"));
const file = data("hindi-meanings.json") as HindiMeaningsFile;
const corpus = data("chapters.json") as { corpus_version: string; verses: VerseBundle[] };

describe("Hindi meanings file (SRC-16)", () => {
  it("accounts for every verse in the app exactly once: shown, withheld or unmatched", () => {
    expect(file.corpus_version).toBe(corpus.corpus_version);
    const listed = [...file.meanings, ...file.withheld, ...file.unmatched].map((m) => m.verse_id).sort();
    expect(listed).toEqual(corpus.verses.map((v) => v.verse_id).sort());
    expect(file.unmatched.map((u) => u.verse_id)).toEqual(["BG-13-01"]);
  });

  it("pairs each verse with the same verse of the source set, chapter 13 included", () => {
    const refs = new Map(corpus.verses.map((v) => [v.verse_id, v]));
    const paired = [...file.meanings, ...file.withheld];
    for (const m of paired) {
      const verse = refs.get(m.verse_id)!;
      expect(verse.scheme, m.verse_id).toBe("ch13-34");
      expect(m.source_ref, m.verse_id).toBe(verse.ref);
    }
    expect(new Set(paired.map((m) => m.source_ref)).size).toBe(700);
  });

  it("names the right speaker wherever the Hindi opens with one", () => {
    const names: Record<string, string> = {
      "श्रीभगवान": "Krishna",
      "अर्जुन": "Arjuna",
      "संजय": "Sanjaya",
      "धृतराष्ट्र": "Dhritarashtra",
    };
    const speaker = new Map(corpus.verses.map((v) => [v.verse_id, v.speaker]));
    let opened = 0;
    for (const m of file.meanings) {
      const said = m.text.match(/^(\S+) ने (?:कहा|पूछा):/u);
      if (!said) continue;
      opened++;
      expect(speaker.get(m.verse_id), m.verse_id).toBe(names[said[1]!]!);
    }
    expect(opened).toBeGreaterThan(50);
  });

  it("holds clean Devanagari text", () => {
    for (const m of file.meanings) {
      expect(m.text, m.verse_id).toBe(m.text.normalize("NFC").trim());
      expect(m.text, m.verse_id).toMatch(/^[\u0900-\u097F\s.,;:!?"'()-]{40,}$/u);
    }
  });
});

describe("What a Hindi reader sees", () => {
  it("gives the meaning, says whose it is, and links the credit and licence", () => {
    const view = hindiMeaningFor(file, "BG-13-02")!;
    expect(view.text).toContain("क्षेत्रज्ञ");
    expect(view.notes.join(" ")).toContain("एनी बेसेंट का अनुवाद नहीं");
    expect(view.credit).toEqual({
      attribution: "Bhagavad Gita verse data from readgita.com",
      verseUrl: "https://readgita.com/hi/chapter-13/verse-1",
      licence: "CC BY 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    });
  });

  it("says no scholar has checked it, until one has", () => {
    const unchecked = "अभी किसी विद्वान ने नहीं की";
    expect(file.review_status).toBe("pending");
    expect(hindiMeaningFor(file, "BG-02-47")!.notes.join(" ")).toContain(unchecked);
    expect(hindiMeaningFor({ ...file, review_status: "reviewed" }, "BG-02-47")!.notes.join(" ")).not.toContain(unchecked);
  });

  it("offers a way to report a mistake that already names the verse", () => {
    const url = new URL(hindiMeaningFor(file, "BG-13-02")!.reportUrl!);
    expect(url.searchParams.get("title")).toMatch(/श्लोक 13\.1$/);
    expect(url.searchParams.get("body")).toContain("निजी जानकारी न लिखें");
  });

  it("does not ship or show the Hindi of any verse in parts 1 to 4 of the review list", () => {
    const list = readFileSync(resolve(process.cwd(), "docs/HINDI_REVIEW.md"), "utf8");
    const doubted = new Set<string>();
    for (const row of list.slice(list.indexOf("## 1."), list.indexOf("## 5.")).matchAll(/^\| ([\d., to]+) \|/gm)) {
      for (const range of row[1]!.split(", ")) {
        const [first, last = first] = range.split(" to ") as [string, string?];
        const [chapter, from] = first.split(".");
        for (let v = Number(from); v <= Number(last.split(".")[1]); v++) doubted.add(`${chapter}.${v}`);
      }
    }
    expect(doubted.size).toBe(93);
    expect(file.withheld.map((w) => w.source_ref).sort()).toEqual([...doubted].sort());
    for (const w of file.withheld) {
      expect(file.meanings.some((m) => m.verse_id === w.verse_id)).toBe(false);
      const view = hindiMeaningFor(file, w.verse_id)!;
      expect(view.text).toContain("पूरा भरोसा नहीं");
      expect(view.credit ?? view.reportUrl).toBeUndefined();
    }
  });

  it("says so when a verse has no Hindi meaning, and stays silent for verses of another corpus", () => {
    expect(hindiMeaningFor(file, "BG-13-01")).toEqual({ text: "इस श्लोक का हिन्दी अर्थ अभी उपलब्ध नहीं है।", notes: [] });
    expect(hindiMeaningFor(file, "V0094")).toBeNull();
  });

  it("goes by the visitor's own choice, then their question, then their browser", () => {
    expect(readsHindi("hi", "en-IN")).toBe(true);
    expect(readsHindi("en", "hi-IN", "मुझे बहुत गुस्सा आता है")).toBe(false);
    expect(readsHindi("hinglish", "en-IN")).toBe(false);
    expect(readsHindi("auto", "en-IN", "मुझे बहुत गुस्सा आता है")).toBe(true);
    expect(readsHindi("auto", "hi-IN")).toBe(true);
    expect(readsHindi("auto", "en-IN", "Show me 2.47")).toBe(false);
  });
});
