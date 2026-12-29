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
