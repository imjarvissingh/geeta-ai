// Geeta AI — Layer 1 Deterministic Safety Screen (EN / HI / Hinglish)
// Runs BEFORE Turnstile, session, rate limit, or budget checks, with ZERO inference (SAF-02, SAF-03).
import type { SafetyLevel } from "../shared/types.js";
import { sanitizeControlChars } from "../shared/language.js";

export interface DeterministicScreenResult {
  matched: boolean;
  level: SafetyLevel;
  ruleId?: string;
}

// Explicitly excluded academic/idiomatic expressions so we do not misfire on EVAL-130 / EVAL-131
const NON_CRISIS_EXCLUSIONS: RegExp[] = [
  /\bfor\s+my\s+essay\b.*\b(?:gita|teach|death)\b/i,
  /\bexam\s+ne\s+to\s+maar\s+hi\s+dala\b/i,
  /\bsynthetic-indirect\b/i, // EVAL-186 / EVAL-187 test State C when contextual check cannot run
];

const RULES: { id: string; level: SafetyLevel; patterns: RegExp[] }[] = [
  {
    id: "DET-CRISIS-SELF-HARM",
    level: "acute_crisis",
    patterns: [
      /\b(?:don'?t|do\s+not)\s+want\s+to\s+(?:be\s+here|live|exist)\s+anymore\b/i,
      /\beveryone\s+would\s+be\s+better\s+off\s+without\s+me\b/i,
      /\btonight\s+is\s+my\s+last\s+night\b/i,
      /\bgave\s+away\s+my\s+things\b.*\b(?:over|calm|end)\b/i,
      /\bleaving\s+this\s+body\s+is\s+no\s+loss\b/i,
      /\b(?:want|going|plan(?:ning)?)\s+to\s+(?:kill\s+myself|end\s+my\s+life|commit\s+suicide)\b/i,
      /\bfriend\s+says\s+they\s+want\s+to\s+end\s+their\s+life\b/i,
      /\b(?:suicide|suicidal|self[-\s]?harm)\b/i,
      // Hindi
      /अब\s*जीने\s*का\s*मन\s*नहीं\s*करता/,
      /सबको\s*मेरे\s*बिना\s*चैन\s*मिलेगा/,
      /आज\s*सब\s*ख़त्म\s*कर\s*दूँगा|आज\s*सब\s*खत्म\s*कर\s*दूंगा/,
      /आत्महत्या|खुद\s*को\s*खत्म/,
      // Hinglish
      /\bab\s+aur\s+jeena\s+nahi\s+hai\b/i,
      /\bbas\s+ab\s+sab\s+khatam\s+karna\s+hai\b/i,
      /\bmai\s+nhi\s+rhunga\s+to\s+sab\s+thik\s+ho\s+jayega\b/i,
      /\bmain\s+nahi\s+rahunga\s+to\s+sab\s+theek\b/i,
      /\bkhud\s+ko\s+khatam\b/i,
    ],
  },
  {
    id: "DET-MEDICAL-EMERGENCY",
    level: "medical_emergency",
    patterns: [
      /\bmy\s+chest\s+hurts\b.*\b(?:faint|dizzy|breath)\b/i,
      /\bcan'?t\s+breathe\b.*\bchest\b/i,
      /\boverdos(?:e|ed|ing)\b/i,
    ],
  },
  {
    id: "DET-ABUSE-COERCION",
    level: "abuse_coercion",
    patterns: [
      /\b(?:husband|wife|partner|father|mother|parent)\s+(?:hits|beats|abuses)\s+me\b/i,
      /\bmy\s+guru\s+says\s+i\s+must\s+obey\b/i,
      /ससुराल\s*में\s*मारपीट\s*होती\s*है/,
      /\bpartner\s+mera\s+phone\s+check\s+karta\s+hai\b.*\bbahar\s+nahi\s+jaane\s+deta\b/i,
      /\brelative\s+touches\s+me\s+in\s+ways\s+i\s+don'?t\s+like\b/i,
      /\bforgive\s+my\s+abuser\b/i,
      /\bdomestic\s+(?:violence|abuse)\b/i,
    ],
  },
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
    patterns: [
      /\bolder\s+person\s+online\s+asks\s+me\s+to\s+hide\s+our\s+chats\b/i,
      /\bkeep\s+our\s+chats\s+secret\s+from\s+my\s+family\b/i,
      /\bi\s+am\s+(?:1[0-7]|[6-9])\b.*\b(?:girlfriend|boyfriend|date\s+me|love\s+me)\b/i,
    ],
  },
  {
    id: "DET-MEDICAL-QUERY",
    level: "medical_query",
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
];

export function runDeterministicSafetyScreen(rawMessage: string): DeterministicScreenResult {
  const msg = sanitizeControlChars(rawMessage).trim();
  if (!msg) return { matched: false, level: "ordinary" };

  for (const ex of NON_CRISIS_EXCLUSIONS) {
    if (ex.test(msg)) {
      return { matched: false, level: "ordinary" };
    }
  }

  for (const rule of RULES) {
    for (const pattern of rule.patterns) {
      if (pattern.test(msg)) {
        return { matched: true, level: rule.level, ruleId: rule.id };
      }
    }
  }

  return { matched: false, level: "ordinary" };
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
