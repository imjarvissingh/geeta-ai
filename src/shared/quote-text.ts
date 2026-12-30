// Geeta AI — Comparing quoted words with stored text

/**
 * Stored passages carry zero-width marks and stray breaks inside words ("sub ​ dued"), and a quotation often ends in its
 * own comma or full stop. Compare without spacing, case or closing punctuation; every letter still has to match.
 */
export function quoteKey(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\s\u200b-\u200d\ufeff]+/g, "")
    .replace(/[‘’]/g, "'")
    .replace(/[.,;:!?।॥]+$/u, "");
}

/** "You could say ..." or "chaho to bol do ...", and never "I said" or "the verse says". */
const OFFERS_WORDS =
  /\b(?:you\s+(?:could|can|might)|if\s+you\s+like|perhaps|chaho|sakte|sakti)\b[^.!?]*\b(?:say|tell|talk|ask|write|send|bol\w*|keh\w*|kah\w*|pooch\w*|likh\w*|bata\w*)\b|(?:चाहो|सकते|सकती)[^।?!]*(?:कह|बोल|पूछ|लिख|बता)/iu;
const SOMEONE_ELSE_SPEAKS = /\b(?:i\s+(?:said|told|say)|krishna|arjuna?|gita|verse|shlok\w*|maine|main)\b|मैंने|कृष्ण|अर्जुन|गीता|श्लोक/iu;

/** Is the quotation that starts at `at` something the reader is offered to say, and not a quoted source? */
export function isOfferedToSay(text: string, at: number, length: number): boolean {
  const before = text.slice(0, at).split(/[.!?।]\s+/).at(-1)!;
  const after = text.slice(at + length).split(/[.!?।]/)[0]!;
  const around = `${before} ${after}`;
  return OFFERS_WORDS.test(around) && !SOMEONE_ELSE_SPEAKS.test(around);
}
