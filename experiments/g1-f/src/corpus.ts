// DISPOSABLE G1-F experiment code. Read side of the corpus schema in DATA_MODEL.
import type { Bundle, Candidate, Ref } from "./domain.ts";

export interface Trace {
  rowsRead: number;
  queries: number;
}
const DEFAULT_EDITION = "ed-en-1";

export function corpus(db: D1Database, trace: Trace) {
  const all = async <T>(sql: string, ...args: unknown[]) => {
    const r = await db
      .prepare(sql)
      .bind(...args)
      .all<T>();
    trace.rowsRead += r.meta.rows_read;
    trace.queries++;
    return r.results;
  };
  return {
    version: async () =>
      (await all<{ corpus_version: string; embedding_version: string }>("SELECT * FROM corpus_meta WHERE id=1"))[0],

    /** DATA_MODEL "Resolution of a reference", steps 1 to 6. */
    async resolve({ chapter, verse }: Ref, edition?: string) {
      const rows = await all<{ verse_id: string; edition_id: string; scheme: string }>(SQL.resolve, chapter, verse);
      const pool = edition ? rows.filter((r) => r.edition_id === edition) : rows;
      const primary = pool.find((r) => r.edition_id === (edition ?? DEFAULT_EDITION)) ?? pool[0];
      if (!primary) return null;
      const alternatives = [
        ...new Map(pool.filter((r) => r.verse_id !== primary.verse_id).map((r) => [r.verse_id, r])).values(),
      ];
      return { primary, alternatives };
    },

    lexical: (query: string, sql: string = SQL.lexicalFixed) =>
      query ? all<Candidate & { chunkId: string }>(sql, query) : Promise.resolve([]),

    concepts: (words: string[]) =>
      words.length
        ? all<{ concept_id: string }>(
            `SELECT DISTINCT concept_id FROM concept_aliases WHERE alias_norm IN (${words.map(() => "?").join()})`,
            ...words,
          )
        : Promise.resolve([]),

    expand: (conceptIds: string[]) =>
      conceptIds.length
        ? all<Candidate & { weight: number }>(SQL.expand(conceptIds.length), ...conceptIds)
        : Promise.resolve([]),

    async bundles(verseIds: string[]): Promise<Bundle[]> {
      if (!verseIds.length) return [];
      const marks = verseIds.map(() => "?").join();
      const passages = await all<Bundle["passages"][number] & { verse_id: string }>(SQL.passages(marks), ...verseIds);
      const labels = await all<{ verse_id: string; editionId: string; scheme: string; ref: string }>(
        SQL.labels(marks),
        ...verseIds,
      );
      return verseIds
        .map((verseId) => ({
          verseId,
          labels: labels.filter((l) => l.verse_id === verseId).map(({ verse_id: _, ...l }) => l),
          passages: passages.filter((p) => p.verse_id === verseId).map(({ verse_id: _, ...p }) => p),
        }))
        .filter((b) => b.labels.length && b.passages.some((p) => p.kind === "translation")); // incomplete evidence is dropped
    },
  };
}

export const SQL = {
  resolve: `SELECT m.verse_id, m.edition_id, e.numbering_scheme AS scheme FROM edition_verse_mappings m
    JOIN editions e ON e.id = m.edition_id WHERE m.chapter = ? AND m.verse_no = ? ORDER BY m.edition_id`,
  /** Literal reading: rank with ties by verse seq, so every match is joined before the limit applies. */
  lexicalSpec: `SELECT c.id AS chunkId, v.id AS verseId, v.seq FROM chunks_fts f
    JOIN retrieval_chunks c ON c.rowid = f.rowid JOIN passage_verses pv ON pv.passage_id = c.passage_id
    JOIN verses v ON v.id = pv.verse_id WHERE chunks_fts MATCH ? ORDER BY bm25(chunks_fts), v.seq LIMIT 20`,
  /** Proposed: limit inside FTS5 first, then join only the 20 survivors. */
  lexicalFixed: `SELECT c.id AS chunkId, v.id AS verseId, v.seq FROM
    (SELECT rowid AS r, rank AS score FROM chunks_fts WHERE chunks_fts MATCH ? ORDER BY rank LIMIT 20) f
    CROSS JOIN retrieval_chunks c ON c.rowid = f.r CROSS JOIN passage_verses pv ON pv.passage_id = c.passage_id
    CROSS JOIN verses v ON v.id = pv.verse_id ORDER BY f.score, v.seq`,
  /** Depth 1 from matched concepts, at most 5 new verses. */
  expand: (n: number) => `SELECT e.verse_id AS verseId, v.seq, MAX(e.weight) AS weight FROM verse_concept_edges e
    JOIN verses v ON v.id = e.verse_id WHERE e.concept_id IN (${Array(n).fill("?").join()})
    GROUP BY e.verse_id ORDER BY weight DESC, v.seq LIMIT 5`,
  passages: (marks: string) => `SELECT pv.verse_id, p.id, p.kind, p.lang, p.text, s.attribution, e.tradition
    FROM passage_verses pv JOIN passages p ON p.id = pv.passage_id JOIN editions e ON e.id = p.edition_id
    JOIN sources s ON s.id = e.source_id WHERE pv.verse_id IN (${marks})`,
  labels: (marks: string) => `SELECT m.verse_id, m.edition_id AS editionId, e.numbering_scheme AS scheme,
    m.chapter || '.' || m.verse_no || m.part AS ref FROM edition_verse_mappings m JOIN editions e ON e.id = m.edition_id
    WHERE m.verse_id IN (${marks})`,
};
