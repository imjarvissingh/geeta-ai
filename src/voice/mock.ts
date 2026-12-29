// Geeta AI — Fixed Krishna-voice drafts for the mock provider. Test text, never sent by the live model.
import type { DraftSegment, LangCode, VerseBundle } from "../shared/types.js";
import { isVoiceVerse } from "./verses.js";

const EXPLANATION: Record<LangCode, string> = {
  en: "This is heavy to carry, my friend. What I told Arjuna stands here too: give yourself to the work, and loosen your grip on what it brings.",
  hi: "यह बोझ भारी लगता है, मित्र। अर्जुन से मैंने यही कहा था: अपना काम पूरे मन से करो, और उसके फल पर पकड़ ढीली रखो।",
  hinglish: "Ye bojh bhaari lagta hai, mitra. Arjun se maine yahi kaha tha: apna kaam poore mann se karo, aur uske phal par pakad dheeli rakho.",
};
const REFLECTION: Record<LangCode, string> = {
  en: "What is one part of this that is in your hands today?",
  hi: "आज इसमें से कौन-सी एक बात तुम्हारे हाथ में है?",
  hinglish: "Aaj isme se kaun si ek baat tumhare haath me hai?",
};

export function mockKrishnaSegments(lang: LangCode, bundles: VerseBundle[]): DraftSegment[] {
  const id = bundles.find(isVoiceVerse)?.translations[0]?.id;
  if (!id) return [];
  return [
    {
      segment_id: "seg-1", kind: "explanation", basis: "scripture", text: EXPLANATION[lang],
      claims: [{ statement: EXPLANATION[lang], passage_ids: [id] }], passage_ids: [id], lang,
    },
    { segment_id: "seg-2", kind: "reflection", basis: "none", text: REFLECTION[lang], claims: [], passage_ids: [], lang },
  ];
}
