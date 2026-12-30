// Geeta AI — Fixed Krishna-voice drafts for the mock provider. Test text, never sent by the live model.
import type { DraftSegment, LangCode, VerseBundle } from "../shared/types.js";
import { readKrishnaReply } from "./prompt.js";

const OPENING: Record<LangCode, string> = { en: "A fair question to ask yourself.", hi: "यह सवाल पूछने लायक़ है।", hinglish: "Ye sawaal poochne layak hai." };
const STEP: Record<LangCode, string> = {
  en: "You could start with the smallest part of it today.",
  hi: "चाहो तो आज इसके सबसे छोटे हिस्से से शुरू करो।",
  hinglish: "Chaho to aaj iske sabse chhote hisse se shuru karo.",
};

export function mockKrishnaSegments(lang: LangCode, bundles: VerseBundle[], lines: string[]): DraftSegment[] {
  return lines.length ? readKrishnaReply({ line: 1, opening: OPENING[lang], step: STEP[lang] }, { lang, bundles, lines }) : [];
}
