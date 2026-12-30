// Geeta AI — Read-Only Corpus Repository (DATA_MODEL.md, FEAF-001..005)
// INVARIANT: This module MUST NEVER contain INSERT, UPDATE, or DELETE statements.
import type { SqlDatabase } from "./sqlite-adapter.js";
import type {
  ConceptNode,
  NumberingScheme,
  PassageRecord,
  ReferenceAmbiguity,
  VerseBundle,
} from "../shared/types.js";
import { buildSafeFtsQuery, normalizeForSearch } from "../shared/language.js";

export interface CorpusMeta {
  corpus_version: string;
  schema_version: number;
  embedding_version: string;
  manifest_sha256: string;
  built_at: string;
}

export interface VerseResolution {
  primary: VerseBundle;
  alternatives: VerseBundle[];
  ambiguity?: ReferenceAmbiguity;
}

export interface FtsSearchHit {
  chunk_id: string;
  passage_id: string;
  verse_id: string;
  ref: string;
  scheme: NumberingScheme;
  speaker: string | null;
  snippet: string;
  attribution: string;
  score: number;
  rowid: number;
}

export interface ChunkRow {
  rowid: number;
  id: string;
  passage_id: string;
  search_text: string;
  kind: string;
  lang: string;
}

interface MappingRow {
  edition_id: string;
  chapter: number;
  verse_no: number;
  part: string;
  verse_id: string;
  numbering_scheme: NumberingScheme;
  edition_title: string;
}

interface PassageJoinRow {
  id: string;
  edition_id: string;
  edition_title: string;
  author: string;
  translator: string | null;
  tradition: string | null;
  published_year: number;
  numbering_scheme: NumberingScheme;
  source_id: string;
  attribution: string;
  kind: "sanskrit" | "transliteration" | "translation" | "commentary";
  lang: string;
  text: string;
  text_sha256: string;
  reviewed_by: string;
}

type VerseRow = { id: string; chapter: number; seq: number; speaker: string | null; variant_note: string | null };
type VerseLabel = { chapter: number; verse_no: number; numbering_scheme: NumberingScheme };

function assembleBundle(
  verse: VerseRow,
  mapping: VerseLabel | null | undefined,
  passages: PassageJoinRow[],
  opts?: { requestedRef?: string; traditionFilter?: string }
): VerseBundle {
  let sanskrit: PassageRecord | undefined;
  let transliteration: PassageRecord | undefined;
  const translations: PassageRecord[] = [];
  const commentaries: PassageRecord[] = [];

  for (const p of passages) {
    if (p.kind === "sanskrit" && !sanskrit) sanskrit = p;
    else if (p.kind === "transliteration" && !transliteration) transliteration = p;
    else if (p.kind === "translation") translations.push(p);
    else if (p.kind === "commentary") {
      if (!opts?.traditionFilter || (p.tradition && p.tradition.toLowerCase().includes(opts.traditionFilter.toLowerCase()))) {
        commentaries.push(p);
      }
    }
  }

  const chapter = mapping?.chapter ?? verse.chapter;
  const verseNo = mapping?.verse_no ?? 1;
  const scheme = mapping?.numbering_scheme ?? "ch13-34";

  return {
    verse_id: verse.id,
    chapter,
    verse_no: verseNo,
    ref: opts?.requestedRef ?? `${chapter}.${verseNo}`,
    scheme,
    speaker: verse.speaker,
    variant_note: verse.variant_note,
    sanskrit,
    transliteration,
    translations,
    commentaries,
  };
}

export class CorpusRepository {
  constructor(private readonly db: SqlDatabase) {}

  async getMeta(): Promise<CorpusMeta | null> {
    return this.db.first<CorpusMeta>(
      "SELECT corpus_version, schema_version, embedding_version, manifest_sha256, built_at FROM corpus_meta WHERE id = 1"
    );
  }

  /**
   * Comparing integrity check (FEAF-005 / DATA_MODEL.md):
   * Verifies corpus_meta exists, every source is APPROVED_FOR_INGESTION, and chunks_fts matches retrieval_chunks.
   */
  async verifyIntegrity(): Promise<{ ok: boolean; reason?: string }> {
    const meta = await this.getMeta();
    if (!meta) return { ok: false, reason: "Missing corpus_meta row" };

    const badSource = await this.db.first<{ cnt: number }>(
      "SELECT COUNT(*) AS cnt FROM sources WHERE rights_status <> 'APPROVED_FOR_INGESTION'"
    );
    if ((badSource?.cnt ?? 0) > 0) {
      return { ok: false, reason: "Unapproved source rights_status detected" };
    }

    // Compare retrieval_chunks row count with FTS5 index row count & content checksum
    const chunkCount = await this.db.first<{ cnt: number }>("SELECT COUNT(*) AS cnt FROM retrieval_chunks");
    // Counting chunks_fts itself reads retrieval_chunks, so an emptied index would still look full. This table is the index's own.
    const ftsCount = await this.db.first<{ cnt: number }>("SELECT COUNT(*) AS cnt FROM chunks_fts_docsize");
    if ((chunkCount?.cnt ?? -1) !== (ftsCount?.cnt ?? -2)) {
      return { ok: false, reason: "FTS5 row count diverges from retrieval_chunks" };
    }

    // Sample-free full row comparison between retrieval_chunks and chunks_fts
    const mismatch = await this.db.first<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt
       FROM retrieval_chunks rc
       LEFT JOIN chunks_fts f ON f.rowid = rc.rowid
       WHERE f.rowid IS NULL OR f.search_text <> rc.search_text`
    );
    if ((mismatch?.cnt ?? 0) > 0) {
      return { ok: false, reason: "Tampered or out-of-sync FTS5 row detected" };
    }

    return { ok: true };
  }

  async hasEdition(id: string): Promise<boolean> {
    return (await this.db.first("SELECT 1 AS found FROM editions WHERE id = ?", [id])) !== null;
  }

  async resolveVerse(
    chapter: number,
    verseNo: number,
    editionHint?: string
  ): Promise<VerseResolution | null> {
    const rows = await this.db.all<MappingRow>(
      `SELECT m.edition_id, m.chapter, m.verse_no, m.part, m.verse_id,
              e.numbering_scheme, e.title AS edition_title
       FROM edition_verse_mappings m
       JOIN editions e ON e.id = m.edition_id
       WHERE m.chapter = ? AND m.verse_no = ?
       ORDER BY
         CASE WHEN e.id = ? THEN 0 ELSE 1 END,
         CASE WHEN e.numbering_scheme = 'ch13-34' THEN 0 ELSE 1 END,
         m.verse_id ASC`,
      [chapter, verseNo, editionHint ?? ""]
    );

    if (rows.length === 0) return null;

    // Group distinct verse_ids preserving priority order
    const distinctByVerse = new Map<string, MappingRow>();
    for (const r of rows) {
      if (!distinctByVerse.has(r.verse_id)) {
        distinctByVerse.set(r.verse_id, r);
      }
    }

    const ordered = [...distinctByVerse.values()];
    const primaryRow = ordered[0]!;
    const primaryBundle = await this.loadBundle(primaryRow.verse_id, {
      preferredScheme: primaryRow.numbering_scheme,
      requestedRef: `${chapter}.${verseNo}`,
    });
    if (!primaryBundle) return null;

    const alternatives: VerseBundle[] = [];
    const altEntries: ReferenceAmbiguity["alternatives"] = [];

    for (let i = 1; i < ordered.length; i++) {
      const altRow = ordered[i]!;
      const altBundle = await this.loadBundle(altRow.verse_id, {
        preferredScheme: altRow.numbering_scheme,
        requestedRef: `${chapter}.${verseNo}`,
      });
      if (altBundle) {
        alternatives.push(altBundle);
        altEntries.push({
          ref: `${altRow.chapter}.${altRow.verse_no}`,
          scheme: altRow.numbering_scheme,
          verse_id: altRow.verse_id,
          note:
            chapter === 13 && verseNo === 1
              ? "In ch13-35 editions, 13.1 is Arjuna's opening question; ch13-34 begins with Krishna's reply as 13.1."
              : `In ${altRow.numbering_scheme} editions, ${chapter}.${verseNo} maps to a different verse.`,
        });
      }
    }

    // Also handle 13.35 (exists only in ch13-35, corresponds to 13.34 in ch13-34)
    if (chapter === 13 && verseNo === 35 && altEntries.length === 0) {
      const ch34Map = await this.db.first<MappingRow>(
        `SELECT m.edition_id, m.chapter, m.verse_no, m.part, m.verse_id,
                e.numbering_scheme, e.title AS edition_title
         FROM edition_verse_mappings m
         JOIN editions e ON e.id = m.edition_id
         WHERE m.verse_id = ? AND e.numbering_scheme = 'ch13-34'
         LIMIT 1`,
        [primaryRow.verse_id]
      );
      if (ch34Map) {
        altEntries.push({
          ref: `${ch34Map.chapter}.${ch34Map.verse_no}`,
          scheme: "ch13-34",
          verse_id: ch34Map.verse_id,
          note: "This verse is numbered 13.35 in ch13-35 editions and 13.34 in ch13-34 editions.",
        });
      }
    }

    const ambiguity: ReferenceAmbiguity | undefined =
      altEntries.length > 0
        ? {
            requested: `${chapter}.${verseNo}`,
            shown: {
              ref: primaryBundle.ref,
              scheme: primaryBundle.scheme,
              verse_id: primaryBundle.verse_id,
            },
            alternatives: altEntries,
          }
        : undefined;

    return { primary: primaryBundle, alternatives, ambiguity };
  }

  async loadBundle(
    verseId: string,
    opts?: { preferredScheme?: NumberingScheme; requestedRef?: string; traditionFilter?: string }
  ): Promise<VerseBundle | null> {
    const verse = await this.db.first<{
      id: string;
      chapter: number;
      seq: number;
      speaker: string | null;
      variant_note: string | null;
    }>("SELECT id, chapter, seq, speaker, variant_note FROM verses WHERE id = ?", [verseId]);

    if (!verse) return null;

    const mapping = await this.db.first<{
      chapter: number;
      verse_no: number;
      numbering_scheme: NumberingScheme;
    }>(
      `SELECT m.chapter, m.verse_no, e.numbering_scheme
       FROM edition_verse_mappings m
       JOIN editions e ON e.id = m.edition_id
       WHERE m.verse_id = ?
       ORDER BY CASE WHEN e.numbering_scheme = ? THEN 0 ELSE 1 END, m.verse_no ASC
       LIMIT 1`,
      [verseId, opts?.preferredScheme ?? "ch13-34"]
    );

    const passages = await this.db.all<PassageJoinRow>(
      `SELECT p.id, p.edition_id, e.title AS edition_title, e.author, e.translator, e.tradition,
              e.published_year, e.numbering_scheme, e.source_id, s.attribution,
              p.kind, p.lang, p.text, p.text_sha256, p.reviewed_by
       FROM passage_verses pv
       JOIN passages p ON p.id = pv.passage_id
       JOIN editions e ON e.id = p.edition_id
       JOIN sources s ON s.id = e.source_id
       WHERE pv.verse_id = ?
       ORDER BY p.kind ASC, p.id ASC`,
      [verseId]
    );
    return assembleBundle(verse, mapping, passages, opts);
  }

  /**
   * Parameterised FTS5 search with deterministic full-sort ordering (FEAF-002, EVAL-193, EVAL-194).
   * Negation tokens are preserved in the query. Ties in bm25 score break by rowid ASC (reading order).
   */
  async searchFts(rawQuery: string, limit = 10, mode: "and" | "or" = "or"): Promise<FtsSearchHit[]> {
    const { ftsQuery } = buildSafeFtsQuery(rawQuery, mode);
    if (!ftsQuery) return [];

    const clampedLimit = Math.max(1, Math.min(20, limit));

    const rows = await this.db.all<{
      rowid: number;
      chunk_id: string;
      passage_id: string;
      verse_id: string;
      chapter: number;
      verse_no: number;
      scheme: NumberingScheme;
      speaker: string | null;
      text: string;
      attribution: string;
      score: number;
    }>(
      `SELECT rc.rowid, rc.id AS chunk_id, rc.passage_id, pv.verse_id,
              m.chapter, m.verse_no, e.numbering_scheme AS scheme,
              v.speaker, p.text, s.attribution, bm25(chunks_fts) AS score
       FROM chunks_fts
       JOIN retrieval_chunks rc ON rc.rowid = chunks_fts.rowid
       JOIN passages p ON p.id = rc.passage_id
       JOIN editions e ON e.id = p.edition_id
       JOIN sources s ON s.id = e.source_id
       JOIN passage_verses pv ON pv.passage_id = p.id
       JOIN verses v ON v.id = pv.verse_id
       JOIN edition_verse_mappings m ON m.verse_id = pv.verse_id AND m.edition_id = p.edition_id
       WHERE chunks_fts MATCH ?
       ORDER BY score ASC, rc.rowid ASC
       LIMIT ?`,
      [ftsQuery, clampedLimit]
    );

    return rows.map((r) => ({
      chunk_id: r.chunk_id,
      passage_id: r.passage_id,
      verse_id: r.verse_id,
      ref: `${r.chapter}.${r.verse_no}`,
      scheme: r.scheme,
      speaker: r.speaker,
      snippet: r.text.length > 220 ? r.text.slice(0, 217) + "..." : r.text,
      attribution: r.attribution,
      score: r.score,
      rowid: r.rowid,
    }));
  }

  /**
   * Knowledge graph traversal: match normalized query tokens against concept_aliases,
   * expand situation_concept_edges -> verse_concept_edges.
   */
  async expandByConcepts(rawQuery: string): Promise<{ verse_id: string; weight: number; concept_id: string }[]> {
    const norm = normalizeForSearch(rawQuery);
    if (!norm) return [];
    const tokens = [...new Set(norm.split(" ").filter((t) => t.length >= 2))].slice(0, 16);
    if (tokens.length === 0) return [];

    const placeholders = tokens.map(() => "?").join(", ");
    const matched = await this.db.all<{ concept_id: string }>(
      `SELECT DISTINCT concept_id FROM concept_aliases WHERE alias_norm IN (${placeholders})`,
      tokens
    );
    if (matched.length === 0) return [];

    const conceptIds = new Set<string>(matched.map((m) => m.concept_id));
    const sitPlaceholders = [...conceptIds].map(() => "?").join(", ");
    const expanded = await this.db.all<{ concept_id: string }>(
      `SELECT DISTINCT concept_id FROM situation_concept_edges WHERE situation_id IN (${sitPlaceholders})`,
      [...conceptIds]
    );
    for (const e of expanded) conceptIds.add(e.concept_id);

    const allIds = [...conceptIds];
    const edgePlaceholders = allIds.map(() => "?").join(", ");
    return this.db.all<{ verse_id: string; weight: number; concept_id: string }>(
      `SELECT verse_id, MAX(weight) AS weight, MIN(concept_id) AS concept_id
       FROM verse_concept_edges
       WHERE concept_id IN (${edgePlaceholders})
       GROUP BY verse_id
       ORDER BY weight DESC, verse_id ASC`,
      allIds
    );
  }

  async getVerseIdsByPassageIds(passageIds: string[]): Promise<Map<string, string>> {
    const map = new Map<string, string>();
    if (passageIds.length === 0) return map;
    const placeholders = passageIds.map(() => "?").join(", ");
    const rows = await this.db.all<{ passage_id: string; verse_id: string }>(
      `SELECT passage_id, verse_id FROM passage_verses WHERE passage_id IN (${placeholders})`,
      passageIds
    );
    for (const r of rows) {
      if (!map.has(r.passage_id)) map.set(r.passage_id, r.verse_id);
    }
    return map;
  }

  async listChapters(): Promise<{ chapter: number; verse_count: number }[]> {
    return this.db.all<{ chapter: number; verse_count: number }>(
      `SELECT chapter, COUNT(*) AS verse_count
       FROM verses
       GROUP BY chapter
       ORDER BY chapter ASC`
    );
  }

  /** Three reads for the whole chapter. Reading verse by verse took three each, which is slow far from the database. */
  async listChapterVerses(chapter: number): Promise<VerseBundle[]> {
    const verses = await this.db.all<VerseRow>(
      "SELECT id, chapter, seq, speaker, variant_note FROM verses WHERE chapter = ? ORDER BY seq ASC",
      [chapter]
    );
    const mappings = await this.db.all<VerseLabel & { verse_id: string }>(
      `SELECT m.verse_id, m.chapter, m.verse_no, e.numbering_scheme
       FROM verses v
       JOIN edition_verse_mappings m ON m.verse_id = v.id
       JOIN editions e ON e.id = m.edition_id
       WHERE v.chapter = ?
       ORDER BY CASE WHEN e.numbering_scheme = 'ch13-34' THEN 0 ELSE 1 END, m.verse_no ASC`,
      [chapter]
    );
    const passages = await this.db.all<PassageJoinRow & { verse_id: string }>(
      `SELECT pv.verse_id, p.id, p.edition_id, e.title AS edition_title, e.author, e.translator, e.tradition,
              e.published_year, e.numbering_scheme, e.source_id, s.attribution,
              p.kind, p.lang, p.text, p.text_sha256, p.reviewed_by
       FROM verses v
       JOIN passage_verses pv ON pv.verse_id = v.id
       JOIN passages p ON p.id = pv.passage_id
       JOIN editions e ON e.id = p.edition_id
       JOIN sources s ON s.id = e.source_id
       WHERE v.chapter = ?
       ORDER BY p.kind ASC, p.id ASC`,
      [chapter]
    );
    const firstMapping = new Map<string, VerseLabel>();
    for (const m of mappings) if (!firstMapping.has(m.verse_id)) firstMapping.set(m.verse_id, m);
    const byVerse = new Map<string, PassageJoinRow[]>();
    for (const { verse_id, ...p } of passages) byVerse.set(verse_id, [...(byVerse.get(verse_id) ?? []), p]);
    return verses.map((v) => assembleBundle(v, firstMapping.get(v.id), byVerse.get(v.id) ?? []));
  }

  async listConcepts(): Promise<ConceptNode[]> {
    const concepts = await this.db.all<{
      id: string;
      kind: "concept" | "life_situation";
      label_en: string;
      label_hi: string | null;
    }>("SELECT id, kind, label_en, label_hi FROM concepts ORDER BY kind ASC, id ASC");

    const aliases = await this.db.all<{ concept_id: string; alias_norm: string }>(
      "SELECT concept_id, alias_norm FROM concept_aliases ORDER BY alias_norm ASC"
    );
    const edges = await this.db.all<{
      concept_id: string;
      verse_id: string;
      weight: number;
      chapter: number;
      verse_no: number;
    }>(
      `SELECT e.concept_id, e.verse_id, e.weight, MIN(m.chapter) AS chapter, MIN(m.verse_no) AS verse_no
       FROM verse_concept_edges e
       JOIN edition_verse_mappings m ON m.verse_id = e.verse_id
       GROUP BY e.concept_id, e.verse_id, e.weight
       ORDER BY e.weight DESC, e.verse_id ASC`
    );

    const aliasMap = new Map<string, string[]>();
    for (const a of aliases) {
      const arr = aliasMap.get(a.concept_id) ?? [];
      arr.push(a.alias_norm);
      aliasMap.set(a.concept_id, arr);
    }

    const edgeMap = new Map<string, { verse_id: string; ref: string; weight: number }[]>();
    for (const e of edges) {
      const arr = edgeMap.get(e.concept_id) ?? [];
      arr.push({ verse_id: e.verse_id, ref: `${e.chapter}.${e.verse_no}`, weight: e.weight });
      edgeMap.set(e.concept_id, arr);
    }

    return concepts.map((c) => ({
      ...c,
      aliases: aliasMap.get(c.id) ?? [],
      verses: edgeMap.get(c.id) ?? [],
    }));
  }

  async getAllChunks(): Promise<ChunkRow[]> {
    return this.db.all<ChunkRow>(
      `SELECT rc.rowid, rc.id, rc.passage_id, rc.search_text, p.kind, p.lang
       FROM retrieval_chunks rc
       JOIN passages p ON p.id = rc.passage_id
       ORDER BY rc.rowid ASC`
    );
  }
}
