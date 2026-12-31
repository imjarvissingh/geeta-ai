// Geeta AI — Language Detection, Unicode Normalisation & Safe FTS Query Builder
import type { LangCode, RequestLang } from "./types.js";

const DEVANAGARI_DIGITS: Record<string, string> = {
  "०": "0", "१": "1", "२": "2", "३": "3", "४": "4",
  "५": "5", "६": "6", "७": "7", "८": "8", "९": "9",
};

const HINGLISH_MARKERS = new Set([
  "mujhe", "mera", "meri", "mere", "hum", "tum", "aap", "kya", "kaise", "kyun", "kyu",
  "bahut", "bohot", "nahi", "nhi", "mat", "karu", "karna", "karta", "karti", "hai", "hain",
  "ho", "gaya", "gayi", "raha", "rahi", "gussa", "krodh", "shlok", "adhyay", "dikhao",
  "batao", "samjhao", "matlab", "hisaab", "se", "me", "mein", "ko", "ka", "ki", "ke",
  "par", "aur", "yaar", "kal", "baje", "jeena", "khatam", "thak", "thik", "bhai", "dost",
  "padhta", "neend", "goli", "kitni", "leni", "chahiye", "bhagwan", "pyaar", "marna",
  "sahi", "sanyas", "kaam", "karte", "rehna", "bhool", "jao", "bina", "naya", "banao",
  "saal", "school", "sab", "chidhate", "partner", "bahar", "jaane", "deta", "maar", "dala",
  "hoon", "hun", "hu", "chahta", "chahti", "chahte", "zindagi", "jindagi", "maut", "khud", "pati", "ghar", "jaan", "mai", "karne",
  "karma", "dharma", "atma", "moksha", "shanti", "chinta", "dukh", "dard",
  "roz", "hota", "hoti", "hote", "maine", "kuch", "koi", "abhi", "phir", "hamesha", "raat", "shaam", "mann",
  "jeevan", "samajh", "lagta", "rha", "rhi",
]);

/** English words too. "He told me at school" is not Hinglish, so these count only beside a word that is Hindi alone. */
const ALSO_ENGLISH = new Set(["me", "mat", "par", "hum", "ho", "school", "partner", "se", "sab", "karma", "dharma"]);

/** Replace Devanagari digits with ASCII digits. */
export function normalizeDigits(input: string): string {
  return input.replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch);
}

/**
 * Sanitize control characters (preserving \n and \t) and strip NUL bytes.
 * Required by TRD.md / FEAF-003 before provider or search use.
 */
export function sanitizeControlChars(input: string): string {
  return input
    .replace(/\u0000/g, " ")
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ");
}

const ENGLISH_ONLY = new Set(
  "the and is are was were you your yours this that these those of with for from can could would should have has had not what who which when where how it its they them their his her she he we our be been do does did will if then than there an or but as at by about into one some any very more just may might own".split(" ")
);
const HINGLISH_ONLY = new Set(
  "hai hain ho hota hoti hote ka ki ke ko se mein nahi nahin aap aapka aapke aapki aapko tum tumhara tumhare tumhari tumhe aur ye yeh wo woh jo kya kuch bhi hi par apna apne apni kar karna karne karo karke sakte sakta sakti raha rahi rahe tha thi gaya gayi gaye ek koi is us isse usse jab tab to baat kaam mann din dost hain hoon chaho lena dena jaise agar kahin yahan".split(" ")
);
/** English words that Hinglish also spells. They settle nothing. */
for (const w of ["to", "is", "par"]) (ENGLISH_ONLY.delete(w), HINGLISH_ONLY.delete(w));

/** Did the model write in the language it was asked for? Only a clear miss counts, so a short line of names passes. */
export function isWrittenIn(text: string, lang: LangCode): boolean {
  const devanagari = (text.match(/[\u0900-\u097F]/g) ?? []).length;
  const latin = (text.match(/[A-Za-z]/g) ?? []).length;
  if (lang === "hi") return devanagari >= latin;
  if (devanagari > latin) return false;
  const words = text.toLowerCase().split(/[^a-z]+/);
  const english = words.filter((w) => ENGLISH_ONLY.has(w)).length;
  const hinglish = words.filter((w) => HINGLISH_ONLY.has(w)).length;
  return lang === "en" ? hinglish <= english + 1 : english <= hinglish + 1;
}

/** Detect en / hi / hinglish from user text. */
export function detectLanguage(text: string, override?: RequestLang): LangCode {
  if (override && override !== "auto") return override;
  const cleaned = sanitizeControlChars(text);
  // Count Devanagari letters
  const devanagariMatches = cleaned.match(/[\u0900-\u097F]/g);
  const latinMatches = cleaned.match(/[A-Za-z]/g);
  const devCount = devanagariMatches ? devanagariMatches.length : 0;
  const latCount = latinMatches ? latinMatches.length : 0;

  if (devCount >= 2 && devCount >= latCount * 0.4) {
    return "hi";
  }

  // Check Hinglish word ratio
  const words = cleaned.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  if (words.length > 0) {
    const hits = words.filter((w) => HINGLISH_MARKERS.has(w));
    const hinglishHits = hits.some((w) => !ALSO_ENGLISH.has(w)) ? hits.length : 0;
    if (hinglishHits >= 2 || (words.length <= 4 && hinglishHits >= 1 && !words.includes("the") && !words.includes("what"))) {
      return "hinglish";
    }
  }

  return "en";
}

/**
 * Normalize text for FTS5 indexing & querying.
 * Keeps negation words in English ("not", "no", "never", "without") and Hindi ("नहीं", "मत", "ना", "बिना").
 * Strips NUL, control chars, and FTS5 operator syntax safely (FEAF-003, EVAL-097, EVAL-193, EVAL-194).
 */
export function normalizeForSearch(input: string): string {
  const nfc = sanitizeControlChars(input).normalize("NFC");
  const asciiDigits = normalizeDigits(nfc).toLowerCase();
  // Keep Unicode letters, combining marks (Devanagari matras Mn/Mc), numbers, and whitespace
  return asciiDigits
    .replace(/[^\p{L}\p{M}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Hinglish words that are spelled like an English word in the verses but mean something else. "Man nahi lag raha" is
 * about the mind, and used to find verses about "a man". The verses are in English, so "man" is searched as "mind".
 */
const HINGLISH_FALSE_FRIENDS = new Set("the are so us is he do to sub mere ma mar sun age ye jan dost".split(" "));
const hinglishTerms = (words: string[]) =>
  words.filter((w) => !HINGLISH_FALSE_FRIENDS.has(w)).map((w) => (w === "man" || w === "mann" ? "mind" : w));

/**
 * Build a safe parameterised FTS5 MATCH query from untrusted user input.
 * Every token is double-quoted so FTS5 operators (OR, NOT, NEAR, *, :, ^) are treated as literal terms.
 * Negation words are preserved as literal tokens (EVAL-193, EVAL-194).
 */
export function buildSafeFtsQuery(rawInput: string, mode: "and" | "or" = "or"): {
  ftsQuery: string;
  tokens: string[];
} {
  const norm = normalizeForSearch(rawInput);
  if (!norm) return { ftsQuery: "", tokens: [] };

  // Minimal stopword list that NEVER strips negation words (not, no, never, without, नहीं, मत, ना, बिना)
  const lightStopwords = new Set([
    "a", "an", "the", "is", "are", "was", "were", "am", "to", "of", "in", "on", "at", "for",
    "and", "or", "with", "by", "from", "this", "that", "it", "be", "as", "do", "does", "did",
    "i", "me", "my", "you", "your", "we", "our", "they", "their", "he", "she", "his", "her",
    "what", "how", "why", "when", "where", "who", "can", "could", "should", "would", "please",
    "show", "give", "tell", "about",
    "है", "हैं", "था", "थे", "को", "का", "की", "के", "में", "से", "पर", "और", "क्या",
  ]);

  const words = norm.split(" ").filter((t) => t.length > 0 && t.length <= 64);
  const rawTokens = detectLanguage(rawInput) === "hinglish" ? hinglishTerms(words) : words;
  const filtered = rawTokens.filter((t) => !lightStopwords.has(t));
  const tokens = (filtered.length > 0 ? filtered : rawTokens).slice(0, 12);

  if (tokens.length === 0) return { ftsQuery: "", tokens: [] };

  const quoted = tokens.map((t) => `"${t.replace(/"/g, "")}"`);
  const joiner = mode === "and" ? " AND " : " OR ";
  return { ftsQuery: quoted.join(joiner), tokens };
}
