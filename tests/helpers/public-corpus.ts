// The published 701-verse text (web/public/data/chapters.json) as a local database, with the live topic links.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { NodeSqlAdapter } from "../../src/data/sqlite-adapter.js";
import { buildCorpusDatabase } from "../../src/data/corpus-builder.js";
import { CorpusRepository } from "../../src/data/corpus-repo.js";
import { SYNTHETIC_CORPUS } from "../../src/data/synthetic-corpus.js";
import type { VerseBundle } from "../../src/shared/types.js";

export const PUBLIC_VERSES = (
  JSON.parse(readFileSync(resolve(process.cwd(), "web/public/data/chapters.json"), "utf8")) as { verses: VerseBundle[] }
).verses;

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

export async function buildPublicCorpus(): Promise<CorpusRepository> {
  const db = new NodeSqlAdapter(new DatabaseSync(":memory:"));
  const first = PUBLIC_VERSES[0]!.translations[0]!;
  const scheme = "ch13-35" as const;
  await buildCorpusDatabase(db, {
    ...SYNTHETIC_CORPUS,
    corpus_version: "pd-besant-1922-test",
    sources: [{ id: "SRC-15", work_title: first.edition_title, rights_status: "APPROVED_FOR_INGESTION", rights_record_url: "", attribution: first.attribution }],
    editions: [{ id: "besant", source_id: "SRC-15", title: first.edition_title, author: "Vyasa", translator: first.translator, tradition: null, published_year: 1922, numbering_scheme: scheme }],
    verses: PUBLIC_VERSES.map((v, i) => ({
      id: v.verse_id, chapter: v.chapter, seq: i + 1, speaker: v.speaker!, variant_note: v.variant_note,
      mappings: [{ edition_id: "besant", chapter: v.chapter, verse_no: Number(v.verse_id.slice(-2)) }],
      passages: [v.sanskrit!, ...v.translations].map((p) => ({ id: p.id, edition_id: "besant", kind: p.kind, lang: p.lang, text: p.text, reviewed_by: p.reviewed_by })),
    })),
    verse_concept_edges: TOPIC_VERSES.flatMap(([concept_id, refs]) =>
      refs.map((r, i) => ({ concept_id, verse_id: verse(r).verse_id, weight: 1 - i * 0.05, evidence_passage_id: verse(r).translations[0]!.id, reviewed_by: "test" }))
    ),
  });
  return new CorpusRepository(db);
}
