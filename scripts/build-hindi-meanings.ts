// Geeta AI — builds web/public/data/hindi-meanings.json from SRC-16 (Hindi meanings, CC BY 4.0).
// Usage: tsx scripts/build-hindi-meanings.ts <path to data/verses.json of github.com/anki38/gita-verses-dataset>
// Verses are matched by their Sanskrit text, then confirmed by Besant's English. The verse number is never trusted,
// because chapter 13 is numbered two ways.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { HindiMeaningEntry, HindiMeaningsFile } from "../src/shared/hindi-meanings.js";
import type { VerseBundle } from "../src/shared/types.js";

const SOURCE_COMMIT = "234a20162a7ec8f723f9a417a87e589153172a97";
const SOURCE_SHA256 = "ef691fb3eaa4af76c3a28204110328e9b09d6e025c097a957c9fcaa3e52d8cba";
const MIN_LIKENESS = 0.75;

/**
 * Source verses whose Hindi is held back, because no scholar has checked it and at least one of two AI readings doubted it.
 * They are parts 1 to 5 of docs/HINDI_REVIEW.md, and a test keeps the two the same. Take a verse out of both only when a
 * reader's answer is recorded there.
 */
const WITHHELD: [refs: string, reason: string][] = [
  ["2.5 2.16 4.32 6.10 7.24 9.32 10.7 11.32 11.37 12.16 14.25", "The Hindi looks wrong, drops a word or adds one."],
  ["1.41-1.43 2.31-2.37 3.24 3.35 4.13 5.18 8.5-8.8 8.10-8.13 11.18 11.33 11.34 14.27", "The wording can hurt or be misread."],
  ["16.13-16.15 16.19 16.20 17.10 17.14 18.17 18.41-18.48 18.66", "The wording can hurt or be misread."],
  ["1.10 2.59 3.15 3.19 5.14-5.17 5.24 6.7 6.27 8.9 10.6", "Schools read the Sanskrit differently, and the Hindi picks one."],
  ["13.2 13.12 13.30 14.2 14.26 15.7 15.16-15.18 17.27 18.53 18.54", "Schools read the Sanskrit differently, and the Hindi picks one."],
  ["1.23 2.9 2.53 2.64 2.65 3.9 3.37 4.18 9.21 12.15 17.8 18.14 18.24 18.73", "A word in the Hindi may miss the sense."],
  ["1.36 3.28 5.9 8.15 10.34 11.25 11.31 11.44 11.45 14.23 17.24 18.16 18.55", "Stiff Hindi, meaning right."],
];

const withheldReasons = new Map<string, string>();
for (const [refs, reason] of WITHHELD) {
  for (const range of refs.split(" ")) {
    const [first, last = first] = range.split("-") as [string, string?];
    const chapter = first.split(".")[0];
    for (let verse = Number(first.split(".")[1]); verse <= Number(last.split(".")[1]); verse++) {
      withheldReasons.set(`${chapter}.${verse}`, reason);
    }
  }
}

interface SourceVerse {
  id: string;
  sanskrit: string[];
  translation_besant_1922: string;
  meaning_hindi: string;
}

/** Letters only, without the speaker line, verse number or avagraha, and with nasals written one way. */
function sanskritLetters(text: string): string {
  return text
    .normalize("NFC")
    .replace(/^\s*(श्री\s*भगवानुवाच|\S+\s+उवाच)\s*।?/u, "")
    .replace(/[^\u0900-\u0963]/gu, "")
    .replace(/ऽ/gu, "")
    .replace(/[ङञणनम]\u094D(?=[क-म])/gu, "\u0902");
}

function englishLetters(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/^\W*(the blessed lord|arjuna|sanjaya|dhritarashtra) said\W*/u, "")
    .replace(/[^a-z]/g, "");
}

function threes(text: string): Set<string> {
  const out = new Set<string>();
  for (let i = 0; i + 3 <= text.length; i++) out.add(text.slice(i, i + 3));
  return out;
}

/** 1 for the same text, 0 for nothing in common. */
function likeness(a: Set<string>, b: Set<string>): number {
  let shared = 0;
  for (const t of a) if (b.has(t)) shared++;
  return (2 * shared) / Math.max(1, a.size + b.size);
}

const sourcePath = process.argv[2];
if (!sourcePath) throw new Error("Give the path to the source set's data/verses.json");
const raw = readFileSync(sourcePath);
const sha = createHash("sha256").update(raw).digest("hex");
if (sha !== SOURCE_SHA256) {
  throw new Error(`Source file is not the one that was checked (${sha}). Review the new text, then update SOURCE_*.`);
}

const source = (JSON.parse(raw.toString("utf8")) as SourceVerse[]).map((v) => ({
  v,
  sa: threes(sanskritLetters(v.sanskrit.join(""))),
  en: threes(englishLetters(v.translation_besant_1922)),
}));
const dataDir = resolve(process.cwd(), "web/public/data");
const corpus = JSON.parse(readFileSync(resolve(dataDir, "chapters.json"), "utf8")) as {
  corpus_version: string;
  verses: VerseBundle[];
};

const meanings: HindiMeaningEntry[] = [];
const unmatched: HindiMeaningsFile["unmatched"] = [];
const withheld: HindiMeaningsFile["withheld"] = [];
const used = new Set<string>();
let weakest = 1;
let closestWrong = 0;
for (const verse of corpus.verses) {
  const sa = threes(sanskritLetters(verse.sanskrit?.text ?? ""));
  const en = threes(englishLetters(verse.translations[0]?.text ?? ""));
  const ranked = source.map((s) => ({ s, score: likeness(sa, s.sa) })).sort((a, b) => b.score - a.score);
  const best = ranked[0]!;
  const english = likeness(en, best.s.en);
  if (best.score < MIN_LIKENESS || english < MIN_LIKENESS) {
    unmatched.push({ verse_id: verse.verse_id, reason: "No verse in the source set has this Sanskrit." });
    closestWrong = Math.max(closestWrong, best.score);
    continue;
  }
  if (used.has(best.s.v.id)) throw new Error(`${best.s.v.id} matches two verses`);
  used.add(best.s.v.id);
  weakest = Math.min(weakest, best.score, english);
  closestWrong = Math.max(closestWrong, ranked[1]!.score);
  const doubt = withheldReasons.get(best.s.v.id);
  if (doubt) {
    withheld.push({ verse_id: verse.verse_id, source_ref: best.s.v.id, reason: doubt });
    continue;
  }
  meanings.push({ verse_id: verse.verse_id, source_ref: best.s.v.id, text: best.s.v.meaning_hindi.normalize("NFC") });
}
const unknown = [...withheldReasons.keys()].filter((ref) => !withheld.some((w) => w.source_ref === ref));
if (unknown.length > 0) throw new Error(`Held-back verses that are not in the source: ${unknown.join(", ")}`);
const unused = source.filter((s) => !used.has(s.v.id)).map((s) => s.v.id);
if (unused.length > 0) throw new Error(`Source verses left over: ${unused.join(", ")}`);

const file: HindiMeaningsFile = {
  source_id: "SRC-16",
  corpus_version: corpus.corpus_version,
  attribution: "Bhagavad Gita verse data from readgita.com",
  author: "Ankita Sharma",
  licence: "CC BY 4.0",
  licence_url: "https://creativecommons.org/licenses/by/4.0/",
  source_url: "https://github.com/anki38/gita-verses-dataset",
  source_commit: SOURCE_COMMIT,
  source_sha256: SOURCE_SHA256,
  review_status: "pending",
  unmatched,
  withheld,
  meanings,
};
writeFileSync(resolve(dataDir, "hindi-meanings.json"), JSON.stringify(file, null, 1) + "\n", "utf8");
console.log(JSON.stringify({ shown: meanings.length, withheld: withheld.length, unmatched, weakest, closestWrong }, null, 2));
