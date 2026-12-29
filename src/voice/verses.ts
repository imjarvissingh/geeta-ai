// Geeta AI — Which verses the Krishna voice may speak from (docs/KRISHNA_VOICE.md, ADR-024)
import { quoteNoteFor } from "../shared/quoted-speech.js";
import type { VerseBundle } from "../shared/types.js";

export type VerseSetAside = "quoting_others" | "war" | "caste" | "condemnation" | "death" | "surrender";

function verses(chapter: number, ...list: (number | [number, number])[]): string[] {
  return list.flatMap((v) =>
    typeof v === "number" ? [v] : Array.from({ length: v[1] - v[0] + 1 }, (_, i) => v[0] + i)
  ).map((n) => `${chapter}.${n}`);
}

/**
 * Verses with speaker "Krishna" that the voice does not offer as personal advice.
 * They stay browsable, and a direct question about one is answered by the plain guide.
 * The selection is editorial and waits for the scripture review.
 */
const SET_ASIDE: Record<Exclude<VerseSetAside, "quoting_others">, string[]> = {
  // Spoken to a soldier before a battle.
  war: [
    ...verses(2, 2, 3, 18, 19, 21, [31, 38]), ...verses(3, 30), ...verses(8, 7),
    ...verses(11, [32, 34]), ...verses(18, 17, 59),
  ],
  // Birth, caste and inherited duty.
  caste: [...verses(3, 24, 35), ...verses(4, 13), ...verses(5, 18), ...verses(9, 32, 33), ...verses(18, [41, 48])],
  // Describes or threatens people he condemns.
  condemnation: [
    ...verses(2, 43), ...verses(3, 32), ...verses(7, 15), ...verses(9, 11, 12),
    ...verses(16, 7, [9, 12], [16, 20]), ...verses(18, 58, 67),
  ],
  // Leaving the body. Not something to hear from this voice unprompted.
  death: [...verses(2, 13, 20, 22), ...verses(8, 5, 6, 10, 12, 13)],
  // "Come to Me alone." A program must not say this about itself.
  surrender: [...verses(9, 26, 27, 34), ...verses(12, 8), ...verses(18, 65, 66)],
};

const SET_ASIDE_BY_REF = new Map<string, VerseSetAside>(
  Object.entries(SET_ASIDE).flatMap(([why, refs]) => refs.map((r) => [r, why as VerseSetAside] as const))
);

export function verseSetAside(b: Pick<VerseBundle, "chapter" | "verse_no">): VerseSetAside | null {
  const id = `BG-${String(b.chapter).padStart(2, "0")}-${String(b.verse_no).padStart(2, "0")}`;
  // He repeats a view he does not hold, or another speaker's words. The verse card says so too.
  if (quoteNoteFor(id)) return "quoting_others";
  return SET_ASIDE_BY_REF.get(`${b.chapter}.${b.verse_no}`) ?? null;
}

/** A verse the Krishna voice may rest an answer on. */
export function isVoiceVerse(b: VerseBundle): boolean {
  return b.speaker === "Krishna" && b.translations.length > 0 && verseSetAside(b) === null;
}
