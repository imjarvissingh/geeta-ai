// The published verses, for tests that need the real text.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { buildCorpusDatabase } from "../../src/data/corpus-builder.js";
import { CorpusRepository } from "../../src/data/corpus-repo.js";
import { NodeSqlAdapter } from "../../src/data/sqlite-adapter.js";
import { SYNTHETIC_CORPUS } from "../../src/data/synthetic-corpus.js";
import type { VerseBundle } from "../../src/shared/types.js";

export const { verses } = JSON.parse(readFileSync(resolve(process.cwd(), "web/public/data/chapters.json"), "utf8")) as { verses: VerseBundle[] };

/** The 701 published verses as a local database. */
export async function buildPublicCorpus(verse_concept_edges: typeof SYNTHETIC_CORPUS.verse_concept_edges = []): Promise<CorpusRepository> {
  const db = new NodeSqlAdapter(new DatabaseSync(":memory:"));
  const { edition_title, translator, attribution } = verses[0]!.translations[0]!;
  await buildCorpusDatabase(db, {
    ...SYNTHETIC_CORPUS,
    sources: [{ id: "SRC-15", work_title: edition_title, rights_status: "APPROVED_FOR_INGESTION", rights_record_url: "", attribution }],
    editions: [{ id: "besant", source_id: "SRC-15", title: edition_title, author: "Vyasa", translator, tradition: null, published_year: 1922, numbering_scheme: "ch13-35" }],
    verses: verses.map((v, i) => ({
      id: v.verse_id, chapter: v.chapter, seq: i + 1, speaker: v.speaker!, variant_note: v.variant_note,
      mappings: [{ edition_id: "besant", chapter: v.chapter, verse_no: Number(v.verse_id.slice(-2)) }],
      passages: [v.sanskrit!, ...v.translations].map((p) => ({ id: p.id, edition_id: "besant", kind: p.kind, lang: p.lang, text: p.text, reviewed_by: p.reviewed_by })),
    })),
    verse_concept_edges,
  });
  return new CorpusRepository(db);
}
