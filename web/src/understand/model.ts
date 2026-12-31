import { quoteNoteFor } from "../../../src/shared/quoted-speech.js";
import type { LangCode, VerseBundle } from "../../../src/shared/types.js";
import { CHAPTERS, say } from "../copy.js";
import { placeNo, sanskritLines, speakerLine, tidy } from "../verse.js";

export interface WordToken {
  word: string;
  lineIndex: number;
  lineText: string;
}

export interface AdjacentVerse {
  ref: string;
  /** Where it opens, as "chapter-number". */
  place: string;
  preview: string;
  previewLang: "en" | "sa";
}

export interface UnderstandModel {
  bundle: VerseBundle;
  chapterName: string;
  chapterAbout: string;
  speaker: string | null;
  quoteNote: string | null;
  lines: { text: string; speaker: boolean }[];
  words: WordToken[];
  transliteration: string | null;
  numberNote: string | null;
  prev: AdjacentVerse | null;
  next: AdjacentVerse | null;
}

/** Extracts stored Sanskrit words from non-speaker verse lines without inventing or altering any spelling. */
export function tokenizeSanskritWords(lines: { text: string; speaker: boolean }[]): WordToken[] {
  const tokens: WordToken[] = [];
  lines.forEach((line, lineIndex) => {
    if (line.speaker) return;
    const cleaned = line.text.replace(/[।॥०-९\d]+/g, " ").trim();
    for (const part of cleaned.split(/[\s\u00a0]+/)) {
      const word = part.replace(/^[,;:.!?—–-]+|[,;:.!?—–-]+$/g, "");
      if (word.length > 0) tokens.push({ word, lineIndex, lineText: line.text });
    }
  });
  return tokens;
}

function chapterNumberNote(bundle: VerseBundle, lang: LangCode): string | null {
  if (!bundle.variant_note || bundle.chapter !== 13) return null;
  if (bundle.scheme === "ch13-34") return say("numberAlso", lang).replace("{ref}", `13.${bundle.verse_no + 1}`);
  return bundle.verse_no === 1 ? say("numberLeftOut", lang) : say("numberAlso", lang).replace("{ref}", `13.${bundle.verse_no - 1}`);
}

/** English readers get the English line. Others get the Sanskrit, because Hindi is shown only with its credit and warning. */
function adjacentPreview(bundle: VerseBundle | null, lang: LangCode): AdjacentVerse | null {
  if (!bundle) return null;
  const english = bundle.translations[0]?.text;
  const sanskrit = bundle.sanskrit ? sanskritLines(bundle.sanskrit.text).filter((l) => !l.speaker).map((l) => l.text).join(" ") : "";
  const inSanskrit = !!sanskrit && (lang !== "en" || !english);
  const clean = tidy(inSanskrit ? sanskrit : english ?? "");
  const preview = clean.length > 140 ? `${clean.slice(0, 137).trimEnd()}…` : clean;
  return { ref: bundle.ref, place: `${bundle.chapter}-${placeNo(bundle)}`, preview, previewLang: inSanskrit ? "sa" : "en" };
}

export function buildUnderstandModel(
  bundle: VerseBundle,
  lang: LangCode,
  prev: VerseBundle | null = null,
  next: VerseBundle | null = null
): UnderstandModel {
  const ch = CHAPTERS[bundle.chapter - 1];
  const lines = bundle.sanskrit ? sanskritLines(bundle.sanskrit.text) : [];
  const quote = quoteNoteFor(bundle.verse_id);
  return {
    bundle,
    chapterName: ch?.name ?? `${say("chapter", lang)} ${bundle.chapter}`,
    chapterAbout: ch?.about[lang] ?? "",
    speaker: speakerLine(bundle.verse_id, bundle.speaker),
    quoteNote: quote ? quote[lang] : null,
    lines,
    words: tokenizeSanskritWords(lines),
    transliteration: bundle.transliteration ? tidy(bundle.transliteration.text) : null,
    numberNote: chapterNumberNote(bundle, lang),
    prev: adjacentPreview(prev, lang),
    next: adjacentPreview(next, lang),
  };
}
