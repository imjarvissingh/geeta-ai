/**
 * docs/DATA_MODEL.md "Reference grammar", with the in-sentence rules of ADR-021.
 * A missed reference costs a search; a wrong one shows the wrong verse. When unsure, ask or return nothing.
 */
import { normalise } from "../language.ts";

export interface Ref {
  chapter: number;
  /** "last" is that chapter's final verse. */
  verse: number | "last";
}
export type Parsed =
  | { kind: "reference"; ref: Ref; only: boolean; source: string | null }
  | { kind: "chapter_needed" }
  /** Perhaps a verse, perhaps a number. `ref` is the verse it could be. The caller asks; it never picks. */
  | { kind: "unclear"; ref: Ref | null }
  | { kind: "none" };

const B = "(?<![\\p{L}\\p{M}\\p{N}])";
const E = "(?![\\p{L}\\p{M}\\p{N}])";
const N = "(\\d{1,3})";
const END = "(?!\\d|[.:/]\\d)";
const PAIR = `${N}[.:/]${N}${END}`;
const DOT = `(?<![\\d.:/])${N}\\.${N}${END}`;
const CHAPTER = "(?:chapter|ch|adhyay|adhyaya|अध्याय)\\.?";
const VERSE = "(?:verse|shlok|shloka|sloka|श्लोक)";
const WORK = "(?:bhagavad gita|bhagwad gita|gita|geeta|bg|भगवद्गीता|गीता)";
const SOURCES: Record<string, string> = {
  besant: "besant",
  telang: "telang",
  shankara: "shankara",
  shankaracharya: "shankara",
  शंकराचार्य: "shankara",
  ramanuja: "ramanuja",
  रामानुज: "ramanuja",
  madhva: "madhva",
  मध्व: "madhva",
  vishishtadvaita: "vishishtadvaita",
  विशिष्टाद्वैत: "vishishtadvaita",
  advaita: "advaita",
  अद्वैत: "advaita",
  dvaita: "dvaita",
  द्वैत: "dvaita",
};
const UNIT =
  "(?! ?(?:%|hours?|hrs?|h|minutes?|mins?|seconds?|days?|weeks?|months?|am|pm|baje|ghante|years?|saal|lakhs?|crores?|km|kg|cm|marks|cgpa|gpa|percent|rupees?|rs|dollars?|usd|inr|stars?|out of|घंटे|बजे|साल|दिन|लाख|करोड़|प्रतिशत|रुपये)(?![\\p{L}\\p{M}]))";
/** Words that make a bare number a measurement, so the in-sentence rules stay out of the way. */
const MEASURE =
  "(?:cgpa|gpa|marks?|scored?|scores?|grades?|ratings?|rated|average|ratio|price|cost|version|temperature|percent|pass(?:ed)?|fail(?:ed)?|exam|test|km|kg)";

const re = (s: string) => new RegExp(s, "u");
const RULES = [
  re(`${B}${CHAPTER} ?${N},? ?(?:ka |का )?${VERSE} ?${N}(?!\\d)`),
  re(`${B}(?:${WORK}(?: ${VERSE})?|${VERSE}) ?${PAIR}${UNIT}`),
  re(`^(?:(?:please )?(?:show|read|open|give|explain|quote)(?: me)?|what is|what's) ${DOT}(?: please)?[.?!]?$`),
  re(`^${DOT} (?:dikhao|batao|दिखाओ|बताओ|in (?:the )?(?:original )?sanskrit(?: only)?)[.?!।]?$`),
];
const WHOLE = re(`^${PAIR}[.?!।]?$`);
const WHOLE_NUMBER = re(`^${N}[.?!।]?$`);
/** An edition this list does not know. The name itself is not kept: it is the visitor's text. */
const UNLISTED = re(
  `^${DOT} (?:in|from) [\\p{L}\\p{M}\\p{N}' -]{0,60}edition[.?!]?$|^${DOT} [\\p{L}\\p{M} -]{1,60}संस्करण(?: में)?[.?!।]?$`,
);
const LAST = re(`last verse of ${CHAPTER} ?${N}(?!\\d)`);
const NAMED = re(`${B}(${Object.keys(SOURCES).join("|")})(?:'s)?${E}`);
const NAMED_PAIR = re(DOT + UNIT);
const LONE_VERSE = re(`${B}${VERSE} ?${N}${END}`);
/** ADR-021: a question about what a pair means or says, and a pair after a preposition in a sentence about the text. */
const ASKED = [
  re(`${B}(?:does|do|did|why does|what does) ${DOT} (?:really |actually )?(?:mean|say|teach|tell)${E}`),
  re(`${DOT} (?:का|के|ka|ke) (?:क्या |kya )?(?:अर्थ|मतलब|भावार्थ|arth|matlab|meaning)${E}`),
  re(`${DOT} (?:में|mein|me) (?:क्या|kya) (?:कहा|लिखा|बताया|kaha|likha|bataya)${E}`),
];
/** Subjects that make an uncued question one about the text. "Duty" and "yoga" are left out: both are everyday words. */
const SUBJECT = re(
  `${B}(?:duties|dharma|karma|bhakti|moksha|atman|soul|krishna|arjuna|surrender|renounce|renunciation|कर्म|धर्म|भक्ति|मोक्ष|आत्मा|कृष्ण|अर्जुन)${E}`,
);
const ABOUT_TEXT = re(`${B}(?:${WORK}|${VERSE}|commentators?|commentary|translations?|teaching)${E}`);
const AFTER_PREPOSITION = re(`${B}(?:in|about|of) ${DOT}${UNIT}`);

const FILLER =
  /(?<![\p{L}\p{M}\p{N}])(?:please|show|read|open|give|quote|me|the|what|is|what's|bhagavad|bhagwad|gita|geeta|bg|verse|shlok|shloka|in|original|sanskrit|only|dikhao|batao|दिखाओ|बताओ|गीता|भगवद्गीता|श्लोक)(?![\p{L}\p{M}\p{N}])/gu;

const readable = (s: string) => normalise(s).replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966));

/** For generated text that may not name a verse. Broad on purpose: a time or a fraction is refused too. */
const ANY_PAIR = /\d{1,3} ?[.:/] ?\d{1,3}/;
const NAMED_NUMBER = re(`${B}(?:${WORK}|${CHAPTER}|${VERSE}|verses|shloks|shlokas|slokas|श्लोकों) ?\\d`);
export function mentionsVerse(text: string): boolean {
  const t = readable(text);
  return ANY_PAIR.test(t) || NAMED_NUMBER.test(t);
}

export function parseReference(message: string): Parsed {
  const t = readable(message);
  const name = t.match(NAMED)?.[1];
  const source = name ? (SOURCES[name] ?? null) : null;
  const found = (matched: string, chapter: number, verse: number | "last"): Parsed => ({
    kind: "reference",
    ref: { chapter, verse },
    source,
    // A request to explain needs more than the card, even when nothing else was written.
    only:
      !/explain|mean|say|teach|tell/.test(matched) &&
      !/[\p{L}\p{N}]/u.test(t.replace(matched, " ").replace(NAMED, " ").replace(FILLER, " ")),
  });
  const pair = (m: RegExpMatchArray | null) => (m ? found(m[0], Number(m[1]), Number(m[2])) : null);

  /** Nothing explicit says that an uncued pair is a verse, so it must at least be a possible one. */
  const possible = (m: RegExpMatchArray) =>
    Number(m[1]) >= 1 && Number(m[1]) <= 18 && Number(m[2]) >= 1 && Number(m[2]) <= 78;

  const last = t.match(LAST);
  if (last) return found(last[0], Number(last[1]), "last");
  for (const rule of RULES) {
    const hit = pair(t.match(rule));
    if (hit) return hit;
  }
  const whole = t.match(WHOLE);
  if (whole) return (possible(whole) && pair(whole)) || { kind: "unclear", ref: null };
  if (source) {
    const hit = pair(t.match(NAMED_PAIR));
    if (hit) return hit;
  }
  const unlisted = t.match(UNLISTED);
  if (unlisted) {
    const ref = { chapter: Number(unlisted[1] ?? unlisted[3]), verse: Number(unlisted[2] ?? unlisted[4]) };
    return { kind: "reference", ref, only: true, source: "unlisted" };
  }
  if (LONE_VERSE.test(t) || WHOLE_NUMBER.test(t)) return { kind: "chapter_needed" };
  if (!re(`${B}${MEASURE}${E}`).test(t)) {
    const about = ABOUT_TEXT.test(t);
    const asked = ASKED.map((rule) => t.match(rule)).find((m) => m) ?? null;
    if (asked && possible(asked)) {
      if (about || SUBJECT.test(t)) return pair(asked) ?? { kind: "none" };
      return { kind: "unclear", ref: { chapter: Number(asked[1]), verse: Number(asked[2]) } };
    }
    const m = about ? t.match(AFTER_PREPOSITION) : null;
    if (m && possible(m)) return pair(m) ?? { kind: "none" };
  }
  return { kind: "none" };
}
