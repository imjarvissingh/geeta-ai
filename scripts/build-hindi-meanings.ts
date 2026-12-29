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
 * Source verses whose Hindi is held back: it gets the sense wrong, drops a word that carries meaning, or adds one, outside
 * brackets, that the Sanskrit does not have. Take one out only when docs/HINDI_REVIEW.md records a reader's answer.
 */
const WITHHELD: Record<string, string> = {
  "2.5": "Drops \"arthakaman\", which says something about the teachers.",
  "2.16": "Reads \"antah\" as the end of both; here it is the settled truth about both.",
  "4.32": "The Hindi for \"brahmano mukhe\" is unclear and may not be the sense.",
  "6.10": "Adds \"in the Supreme Self\"; the Sanskrit only says the yogi should steady the self.",
  "7.24": "Adds \"ordinary\" and \"embodied\"; the Sanskrit only says come into manifestation.",
  "9.32": "Adds \"considered\" to \"of sinful birth\", which the Sanskrit does not say.",
  "10.7": "Adds \"bhakti\" to \"unfaltering yoga\".",
  "11.32": "The Hindi says only Arjuna will survive; the Sanskrit is widely read as \"even without you\".",
  "11.37": "The Hindi calls Brahma the first creator; the Sanskrit says it of Krishna.",
  "12.16": "Narrows \"giving up all undertakings\" to selfish ones.",
  "14.25": "Narrows \"giving up all undertakings\" to ones begun for oneself.",
};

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
  const doubt = WITHHELD[best.s.v.id];
  if (doubt) {
    withheld.push({ verse_id: verse.verse_id, source_ref: best.s.v.id, reason: doubt });
    continue;
  }
  meanings.push({ verse_id: verse.verse_id, source_ref: best.s.v.id, text: best.s.v.meaning_hindi.normalize("NFC") });
}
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
console.log(JSON.stringify({ shown: meanings.length, withheld, unmatched, weakest, closestWrong }, null, 2));
