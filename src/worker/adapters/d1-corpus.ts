import type { Lang } from "../../contracts/api.ts";
import type {
  Candidate,
  CorpusRepository,
  EvidenceBundle,
  GraphRetriever,
  LexicalRetriever,
  PassageKind,
  Ranked,
} from "../ports.ts";

const marks = (n: number) => Array(n).fill("?").join();

/** docs/DATA_MODEL.md "Search". The limit applies inside the full-text query, before any join. */
export const LEXICAL_SQL = `SELECT c.id AS chunkId, v.id AS verseId, v.seq AS seq, f.score AS score
FROM (SELECT rowid AS r, rank AS score FROM chunks_fts WHERE chunks_fts MATCH ?1 ORDER BY rank LIMIT ?2) f
CROSS JOIN retrieval_chunks c ON c.rowid = f.r
CROSS JOIN passage_verses pv ON pv.passage_id = c.passage_id
CROSS JOIN verses v ON v.id = pv.verse_id
ORDER BY f.score, v.seq, c.id`;
export const RESOLVE_SQL = `SELECT m.verse_id AS verseId, m.edition_id AS editionId
FROM edition_verse_mappings m WHERE m.chapter = ?1 AND m.verse_no = ?2 ORDER BY m.edition_id, m.part`;

/** All corpus SQL. Every statement is a SELECT; a test scans this directory for anything else. */
export function d1Corpus(db: D1Database, defaultEdition: string): CorpusRepository & LexicalRetriever & GraphRetriever {
  const all = async <T>(sql: string, ...args: unknown[]) =>
    (
      await db
        .prepare(sql)
        .bind(...args)
        .all<T>()
    ).results;
  const ranked = (rows: Omit<Candidate, "rank">[]): Candidate[] => rows.map((r, i) => ({ ...r, rank: i + 1 }));

  return {
    async meta() {
      const [row] = await all<{ corpus_version: string; embedding_version: string }>(
        "SELECT corpus_version, embedding_version FROM corpus_meta WHERE id = 1",
      );
      return row ? { corpusVersion: row.corpus_version, embeddingVersion: row.embedding_version } : null;
    },

    async resolveReference({ chapter, verse }, editionId) {
      let number = verse;
      if (number === "last") {
        const [row] = await all<{ n: number | null }>(
          "SELECT MAX(verse_no) AS n FROM edition_verse_mappings WHERE edition_id = ?1 AND chapter = ?2",
          editionId ?? defaultEdition,
          chapter,
        );
        if (!row?.n) return null;
        number = row.n;
      }
      const rows = (await all<{ verseId: string; editionId: string }>(RESOLVE_SQL, chapter, number)).filter(
        (r) => !editionId || r.editionId === editionId,
      );
      const primary = (rows.find((r) => r.editionId === defaultEdition) ?? rows[0])?.verseId;
      if (!primary) return null;
      return { primary, alternatives: [...new Set(rows.map((r) => r.verseId))].filter((id) => id !== primary) };
    },

    async loadBundles(verseIds, lang) {
      if (!verseIds.length) return [];
      type P = EvidenceBundle["passages"][number] & { verseId: string; editionId: string };
      type L = EvidenceBundle["labels"][number] & { verseId: string };
      const m = marks(verseIds.length);
      const [passages, labels] = await Promise.all([
        all<P>(
          `SELECT pv.verse_id AS verseId, p.id, p.kind, p.lang, p.text, s.attribution, e.tradition, p.edition_id AS editionId
           FROM passage_verses pv JOIN passages p ON p.id = pv.passage_id JOIN editions e ON e.id = p.edition_id
           JOIN sources s ON s.id = e.source_id WHERE pv.verse_id IN (${m}) ORDER BY p.edition_id, p.id`,
          ...verseIds,
        ),
        all<L>(
          `SELECT m.verse_id AS verseId, m.edition_id AS editionId, e.numbering_scheme AS scheme,
           m.chapter || '.' || m.verse_no || m.part AS ref FROM edition_verse_mappings m
           JOIN editions e ON e.id = m.edition_id WHERE m.verse_id IN (${m}) ORDER BY m.edition_id, m.part`,
          ...verseIds,
        ),
      ]);
      return verseIds.flatMap((verseId) => {
        const own = passages.filter((p) => p.verseId === verseId);
        const chosen = choose(own, lang, defaultEdition);
        const names = labels.filter((l) => l.verseId === verseId);
        // A verse without a label or a translation is incomplete evidence and is not shown.
        if (!names.length || !chosen.some((p) => p.kind === "translation")) return [];
        return [
          {
            verseId,
            labels: names.map(({ editionId, scheme, ref }) => ({ editionId, scheme, ref })),
            passages: chosen.map(({ id, kind, lang, text, attribution, tradition }) => ({
              id,
              kind,
              lang,
              text,
              attribution,
              tradition,
            })),
          },
        ];
      });
    },

    async hasSource(name) {
      const rows = await all(
        "SELECT 1 FROM editions WHERE tradition = ?1 OR lower(author) = ?1 OR lower(translator) = ?1 LIMIT 1",
        name,
      );
      return rows.length > 0;
    },

    async locate(chunks: Ranked[]) {
      if (!chunks.length) return [];
      const rows = await all<{ chunkId: string; verseId: string; seq: number }>(
        `SELECT c.id AS chunkId, v.id AS verseId, v.seq FROM retrieval_chunks c
         JOIN passage_verses pv ON pv.passage_id = c.passage_id JOIN verses v ON v.id = pv.verse_id
         WHERE c.id IN (${marks(chunks.length)}) ORDER BY v.seq`,
        ...chunks.map((c) => c.chunkId),
      );
      return chunks.flatMap((c) => rows.filter((r) => r.chunkId === c.chunkId).map((r) => ({ ...c, ...r })));
    },

    async search(query, limit) {
      return query ? ranked(await all<Omit<Candidate, "rank">>(LEXICAL_SQL, query, limit)) : [];
    },

    async match(input) {
      const list = [...new Set(input)].slice(0, 40);
      if (!list.length) return [];
      const rows = await all<{ id: string }>(
        `WITH hit AS (SELECT DISTINCT concept_id AS id FROM concept_aliases WHERE alias_norm IN (${marks(list.length)}))
         SELECT c.id FROM hit JOIN concepts c ON c.id = hit.id WHERE c.kind = 'concept'
         UNION SELECT s.concept_id FROM hit JOIN situation_concept_edges s ON s.situation_id = hit.id ORDER BY 1`,
        ...list,
      );
      return rows.map((r) => r.id);
    },

    async expand({ conceptIds, excludeVerseIds, limit }) {
      if (!conceptIds.length) return [];
      const rows = await all<{ verseId: string; seq: number; weight: number }>(
        `SELECT e.verse_id AS verseId, v.seq, MAX(e.weight) AS weight FROM verse_concept_edges e
         JOIN verses v ON v.id = e.verse_id WHERE e.concept_id IN (${marks(conceptIds.length)})
         GROUP BY e.verse_id ORDER BY weight DESC, v.seq LIMIT ?`,
        ...conceptIds,
        limit + excludeVerseIds.length,
      );
      return rows.filter((r) => !excludeVerseIds.includes(r.verseId)).slice(0, limit);
    },
  };
}

const ORDER: PassageKind[] = ["sanskrit", "transliteration", "translation", "commentary"];
/** One Sanskrit, one transliteration, one translation in the reader's language, one commentary per tradition. */
function choose<P extends { kind: PassageKind; lang: string; editionId: string; tradition: string | null }>(
  all: P[],
  lang: Lang,
  defaultEdition: string,
): P[] {
  const want = lang === "hi" ? "hi" : "en";
  const score = (p: P) => (p.lang === want ? 2 : 0) + (p.editionId === defaultEdition ? 1 : 0);
  const seen = new Set<string>();
  return [...all]
    .sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || score(b) - score(a))
    .filter((p) => {
      const slot = p.kind === "commentary" ? `commentary:${p.tradition}` : p.kind;
      return !seen.has(slot) && seen.add(slot);
    });
}
