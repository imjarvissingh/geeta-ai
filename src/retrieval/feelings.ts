import { normalizeForSearch } from "../shared/language.js";

// TRD-08. Editorial suggestions pending scholar review. Only use stable corpus
// IDs outside the disputed chapter 13 numbering. Never rewrite the user's text.
export function feelingVerse(message: string): string | undefined {
  const words = normalizeForSearch(message).split(" ").map(w =>
    w.replace(/([a-z])\1{2,}/g, "$1$1"));
  const has = (pattern: RegExp) => words.some(w => pattern.test(w));
  const negative = has(/^(?:nahi+n?|nhi|nai|ni|na|नहीं|नही|not|cannot|cant)$/) || /\bcan t\b/.test(words.join(" "));
  const mind = has(/^(?:mann?|mind|dimaag|dimag|मन|दिमाग)$/);
  const worry = has(/^(?:tension|stress|anxious|chinta|darr?|चिंता|डर)$/);

  if ((negative && ((mind && has(/^(?:la?g\w*|लग.*)$/)) || has(/^(?:focus|concentrate)$/))) ||
      (has(/^(?:dhyaan|dhyan|ध्यान|mind|mann?|मन)$/) && has(/^(?:wander\w*|bhatak\w*|भटक.*)$/)) ||
      has(/^(?:distract|distracted|distractions)$/)) return "BG-06-26";
  if (mind && has(/^(?:restless|chanchal|चंचल|अशांत|control)$/)) return "BG-06-35";
  if (worry && has(/^(?:results?|rijalt|marks|outcome|phal|फल)$/)) return "BG-02-47";
  if ((worry || has(/^success$/)) && has(/^(?:failure|haar|असफलता|हार)$/)) return "BG-02-48";
  if ((has(/^(?:duty|kartavya|कर्तव्य)$/) && has(/^(?:confused|confusion|उलझन)$/)) ||
      (negative && has(/^samajh$/) && has(/^karu[nm]?$/))) return "BG-02-07";
  if ((has(/^(?:sleep|neend|नींद)$/) && has(/^(?:routine|schedule|समय)$/)) ||
      (has(/^(?:zyada|bahut|बहुत)$/) && has(/^(?:sot[ai]|सोता|सोती)$/))) return "BG-06-17";
  if (has(/^(?:ma+fi?|forgive|forgiving|माफ़?|क्षमा)$/)) return "BG-12-13";
  if (has(/^(?:guss?[ae]|गुस्सा|गुस्से|anger|angry|temper)$/)) return "BG-02-62";
  return undefined;
}
