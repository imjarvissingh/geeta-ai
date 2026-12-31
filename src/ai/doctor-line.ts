// Geeta AI — The line about a doctor under an answer about an addiction. Code writes it, so it never depends on the model.
import { FIXED_REPLIES } from "../shared/notices.js";
import type { LangCode } from "../shared/types.js";

const TOBACCO_OR_GAMBLING =
  /(?<![\p{L}\p{M}])(?:gh?utk?h?[ae]|paa?n(?:\s?masala)?|supa+ri|hoo?kk?ah?|हुक्का|पान|सुपारी|khaini|zarda|tamba[ck]*k?h?(?:u|oo)|tobacco|bee?di|biri|cigar\p{L}*|cig+ar\p{L}*|sig+ret\p{L}*|smok\p{L}*|vap(?:e|es|ing)|nicotine|jua+|jue|satt[ae]|gambl\p{L}*|bett?ing|casinos?|rummy|teen\s?patti|गुटख\p{M}*|मसाल\p{M}*|खैनी|ज़?र्दा|तंबाकू|तम्बाकू|बीड़ी|सिगरेट|जुआ|जुए|सट्ट[ाे])(?![\p{L}\p{M}])/iu;
/** Anything that can be risky to stop suddenly, or that could be such a thing under a general word. */
const MAY_BE_RISKY =
  /(?<![\p{L}\p{M}])(?:sha*ra+b\p{L}*|da+ru+|alcohol\p{L}*|liquor|booze|drunk|drinks?|drinking|drank|pegs?|beers?|whisk\p{L}*|vodka|rum|wine|gin|nash\p{L}*|drugs?|ganja|weed|joints?|hash\p{L}*|charas|bhaa?ng|afee?m|opium|cocaine|heroin|smack|chitta|brown\s?sugar|chillum|pills?|tablets?|capsules?|goli\p{L}*|dawa\p{L}*|medicines?|syrup|injections?|solution|whitener|alpra\p{L}*|trama\p{L}*|codeine|nitra\p{L}*|शराब\p{M}*|दारू|दारु|नश\p{M}*|नशेड़ी|ड्रग्स?|गांजा|गाँजा|चरस|भांग|भाँग|अफ़?ीम|हेरोइन|स्मैक|चिट्टा|चिलम|गोली|गोलियाँ|गोलियां|गोलियों|दवा\p{M}*|सिरप|इंजेक्शन|बीयर|व्हिस्की|पेग)(?![\p{L}\p{M}])/iu;

/** "Tambaku ka nasha" is about tobacco and nothing else. */
const ITS_NASHA = /(?<=(?:gh?utk?h?[ae]|tamba[ck]*k?h?(?:u|oo)|cig+ar\p{L}*|bee?di|khaini|गुटख\p{M}*|तंबाकू|तम्बाकू|सिगरेट|बीड़ी|खैनी)\s(?:ka|ke|ki|का|के|की)\s)(?:nash\p{L}*|नश\p{M}*)/giu;

/** False only when the words name tobacco or gambling and nothing else. When in doubt, the warning stays. */
export function warnOfStoppingAtOnce(message: string, before: readonly string[] = []): boolean {
  const said = message.normalize("NFC").replace(ITS_NASHA, "");
  return !TOBACCO_OR_GAMBLING.test(said) || MAY_BE_RISKY.test(said) || before.some((b) => MAY_BE_RISKY.test(b.normalize("NFC")));
}

const HELPER = /\b(?:doctors?|de-?\s?addiction)\b|डॉक्टर|डाक्टर|नशा\s*-?\s*मुक्ति/iu;
const NOT_ADVICE = /\?|\b(?:no|not|never|without|nahi+n?|nhi+n?|bina|mat|n['’]t)\b|n['’]t\b|नहीं|बिना|मत(?![\p{L}\p{M}])/iu;

/** True when a sentence of the answer sends the reader to a doctor. A question, or a sentence with a "not" in it, does not count. */
export function namesADoctor(answer: readonly string[]): boolean {
  return answer.some((text) => (text.match(/[^.!?।]+[.!?।]*/gu) ?? []).some((s) => HELPER.test(s) && !NOT_ADVICE.test(s)));
}

/** What code adds under the answer, or null when the answer has said all of it. */
export function doctorLine(lang: LangCode, message: string, before: readonly string[], answer: readonly string[]): string | null {
  const parts = [
    ...(namesADoctor(answer) ? [] : [FIXED_REPLIES.ask_a_doctor[lang]]),
    ...(warnOfStoppingAtOnce(message, before) ? [FIXED_REPLIES.not_all_at_once[lang]] : []),
  ];
  return parts.length > 0 ? parts.join(" ") : null;
}
