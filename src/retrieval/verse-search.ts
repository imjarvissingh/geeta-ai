import { feelingVerse } from "./feelings.js";
// Geeta AI — Verse Browser search: a named verse, then words, then topic names in Hindi and Hinglish. No AI call.
import type { CorpusRepository } from "../data/corpus-repo.js";
import { parseVerseReference } from "../shared/references.js";
import type { NumberingScheme, VerseBundle } from "../shared/types.js";

export interface VerseSearchHit {
  verse_id: string;
  ref: string;
  scheme: NumberingScheme;
  speaker?: string | null;
  snippet: string;
  attribution: string;
}

function toHit(b: VerseBundle): VerseSearchHit | null {
  const passage = b.translations[0] ?? b.sanskrit;
  if (!passage) return null;
  const text = passage.text;
  return {
    verse_id: b.verse_id,
    ref: b.ref,
    scheme: b.scheme,
    speaker: b.speaker,
    snippet: text.length > 220 ? text.slice(0, 217) + "..." : text,
    attribution: passage.attribution,
  };
}

const present = <T>(v: T | null): v is T => v !== null;

export async function searchVerses(corpus: CorpusRepository, q: string, limit: number): Promise<VerseSearchHit[]> {
  const ref = parseVerseReference(q);
  if (ref.kind === "exact") {
    const found = await corpus.resolveVerse(ref.chapter, ref.verse, ref.editionHint);
    // A number that does not exist finds nothing. Its digits would match other verses, which looks like an answer.
    return found ? [found.primary, ...found.alternatives].map(toHit).filter(present).slice(0, limit) : [];
  }

  // A verse can match in several texts. Its best match comes first and stands for the verse.
  const seen = new Set<string>();
  const hits = (await corpus.searchFts(q, 20, "or")).filter((h) => !seen.has(h.verse_id) && seen.add(h.verse_id));
  const suggestion = feelingVerse(q);
  const bundle = suggestion && await corpus.loadBundle(suggestion);
  const first = bundle && toHit(bundle);
  if (first) return [first, ...hits.filter(h => h.verse_id !== first.verse_id)].slice(0, limit);
  if (hits.length > 0) return hits.slice(0, limit);

  // The verses are stored in English and Sanskrit, so "krodh" and "गुस्सा" are found through the topic list.
  const byTopic = (await corpus.expandByConcepts(q)).slice(0, limit);
  const bundles = await Promise.all(byTopic.map((t) => corpus.loadBundle(t.verse_id)));
  return bundles.filter(present).map(toHit).filter(present);
}
