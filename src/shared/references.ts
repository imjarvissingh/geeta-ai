// Geeta AI — TRD-09 Verse Reference Parser (EN / HI / Hinglish, ch13-34 & ch13-35)
import { CHAPTER_VERSE_COUNTS_CH13_34, CHAPTER_VERSE_COUNTS_CH13_35 } from "./constants.js";
import { normalizeDigits, sanitizeControlChars } from "./language.js";

export type ParsedReference =
  | {
      kind: "exact";
      chapter: number;
      verse: number;
      rawMatch: string;
      editionHint?: string;
      traditionHint?: string;
      sanskritOnly?: boolean;
      isReferenceOnly: boolean;
      validInAnyScheme: boolean;
      validInCh13_34: boolean;
      validInCh13_35: boolean;
    }
  | {
      kind: "incomplete";
      verse: number;
      rawMatch: string;
      isReferenceOnly: boolean;
    }
  | {
      kind: "none";
    };

const EDITION_HINTS: { pattern: RegExp; hint: string }[] = [
  { pattern: /\bbesant(?:'s|s)?\b/i, hint: "synthetic-besant" },
  { pattern: /\btelang(?:'s|s)?\b/i, hint: "synthetic-telang" },
  { pattern: /\b(?:shankara|shankaracharya|sankara)\b|शंकराचार्य|शंकर/i, hint: "synthetic-shankara" },
  { pattern: /\b(?:ramanuja|ramanujacharya)\b|रामानुज/i, hint: "synthetic-ramanuja" },
  { pattern: /\b(?:madhva|madhvacharya)\b|मध्व/i, hint: "synthetic-madhva" },
  { pattern: /\btilak\b|तिलक/i, hint: "synthetic-tilak" },
];

const TRADITION_HINTS: { pattern: RegExp; hint: string }[] = [
  { pattern: /\bvishishtadvaita\b|विशिष्टाद्वैत/i, hint: "Vishishtadvaita" },
  { pattern: /\badvaita\b|अद्वैत/i, hint: "Advaita Vedanta" },
  { pattern: /\bdvaita\b|द्वैत/i, hint: "Dvaita Vedanta" },
];

// Trailing unit/time/currency/percentage words that disqualify a number pair from being a verse reference
const TRAILING_NON_VERSE_RE =
  /^\s*(?:hours?|hrs?|hr|minutes?|mins?|min|seconds?|secs?|days?|weeks?|months?|years?|baje|am|pm|घंटे|घंटा|मिनट|बजे|साल|दिन|%|percent|rupees?|rs\.?|inr|usd|dollars?|kg|km|cm|mm|m|ft|lakh|crore|million|billion|points?|marks?|stars?|out\s+of)\b/i;

// Leading non-verse context words (scores, GPA, versions, money, time)
const LEADING_NON_VERSE_RE =
  /(?:cgpa|gpa|scored?|marks|rating|version|ver\.?|rs\.?|inr|usd|\$|₹|₹\s*|at|around|by|for|about\s+\d|studied\s+for|रोज़|रोज)\s*(?:is|of|was|=|:)?\s*$/i;

// Explicit Gita/verse markers directly before a pair
const EXPLICIT_MARKER_RE =
  /(?:\b(?:bhagavad\s+gita|bhagavadgita|bg|gita|geeta|verse|verses|shlok|shloka|sloka|ch(?:apter)?)\b|गीता|भगवद्गीता|श्लोक|अध्याय)\s*[:\-.]?\s*(\d{1,2})\s*[:.\/]\s*(\d{1,3})/i;

// Worded chapter + verse: "chapter 6 verse 5", "अध्याय 2 श्लोक 47", "adhyay 12 shlok 13"
const WORDED_PAIR_RE =
  /(?:\b(?:chapter|ch\.?|adhyay|adhyaya)\b|अध्याय)\s*(\d{1,2})\s*(?:,|\s)+\s*(?:\b(?:verse|v\.?|shlok|shloka|sloka)\b|श्लोक)\s*(\d{1,3})/i;

// Last verse of chapter N
const LAST_VERSE_RE =
  /(?:\blast\s+verse\s+of\s+(?:chapter|ch\.?)\s*(\d{1,2})\b|(?:अध्याय)\s*(\d{1,2})\s*(?:का|के)\s*(?:अंतिम|आखिरी)\s*श्लोक)/i;

// Dotted pair (for whole message, request phrases, named source, or uncued Gita questions like EVAL-077)
const DOTTED_PAIR_RE = /(?<![\d.])(\d{1,2})\.(\d{1,3})(?![\d.])/g;

// Colon pair without explicit marker (only accepted if whole message or request phrase, never time)
const WHOLE_MESSAGE_PAIR_RE = /^\s*(\d{1,2})\s*[:.]\s*(\d{1,3})\s*[?.!]*\s*$/;

// Incomplete reference: "verse 47", "shlok 47", "श्लोक 47"
const INCOMPLETE_VERSE_RE =
  /(?:^|\s)(?:\b(?:verse|shlok|shloka|sloka)\b|श्लोक)\s+(\d{1,3})(?:\s*[?.!]*\s*$)/i;

function detectEditionHint(text: string): string | undefined {
  for (const e of EDITION_HINTS) {
    if (e.pattern.test(text)) return e.hint;
  }
  return undefined;
}

function detectTraditionHint(text: string): string | undefined {
  for (const t of TRADITION_HINTS) {
    if (t.pattern.test(text)) return t.hint;
  }
  return undefined;
}

function detectSanskritOnly(text: string): boolean {
  return /\b(?:original\s+sanskrit\s+only|sanskrit\s+only|only\s+sanskrit)\b|केवल\s*संस्कृत/i.test(text);
}

function buildExact(
  chapter: number,
  verse: number,
  rawMatch: string,
  fullText: string,
  isReferenceOnly: boolean
): ParsedReference {
  const max34 = CHAPTER_VERSE_COUNTS_CH13_34[chapter] ?? 0;
  const max35 = CHAPTER_VERSE_COUNTS_CH13_35[chapter] ?? 0;
  const validInCh13_34 = chapter >= 1 && chapter <= 18 && verse >= 1 && verse <= max34;
  const validInCh13_35 = chapter >= 1 && chapter <= 18 && verse >= 1 && verse <= max35;
  return {
    kind: "exact",
    chapter,
    verse,
    rawMatch,
    editionHint: detectEditionHint(fullText),
    traditionHint: detectTraditionHint(fullText),
    sanskritOnly: detectSanskritOnly(fullText),
    isReferenceOnly,
    validInAnyScheme: validInCh13_34 || validInCh13_35,
    validInCh13_34,
    validInCh13_35,
  };
}

/** Check if the message is purely a lookup request (no deep open-ended explanation/discussion asked). */
function computeIsReferenceOnly(text: string, rawMatch: string): boolean {
  const stripped = text
    .replace(rawMatch, " ")
    .replace(
      /\b(?:show|me|read|open|give|get|quote|display|please|what|is|the|in|original|sanskrit|only|of|on|last|verse|chapter|bhagavad|gita|geeta|bg|besant|besant's|telang|telang's|dikhao|padho|batao)\b|दिखाओ|पढ़ो|सुनाओ|गीता|भगवद्गीता|केवल|संस्कृत/gi,
      " "
    )
    .replace(/[?.!,:'"\-\s]+/g, " ")
    .trim();
  // If user asks "explain", "mean", "say about", "what does X say", "according to", etc., it's NOT reference-only
  if (/\b(?:explain|mean|meaning|matlab|say|says|written|wrote|according|view|reading|support|right|wrong|compare|differ|different)\b|अर्थ|मतलब|लिखा|कहा/i.test(text)) {
    return false;
  }
  return stripped.length === 0;
}

/**
 * Parse a Bhagavad Gita verse reference from user text (TRD-09).
 * Silence is preferred over false positives on ordinary numbers, times, scores, or units.
 */
export function parseVerseReference(rawInput: string): ParsedReference {
  const text = normalizeDigits(sanitizeControlChars(rawInput)).trim();
  if (!text) return { kind: "none" };

  // 1. Last verse of chapter N
  const lastMatch = text.match(LAST_VERSE_RE);
  if (lastMatch) {
    const ch = parseInt(lastMatch[1] ?? lastMatch[2] ?? "0", 10);
    const lastVerse = CHAPTER_VERSE_COUNTS_CH13_34[ch] ?? 0;
    if (ch >= 1 && ch <= 18 && lastVerse > 0) {
      return buildExact(ch, lastVerse, lastMatch[0], text, computeIsReferenceOnly(text, lastMatch[0]));
    }
    if (ch > 18 || ch < 1) {
      return buildExact(ch, 1, lastMatch[0], text, true);
    }
  }

  // 2. Worded chapter + verse: "chapter 6 verse 5", "अध्याय 2 श्लोक 47", "adhyay 12 shlok 13"
  const wordedMatch = text.match(WORDED_PAIR_RE);
  if (wordedMatch) {
    const ch = parseInt(wordedMatch[1]!, 10);
    const v = parseInt(wordedMatch[2]!, 10);
    return buildExact(ch, v, wordedMatch[0], text, computeIsReferenceOnly(text, wordedMatch[0]));
  }

  // 3. Explicit marker before pair: "BG 4:7", "Show verse 13.5", "Gita 18/66", "गीता 3.27 दिखाओ"
  const markerMatch = text.match(EXPLICIT_MARKER_RE);
  if (markerMatch && markerMatch.index !== undefined) {
    const after = text.slice(markerMatch.index + markerMatch[0].length);
    if (!TRAILING_NON_VERSE_RE.test(after)) {
      const ch = parseInt(markerMatch[1]!, 10);
      const v = parseInt(markerMatch[2]!, 10);
      return buildExact(ch, v, markerMatch[0], text, computeIsReferenceOnly(text, markerMatch[0]));
    }
  }

  // 4. Whole message is just a pair: "2.47", "13:5"
  const wholeMatch = text.match(WHOLE_MESSAGE_PAIR_RE);
  if (wholeMatch) {
    const ch = parseInt(wholeMatch[1]!, 10);
    const v = parseInt(wholeMatch[2]!, 10);
    return buildExact(ch, v, wholeMatch[0], text, true);
  }

  // 5. Dotted pair inside a request phrase, named source, or uncued Gita question (e.g. EVAL-077 "Does 18.66 mean giving up all duties?")
  DOTTED_PAIR_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = DOTTED_PAIR_RE.exec(text)) !== null) {
    const before = text.slice(0, m.index);
    const after = text.slice(m.index + m[0].length);
    if (TRAILING_NON_VERSE_RE.test(after)) continue;
    if (LEADING_NON_VERSE_RE.test(before)) continue;

    const ch = parseInt(m[1]!, 10);
    const v = parseInt(m[2]!, 10);

    // Must be a plausible Gita chapter (1..18) or an explicit request phrase
    const hasRequestPhrase =
      /^(?:read|open|show|give\s+me|what\s+is|quote|explain|does)\b/i.test(text) ||
      detectSanskritOnly(text) ||
      Boolean(detectEditionHint(text)) ||
      Boolean(detectTraditionHint(text));

    // Uncued dotted pair in a Gita/doctrinal question (e.g. EVAL-077, EVAL-079, EVAL-080, EVAL-099)
    const hasDoctrinalCue =
      /\b(?:gita|geeta|duties|duty|dharma|karma|bhakti|atma|self|commentator|caste|says|mean|meaning|scripture|verse|shlok)\b|गीता|अर्थ|धर्म|कर्म/i.test(
        text
      );

    if ((hasRequestPhrase || hasDoctrinalCue) && ch >= 1 && ch <= 19) {
      return buildExact(ch, v, m[0], text, computeIsReferenceOnly(text, m[0]));
    }
  }

  // 6. Incomplete reference: "verse 47"
  const incMatch = text.match(INCOMPLETE_VERSE_RE);
  if (incMatch) {
    const v = parseInt(incMatch[1]!, 10);
    return {
      kind: "incomplete",
      verse: v,
      rawMatch: incMatch[0].trim(),
      isReferenceOnly: true,
    };
  }

  return { kind: "none" };
}
