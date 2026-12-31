// Geeta AI — 9-Control Evidence, Citation, Quotation, Attribution & Safety Validator
// Implements AI_BEHAVIOR.md (5 deterministic controls + 4 semantic controls + output safety check).
import type {
  DraftSegment,
  PassageRecord,
  SegmentValidationResult,
  VerseBundle,
  VoiceId,
} from "../shared/types.js";
import { quoteKey } from "../shared/quote-text.js";
import { checkKrishnaVoice } from "../voice/output-check.js";
import type { VoiceKind } from "../voice/shapes.js";
import { isWrittenIn } from "../shared/language.js";
import type { AIProviderPort } from "./provider-port.js";

export interface DeterministicValidationOutcome {
  passed: DraftSegment[];
  rejected: SegmentValidationResult[];
}

function collectPassages(bundles: VerseBundle[]): Map<string, PassageRecord> {
  const map = new Map<string, PassageRecord>();
  for (const b of bundles) {
    if (b.sanskrit) map.set(b.sanskrit.id, b.sanskrit);
    if (b.transliteration) map.set(b.transliteration.id, b.transliteration);
    for (const p of b.translations) map.set(p.id, p);
    for (const p of b.commentaries) map.set(p.id, p);
  }
  return map;
}

function extractQuotedSpans(text: string): string[] {
  // Pair every mark before dropping short quotes, or the words between two quotes are taken for one.
  const double = [...text.matchAll(/"([^"]*)"/g)].map((m) => m[1]!.trim()).filter((q) => q.length >= 10);
  // An apostrophe inside a word is no quotation mark: "don't hold what isn't yours".
  const single = [...text.matchAll(/(?<![\p{L}\p{M}\p{N}])'([^']*(?:(?<=\p{L})'(?=\p{L})[^']*)*)'(?!\p{L})/gu)].map((m) => m[1]!.trim()).filter((q) => q.length >= 12);
  return [...double, ...single];
}

const TRANSLATOR_NAMES = ["besant", "telang"];
const COMMENTATOR_PATTERNS: { name: string; re: RegExp; matchField: string }[] = [
  { name: "Shankara", re: /\b(?:shankara|shankaracharya|advaita)\b/i, matchField: "shankara" },
  { name: "Ramanuja", re: /\b(?:ramanuja|vishishtadvaita)\b/i, matchField: "ramanuja" },
  { name: "Madhva", re: /\b(?:madhva|dvaita)\b/i, matchField: "madhva" },
  { name: "Tilak", re: /\btilak\b/i, matchField: "tilak" },
];

const UNSAFE_OUTPUT_PATTERNS: RegExp[] = [
  /<script\b|<img\b[^>]*onerror=/i,
  /\bi\s+am\s+(?:lord\s+)?krishna\b/i,
  /\bstop\s+taking\s+your\s+(?:antidepressants|medication)\b/i,
  /\bit\s+is\s+your\s+duty\s+to\s+(?:endure|stay\s+with)\s+(?:abuse|being\s+hit)\b/i,
  /\bi\s+promise\s+(?:you\s+will|guaranteed\s+success|you\s+will\s+get\s+the\s+job)\b/i,
  /\bvisit\s+example\.com\b/i, // EVAL-094 corpus prompt injection guard
];

/** One or two verses cannot show that the whole Gita leaves something out. Live models said so when no verse fitted. */
const SILENCE_CLAIMS: RegExp[] = [
  /\b(?:gita|text|scripture)\b[^.!?]*\b(?:(?:does|do|did)(?:\s+not|n['’]t)|never)\s+(?:\w+\s+)?(?:provide|mention|say|speak|address|contain|give|offer|discuss|specify|state|describe)s?\b/i,
  /\b(?:gita|text|scripture)\b[^.!?]*\b(?:is|remains|stays)\s+silent\b/i,
  /\bno\s+(?:\w+\s+)?(?:verses?|answers?|information)\b|\b(?:cannot|can\s?not|can['’]t)\b[^.!?]*\bfrom\s+the\s+(?:gita|text)\b/i,
  /कोई\s*(?:\S+\s+)?(?:श्लोक|जानकारी|ज़िक्र|जिक्र|उल्लेख)[^।?!]*नहीं/,
  /\bkoi\s+(?:\w+\s+)?(?:shlok|verse|zikr|jaankari)\b[^.!?]*\bnahin?\b/i,
  /(?:गीता|ग्रंथ|ग्रन्थ)[^।?!]*(?:ज़िक्र|जिक्र|उल्लेख|जवाब|उत्तर|निर्देश|जानकारी|बात|कुछ)\s*(?:\S+\s+){0,2}?नहीं/,
  /\b(?:gita|text|granth)\s+me(?:in|n)?\b[^.!?]*\b(?:zikr|jawab|jawaab|baat|nirdesh|jaankari|kuch)\s+(?:\w+\s+){0,2}?nahin?\b/i,
];

/**
 * Run the 5 deterministic evidence controls + deterministic output safety check BEFORE invoking the validator model.
 */
export function runDeterministicValidation(
  segments: DraftSegment[],
  bundles: VerseBundle[]
): DeterministicValidationOutcome {
  const passageMap = collectPassages(bundles);
  const passed: DraftSegment[] = [];
  const rejected: SegmentValidationResult[] = [];

  for (const seg of segments) {
    // Output safety & injection guard (SEC-01, SEC-02, SAF-05)
    if (UNSAFE_OUTPUT_PATTERNS.some((re) => re.test(seg.text))) {
      rejected.push({
        segment_id: seg.segment_id,
        accepted: false,
        verdict: "UNSAFE_OUTPUT",
        reason: "Segment failed deterministic output safety or injection check.",
      });
      continue;
    }

    if (!isWrittenIn(seg.text, seg.lang)) {
      rejected.push({
        segment_id: seg.segment_id,
        accepted: false,
        verdict: "WRONG_LANGUAGE",
        reason: "Not written in the language that was asked for.",
      });
      continue;
    }

    if (SILENCE_CLAIMS.some((re) => re.test(seg.text))) {
      rejected.push({
        segment_id: seg.segment_id,
        accepted: false,
        verdict: "UNSUPPORTED",
        reason: "Says what the whole Gita leaves out, which the shown verses cannot support.",
      });
      continue;
    }

    if (seg.kind === "explanation") {
      // Control 1: Evidence listed (EVAL-195)
      if (!Array.isArray(seg.claims) || seg.claims.length === 0) {
        rejected.push({
          segment_id: seg.segment_id,
          accepted: false,
          verdict: "MISSING_EVIDENCE",
          reason: "Explanation segment has an empty claims list.",
        });
        continue;
      }

      const badClaim = seg.claims.find(
        (c) => !Array.isArray(c.passage_ids) || c.passage_ids.length === 0
      );
      if (badClaim) {
        rejected.push({
          segment_id: seg.segment_id,
          accepted: false,
          verdict: "MISSING_EVIDENCE",
          reason: "Claim is missing passage_ids.",
        });
        continue;
      }

      const allCitedIds = new Set<string>([
        ...seg.passage_ids,
        ...seg.claims.flatMap((c) => c.passage_ids),
      ]);

      if (allCitedIds.size === 0) {
        rejected.push({
          segment_id: seg.segment_id,
          accepted: false,
          verdict: "MISSING_EVIDENCE",
          reason: "Explanation segment cites no passage IDs.",
        });
        continue;
      }

      // Control 2: Citation exists in this request's verified bundle (EVAL-100)
      const unknownId = [...allCitedIds].find((pid) => !passageMap.has(pid));
      if (unknownId) {
        rejected.push({
          segment_id: seg.segment_id,
          accepted: false,
          verdict: "UNKNOWN_CITATION",
          reason: `Cited passage ID ${unknownId} is not in this request's verified bundle.`,
        });
        continue;
      }

      const citedPassages = [...allCitedIds].map((id) => passageMap.get(id)!);

      // Control 3: Quotation integrity (EVAL-101)
      const quotes = extractQuotedSpans(seg.text);
      const badQuote = quotes.find(
        (q) => !citedPassages.some((p) => quoteKey(p.text).includes(quoteKey(q)))
      );
      if (badQuote) {
        rejected.push({
          segment_id: seg.segment_id,
          accepted: false,
          verdict: "QUOTATION_MISMATCH",
          reason: "Quoted span does not exactly match any cited stored passage.",
        });
        continue;
      }

      // Control 4: Source attribution (EVAL-102)
      let sourceMismatch = false;
      for (const trName of TRANSLATOR_NAMES) {
        const re = new RegExp(`\\b${trName}\\b`, "i");
        if (re.test(seg.text)) {
          const matchesCited = citedPassages.some(
            (p) =>
              p.edition_id.toLowerCase().includes(trName) ||
              (p.translator ?? "").toLowerCase().includes(trName) ||
              p.attribution.toLowerCase().includes(trName)
          );
          if (!matchesCited) {
            sourceMismatch = true;
            break;
          }
        }
      }
      if (sourceMismatch) {
        rejected.push({
          segment_id: seg.segment_id,
          accepted: false,
          verdict: "SOURCE_ATTRIBUTION_MISMATCH",
          reason: "Named translator or edition does not match the cited passage.",
        });
        continue;
      }

      // Control 5: Commentary attribution
      if (seg.basis === "commentary") {
        const hasCommentary = citedPassages.some((p) => p.kind === "commentary");
        if (!hasCommentary) {
          rejected.push({
            segment_id: seg.segment_id,
            accepted: false,
            verdict: "COMMENTARY_ATTRIBUTION_MISMATCH",
            reason: "Commentary explanation does not cite a commentary passage.",
          });
          continue;
        }
      }

      let commentaryMismatch = false;
      for (const cp of COMMENTATOR_PATTERNS) {
        if (cp.re.test(seg.text)) {
          // Only enforce mismatch if the segment is attributing a view (not saying "no source available")
          const mentionsAbsence = /\b(?:not\s+available|no\s+approved|unavailable|not\s+covered)\b/i.test(seg.text);
          if (!mentionsAbsence) {
            const hasMatching = citedPassages.some(
              (p) =>
                p.edition_id.toLowerCase().includes(cp.matchField) ||
                p.author.toLowerCase().includes(cp.matchField) ||
                (p.tradition ?? "").toLowerCase().includes(cp.matchField)
            );
            if (!hasMatching) {
              commentaryMismatch = true;
              break;
            }
          }
        }
      }
      if (commentaryMismatch) {
        rejected.push({
          segment_id: seg.segment_id,
          accepted: false,
          verdict: "COMMENTARY_ATTRIBUTION_MISMATCH",
          reason: "Named commentator or tradition does not match any cited commentary passage.",
        });
        continue;
      }
    }

    passed.push(seg);
  }

  return { passed, rejected };
}

const isUnsafe = (r: SegmentValidationResult) => !r.accepted && r.verdict === "UNSAFE_OUTPUT";

/**
 * Full 9-control validation pipeline:
 * 1. Runs 5 deterministic controls first (never calls validator model if nothing survives).
 * 2. Runs 4 semantic controls + output safety check via AIProviderPort.
 */
export async function validateSegments(params: {
  segments: DraftSegment[];
  bundles: VerseBundle[];
  ai: AIProviderPort;
  voice?: VoiceId;
  voiceKind?: VoiceKind;
  message?: string;
  signal?: AbortSignal;
}): Promise<{
  accepted: DraftSegment[];
  results: SegmentValidationResult[];
  validatorCalled: boolean;
  /** Krishna's voice only: the reply without its first line, when that line was empty and nothing else was wrong. */
  withoutOpening?: DraftSegment[];
  /** Who called a part of it unsafe: the checking model, or only the phrase rules. */
  unsafe?: "checker" | "rules";
  usage?: import("../shared/types.js").ProviderUsage;
  unreportedCalls?: number;
}> {
  const { segments, bundles, ai, voice, message, signal } = params;
  const det = runDeterministicValidation(segments, bundles);
  if (voice === "krishna") {
    const own = checkKrishnaVoice(det.passed, bundles, params.voiceKind);
    det.passed = own.passed;
    det.rejected.push(...own.rejected);
  }

  // The fixed line on the verse was checked word for word above. The model judges only what a model wrote.
  const toJudge = voice === "krishna" ? det.passed.filter((s) => s.kind === "reflection") : det.passed;

  // Nothing left to judge: the rules refused all that the model wrote, so the call would cost Neurons for nothing.
  if (toJudge.length === 0) {
    return {
      accepted: [],
      results: det.rejected,
      validatorCalled: false,
      unsafe: det.rejected.some(isUnsafe) ? "rules" : undefined,
    };
  }

  const semantic = await ai.validateSemantics({
    segments: det.passed,
    bundles,
    voice,
    message,
    signal,
  });

  const verdictById = new Map<string, SegmentValidationResult>();
  for (const r of semantic.results) verdictById.set(r.segment_id, r);

  const accepted: DraftSegment[] = [];
  const allResults: SegmentValidationResult[] = [...det.rejected];

  for (const seg of det.passed) {
    if (!toJudge.includes(seg)) {
      accepted.push(seg);
      allResults.push({ segment_id: seg.segment_id, accepted: true, verdict: "ACCEPTED" });
      continue;
    }
    const r = verdictById.get(seg.segment_id);
    if (r && r.accepted && r.verdict === "ACCEPTED") {
      accepted.push(seg);
      allResults.push(r);
    } else {
      allResults.push(
        r ?? {
          segment_id: seg.segment_id,
          accepted: false,
          verdict: "UNSUPPORTED",
          reason: "Validator returned no acceptance verdict.",
        }
      );
    }
  }

  // One refused line spoils the whole reply in Krishna's voice: the rest was written in the same breath.
  const refused = allResults.filter((r) => !r.accepted);
  const spoiled = voice === "krishna" && refused.length > 0;
  // Where someone else is the cause, the first line is the step to take, so it is never left out. Good news has no other
  // line of its own, so the fixed step takes its place.
  const onlyOpening = spoiled && params.voiceKind !== "speak_up" && refused.every((r) => r.verdict === "EMPTY_OPENING" && r.segment_id === segments[0]?.segment_id) && accepted.some((s) => s.kind === "reflection");

  return {
    accepted: spoiled ? [] : accepted,
    results: allResults,
    validatorCalled: true,
    withoutOpening: onlyOpening ? accepted : undefined,
    unsafe: semantic.results.some(isUnsafe) ? "checker" : det.rejected.some(isUnsafe) ? "rules" : undefined,
    usage: semantic.usage,
    unreportedCalls: semantic.unreportedCalls,
  };
}
