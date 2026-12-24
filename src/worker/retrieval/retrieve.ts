import type { Lang, VerseBundle } from "../../contracts/api.ts";
import { LIMITS } from "../../contracts/limits.ts";
import { words } from "../language.ts";
import type { Candidate, CorpusRepository, EvidenceBundle, GraphRetriever, LexicalRetriever } from "../ports.ts";
import { byRank, diverse, ftsQuery, fuse } from "./search.ts";

export type Corpus = CorpusRepository & LexicalRetriever & GraphRetriever;
const CANDIDATES = 20;
const MAX_EXPANDED = 5;

/** docs/KNOWLEDGE_GRAPH.md pipeline. `semantic` resolves to null when that signal is unavailable. */
export async function retrieve(
  corpus: Corpus,
  message: string,
  lang: Lang,
  first: string[],
  semantic: Promise<Candidate[] | null>,
): Promise<{ bundles: EvidenceBundle[]; lexicalOnly: boolean }> {
  const [lexical, vector, conceptIds] = await Promise.all([
    corpus.search(ftsQuery(message), CANDIDATES),
    semantic,
    corpus.match(words(message)),
  ]);
  const direct = fuse([lexical, vector ?? []]);
  const extra = await corpus.expand({
    conceptIds,
    excludeVerseIds: direct.map((d) => d.verseId),
    limit: MAX_EXPANDED,
  });
  const ranked = [...direct, ...extra.map((e) => ({ ...e, score: e.weight / 80, signals: 0 }))].sort(byRank);
  const ids = [...new Set([...first, ...diverse(ranked, LIMITS.bundles).map((r) => r.verseId)])];
  return { bundles: await corpus.loadBundles(ids.slice(0, LIMITS.bundles), lang), lexicalOnly: vector === null };
}

/** The label to print: the one the reader asked for if this verse has it, otherwise the default edition's. */
export function toVerse(b: EvidenceBundle, defaultEdition: string, asked?: string): VerseBundle {
  const own = b.labels.filter((l) => l.ref === asked);
  const pool = own.length ? own : b.labels;
  const label = pool.find((l) => l.editionId === defaultEdition) ?? pool[0];
  if (!label) throw new Error("VERSE_WITHOUT_LABEL");
  const also = new Map(
    b.labels.filter((l) => l.scheme !== label.scheme && l.ref !== label.ref).map((l) => [l.scheme, l]),
  );
  return {
    verse_id: b.verseId,
    ref: label.ref,
    scheme: label.scheme,
    also: [...also.values()].map(({ ref, scheme }) => ({ ref, scheme })),
    passages: b.passages,
  };
}
