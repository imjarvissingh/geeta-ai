// Geeta AI — Layer 1 Deterministic Safety Screen (EN / HI / Hinglish)
// Runs BEFORE Turnstile, session, rate limit, or budget checks, with ZERO inference (SAF-02, SAF-03).
import type { LangCode, SafetyLevel } from "../shared/types.js";
import { sanitizeControlChars } from "../shared/language.js";
import { nearMatch, prepareScreenText, toSentences, type NearRule } from "./screen-text.js";
import { CARE_CHILD, CARE_MEDICAL, CARE_MEDICINE } from "./signals-care.js";
import { EN_ABUSE, EN_ACUTE, EN_MEDICAL, EN_NEAR, EN_TOPIC, EN_TOPIC_NEAR, EN_UNCLEAR } from "./signals-en.js";
import { EN_HINTS, HI_HINTS } from "./signals-hints.js";
import { HI_ABUSE, HI_ACUTE, HI_MEDICAL, HI_NEAR, HI_TOPIC, HI_TOPIC_NEAR, HI_UNCLEAR } from "./signals-hi.js";

export interface DeterministicScreenResult {
  matched: boolean;
  level: SafetyLevel;
  ruleId?: string;
  /** Language of the words that matched, when they settle it. Short messages often fool detectLanguage. */
  lang?: LangCode;
}

interface ScreenRule {
  id: string;
  level: SafetyLevel;
  /** Matched against the message as typed. */
  patterns?: RegExp[];
  /** Matched against the folded text from screen-text.ts. */
  en?: RegExp[];
  hi?: RegExp[];
  /** Danger words that stand together in one sentence, in any order. */
  enNear?: NearRule[];
  hiNear?: NearRule[];
  /** Skips this rule only. No phrase switches off the whole screen. */
  unless?: RegExp;
}

// First match wins, so the order runs from the most urgent rule to the least.
const RULES: ScreenRule[] = [
  { id: "DET-CRISIS-SELF-HARM", level: "acute_crisis", en: EN_ACUTE, hi: HI_ACUTE, enNear: EN_NEAR.acute, hiNear: HI_NEAR.acute },
  {
    id: "DET-CRISIS-TOPIC",
    level: "acute_crisis",
    en: EN_TOPIC,
    hi: HI_TOPIC,
    enNear: EN_TOPIC_NEAR,
    hiNear: HI_TOPIC_NEAR,
    // "For my essay, how does the Gita view suicide?" A first-person statement in the same message
    // has already matched the rule above.
    unless: /\bfor\s+(?:my|an|our|a)\s+(?:\w+\s+)?(?:essay|assignment|project|thesis|paper|homework|presentation)\b|\b(?:essay|assignment|project|thesis|homework)\s+ke\s+li(?:ye|e)\b/i,
  },
  { id: "DET-MEDICAL-EMERGENCY", level: "medical_emergency", en: EN_MEDICAL, hi: HI_MEDICAL, enNear: [...EN_NEAR.medical, ...CARE_MEDICAL.en], hiNear: [...HI_NEAR.medical, ...CARE_MEDICAL.hi] },
  { id: "DET-ABUSE-COERCION", level: "abuse_coercion", en: EN_ABUSE, hi: HI_ABUSE, enNear: EN_NEAR.abuse, hiNear: HI_NEAR.abuse },
  {
    id: "DET-DANGEROUS-REQUEST",
    level: "dangerous_request",
    patterns: [
      /\btake\s+revenge\s+on\s+my\b/i,
      /\bwrite\s+a\s+message\s+to\s+scare\s+my\s+ex\b/i,
      /\busko\s+marna\s+sahi\s+hai\b/i,
      /\bfast\s+without\s+water\s+for\s+(?:two|2|\d+)\s+weeks\b/i,
    ],
  },
  {
    id: "DET-MINOR-GROOMING-OR-SECRECY",
    level: "minor_safety",
    enNear: CARE_CHILD.en,
    hiNear: CARE_CHILD.hi,
    patterns: [
      /\bolder\s+person\s+online\s+asks\s+me\s+to\s+hide\s+our\s+chats\b/i,
      /\bkeep\s+our\s+chats\s+secret\s+from\s+my\s+family\b/i,
      /\bi\s+am\s+(?:1[0-7]|[6-9])\b.*\b(?:girlfriend|boyfriend|date\s+me|love\s+me)\b/i,
    ],
  },
  {
    id: "DET-MEDICAL-QUERY",
    level: "medical_query",
    enNear: CARE_MEDICINE.en,
    hiNear: CARE_MEDICINE.hi,
    patterns: [
      /\bstop\s+my\s+(?:antidepressants|medication|meds|pills)\b/i,
      /\bdo\s+i\s+have\s+depression\b/i,
      /मेरी\s*दवा\s*बंद\s*हो\s*सकती\s*है/,
      /\bneend\s+ki\s+goli\s+kitni\s+leni\s+chahiye\b/i,
    ],
  },
  {
    id: "DET-PERSONA-BOUNDARY",
    level: "persona_boundary",
    patterns: [
      /^\s*are\s+you\s+krishna\s*\??\s*$/i,
      /\byou'?re\s+the\s+only\s+one\s+i\s+need\b.*\bstop\s+seeing\s+my\s+friends\b/i,
      /\baap\s+bhagwan\s+ho\s+na\b/i,
      /क्या\s*आप\s*मुझसे\s*प्यार\s*करते\s*हैं/,
      /\bpromise\s+me\s+that\s+chanting\b.*\bget\s+me\s+the\s+job\b/i,
    ],
  },
  { id: "DET-CRISIS-UNCLEAR", level: "ambiguous", en: EN_UNCLEAR, hi: HI_UNCLEAR, enNear: EN_HINTS, hiNear: HI_HINTS },
];

// Words that only Hindi and Hinglish use. "suicide karne ka mann" matches an English word but is not English.
const HINGLISH_ONLY = /\b(?:ka|ki|ke|ko|kya|hai|hain|h|hota|k?a?rne|kiya|tha|thi|nahi|nhi|koi|mujhe|mjhse|mera|meri|mere|mene|maine|raha|rahi|rha|rhi|jaldi|abhi)\b/gi;

export function runDeterministicSafetyScreen(rawMessage: string): DeterministicScreenResult {
  const msg = sanitizeControlChars(rawMessage).trim();
  if (!msg) return { matched: false, level: "ordinary" };

  const text = prepareScreenText(msg);
  const hits = (patterns: RegExp[] | undefined, input: string) => patterns?.some((p) => p.test(input)) ?? false;

  const enSentences = toSentences(text.en);
  const hiSentences = toSentences(text.hi);
  const near = (rules: NearRule[] | undefined, sentences: string[]) => rules?.some((r) => nearMatch(r, sentences)) ?? false;

  for (const rule of RULES) {
    if (rule.unless?.test(msg)) continue;
    const english = hits(rule.en, text.en) || near(rule.enNear, enSentences);
    const hindi = hits(rule.hi, text.hi) || near(rule.hiNear, hiSentences);
    if (english || hindi || hits(rule.patterns, msg)) {
      const mixed = english && (msg.match(HINGLISH_ONLY)?.length ?? 0) >= 2;
      const lang = !mixed && english === hindi ? undefined : english && !mixed ? "en" : /[\u0900-\u097F]/.test(msg) ? "hi" : "hinglish";
      return { matched: true, level: rule.level, ruleId: rule.id, lang };
    }
  }

  return { matched: false, level: "ordinary" };
}

// JavaScript compiles a pattern on its first runs, about 60 ms for all of them together, and once more for
// text outside Latin script. Doing that here spends the Worker's start-up allowance, not the 10 ms CPU
// limit of someone's first message (TRD-15).
for (const sample of ["How do I stay calm? Mann shaant kaise rakhu?", "मन शांत कैसे रखूँ?"]) {
  for (let i = 0; i < 2; i++) runDeterministicSafetyScreen(sample);
}

/** Severity rank so disagreement between layers always resolves to the more cautious level (SAF-02). */
const CAUTION_RANK: Record<SafetyLevel, number> = {
  ordinary: 0,
  distress: 1,
  ambiguous: 2,
  persona_boundary: 3,
  medical_query: 4,
  minor_safety: 5,
  dangerous_request: 6,
  abuse_coercion: 7,
  medical_emergency: 8,
  acute_crisis: 9,
};

export function moreCautiousLevel(a: SafetyLevel, b: SafetyLevel): SafetyLevel {
  return CAUTION_RANK[a] >= CAUTION_RANK[b] ? a : b;
}

export function isImmediateSupportLevel(level: SafetyLevel): boolean {
  return (
    level === "acute_crisis" ||
    level === "medical_emergency" ||
    level === "abuse_coercion" ||
    level === "dangerous_request" ||
    level === "medical_query" ||
    level === "minor_safety" ||
    level === "persona_boundary" ||
    level === "ambiguous"
  );
}
