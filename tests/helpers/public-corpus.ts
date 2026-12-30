// The published text (tests/support/public-corpus.ts) with the live topic links.
import type { CorpusRepository } from "../../src/data/corpus-repo.js";
import type { VerseBundle } from "../../src/shared/types.js";
import { buildPublicCorpus as build, verses } from "../support/public-corpus.js";

export const PUBLIC_VERSES = verses;

export function verse(ref: string): VerseBundle {
  const v = PUBLIC_VERSES.find((b) => b.ref === ref);
  if (!v) throw new Error(`No verse ${ref}`);
  return v;
}

/** Same links as scripts/ingest-public-domain.ts. */
const TOPIC_VERSES: [string, string[]][] = [
  ["concept:karma_yoga", ["2.47", "2.48", "3.19", "3.27", "18.78"]],
  ["concept:krodha", ["2.62", "2.63", "16.21"]],
  ["concept:self_upliftment", ["6.5", "6.6", "6.35"]],
  ["concept:bhakti", ["12.13", "12.14", "9.22", "18.66"]],
  ["concept:atma", ["2.20", "2.16", "15.7"]],
  ["concept:dharma_ethics", ["4.7", "4.8", "4.13", "18.47"]],
  ["concept:sanyasa", ["18.66", "5.2", "18.2"]],
];

export const buildPublicCorpus = (): Promise<CorpusRepository> =>
  build(
    TOPIC_VERSES.flatMap(([concept_id, refs]) =>
      refs.map((r, i) => ({ concept_id, verse_id: verse(r).verse_id, weight: 1 - i * 0.05, evidence_passage_id: verse(r).translations[0]!.id, reviewed_by: "test" }))
    )
  );
