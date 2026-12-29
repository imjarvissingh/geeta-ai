// Corrections to the text taken from Wikisource (SRC-15). Only plain typing mistakes belong here: the wrong form is not a
// word, or a verse number was left in the English. Wording that differs between editions stays as printed and is listed in
// docs/SANSKRIT_CHECK.md, with the sources each correction was checked against.
import type { ParsedPdVerse } from "./fetch-public-domain.js";

/** Chapter and verse as printed by Besant, so chapter 13 has 35 verses: 13.33 here is 13.32 on the cards. */
export const SANSKRIT_CORRECTIONS: readonly [ref: string, wrong: string, right: string][] = [
  ["2.3", "त्यक्त्वोत्तिष्ट", "त्यक्त्वोत्तिष्ठ"],
  ["2.6", "जिजीविषाम: तेऽवस्थिताः", "जिजीविषामस्तेऽवस्थिताः"],
  ["2.41", "व्ययसायात्मिका", "व्यवसायात्मिका"],
  ["2.64", "वियुक्तैस्तुं", "वियुक्तैस्तु"],
  ["4.6", "स्वामधिष्टाय", "स्वामधिष्ठाय"],
  ["6.24", "सङ्कल्पप्रभावान्", "सङ्कल्पप्रभवान्"],
  ["11.23", "लोका प्रव्यथितास्", "लोकाः प्रव्यथितास्"],
  ["12.18", "मानपमानयोः", "मानापमानयोः"],
  ["13.33", "तथाऽऽमा", "तथाऽऽत्मा"],
  ["15.8", "गृहित्वैतानि", "गृहीत्वैतानि"],
  ["16.9", "एतव दृष्टिमवष्टभ्य", "एतां दृष्टिमवष्टभ्य"],
  ["18.51", "नियस्य", "नियम्य"],
  ["18.73", "स्मूतिर्लब्धा", "स्मृतिर्लब्धा"],
];

/** A verse number, or half of one, left at the end of the English. */
export const LEFTOVER_NUMBER = /\s*\(?\d+\)?[\s\u200b]*$/u;

/** Returns corrected copies. Stops if the source no longer holds a mistake listed above, so a changed source is noticed. */
export function correctVerses(verses: ParsedPdVerse[]): ParsedPdVerse[] {
  const wanted = new Map(SANSKRIT_CORRECTIONS.map(([ref, wrong, right]) => [ref, { wrong, right }]));
  const out = verses.map((v) => {
    const ref = `${v.chapter}.${v.verseNo}`;
    const english = v.english.replace(LEFTOVER_NUMBER, "");
    const fix = wanted.get(ref);
    if (!fix) return { ...v, english };
    if (v.sanskrit.split(fix.wrong).length !== 2) throw new Error(`Verse ${ref}: expected "${fix.wrong}" once`);
    wanted.delete(ref);
    return { ...v, english, sanskrit: v.sanskrit.replace(fix.wrong, fix.right) };
  });
  if (wanted.size > 0) throw new Error(`Verses missing: ${[...wanted.keys()].join(", ")}`);
  return out;
}
