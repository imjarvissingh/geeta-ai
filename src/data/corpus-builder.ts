// Geeta AI — Offline Corpus Database Builder (used by ingest-synthetic.ts & tests)
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { SqlDatabase } from "./sqlite-adapter.js";
import { SYNTHETIC_CORPUS, type SyntheticCorpusDataset } from "./synthetic-corpus.js";
import { normalizeForSearch } from "../shared/language.js";

export function sha256Hex(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

export async function buildCorpusDatabase(
  db: SqlDatabase,
  dataset: SyntheticCorpusDataset = SYNTHETIC_CORPUS,
  options?: { applyReadOnlyTriggers?: boolean; migrationsRoot?: string }
): Promise<{
  corpus_version: string;
  manifest_sha256: string;
  versesCount: number;
  passagesCount: number;
  chunksCount: number;
}> {
  const root = options?.migrationsRoot ?? process.cwd();
  const schemaSql = readFileSync(resolve(root, "migrations/corpus/0001_corpus_schema.sql"), "utf8");
  await db.exec(schemaSql);

  // Enforce license clearance check before inserting any source (LIC-01..03)
  for (const s of dataset.sources) {
    if (s.rights_status !== "APPROVED_FOR_INGESTION") {
      throw new Error(`Refusing to ingest source ${s.id}: rights_status is ${String(s.rights_status)}`);
    }
    const hash = sha256Hex(JSON.stringify(s));
    await db.run(
      `INSERT INTO sources (id, work_title, rights_status, rights_record_url, attribution, sha256)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [s.id, s.work_title, s.rights_status, s.rights_record_url, s.attribution, hash]
    );
  }

  for (const e of dataset.editions) {
    await db.run(
      `INSERT INTO editions (id, source_id, title, author, translator, tradition, published_year, numbering_scheme)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [e.id, e.source_id, e.title, e.author, e.translator, e.tradition, e.published_year, e.numbering_scheme]
    );
  }

  let passagesCount = 0;
  let chunksCount = 0;
  let rowid = 1;

  for (const v of dataset.verses) {
    await db.run(
      "INSERT INTO verses (id, chapter, seq, speaker, variant_note) VALUES (?, ?, ?, ?, ?)",
      [v.id, v.chapter, v.seq, v.speaker, v.variant_note]
    );

    for (const m of v.mappings) {
      await db.run(
        `INSERT INTO edition_verse_mappings (edition_id, chapter, verse_no, part, verse_id, relation, is_editorial)
         VALUES (?, ?, ?, ?, ?, ?, 0)`,
        [m.edition_id, m.chapter, m.verse_no, m.part ?? "", v.id, m.relation ?? "exact"]
      );
    }

    for (const p of v.passages) {
      const textHash = sha256Hex(p.text);
      await db.run(
        `INSERT INTO passages (id, edition_id, kind, lang, text, text_sha256, reviewed_by)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [p.id, p.edition_id, p.kind, p.lang, p.text, textHash, p.reviewed_by]
      );
      await db.run(
        "INSERT INTO passage_verses (passage_id, verse_id) VALUES (?, ?)",
        [p.id, v.id]
      );
      passagesCount++;

      // Index translations & commentaries in retrieval_chunks + chunks_fts
      if (p.kind === "translation" || p.kind === "commentary") {
        const chunkId = `chk-${p.id}`;
        const searchText = normalizeForSearch(p.text);
        await db.run(
          "INSERT INTO retrieval_chunks (rowid, id, passage_id, search_text) VALUES (?, ?, ?, ?)",
          [rowid, chunkId, p.id, searchText]
        );
        await db.run(
          "INSERT INTO chunks_fts (rowid, search_text) VALUES (?, ?)",
          [rowid, searchText]
        );
        rowid++;
        chunksCount++;
      }
    }
  }

  for (const c of dataset.concepts) {
    await db.run(
      "INSERT INTO concepts (id, kind, label_en, label_hi) VALUES (?, ?, ?, ?)",
      [c.id, c.kind, c.label_en, c.label_hi]
    );
    for (const alias of c.aliases) {
      const norm = normalizeForSearch(alias);
      if (norm) {
        await db.run(
          "INSERT OR IGNORE INTO concept_aliases (alias_norm, concept_id) VALUES (?, ?)",
          [norm, c.id]
        );
      }
    }
  }

  for (const e of dataset.verse_concept_edges) {
    await db.run(
      `INSERT INTO verse_concept_edges (concept_id, verse_id, weight, evidence_passage_id, reviewed_by)
       VALUES (?, ?, ?, ?, ?)`,
      [e.concept_id, e.verse_id, e.weight, e.evidence_passage_id, e.reviewed_by]
    );
  }

  for (const e of dataset.situation_concept_edges) {
    await db.run(
      `INSERT INTO situation_concept_edges (situation_id, concept_id, weight, reviewed_by)
       VALUES (?, ?, ?, ?)`,
      [e.situation_id, e.concept_id, e.weight, e.reviewed_by]
    );
  }

  const manifestHash = sha256Hex(
    JSON.stringify({
      corpus_version: dataset.corpus_version,
      schema_version: dataset.schema_version,
      embedding_version: dataset.embedding_version,
      versesCount: dataset.verses.length,
      passagesCount,
      chunksCount,
    })
  );

  await db.run(
    `INSERT INTO corpus_meta (id, corpus_version, schema_version, embedding_version, manifest_sha256, built_at)
     VALUES (1, ?, ?, ?, ?, ?)`,
    [
      dataset.corpus_version,
      dataset.schema_version,
      dataset.embedding_version,
      manifestHash,
      new Date().toISOString(),
    ]
  );

  if (options?.applyReadOnlyTriggers !== false) {
    const triggersSql = readFileSync(
      resolve(root, "migrations/corpus/0002_corpus_readonly_triggers.sql"),
      "utf8"
    );
    await db.exec(triggersSql);
  }

  return {
    corpus_version: dataset.corpus_version,
    manifest_sha256: manifestHash,
    versesCount: dataset.verses.length,
    passagesCount,
    chunksCount,
  };
}

export async function initOperationsDatabase(
  db: SqlDatabase,
  migrationsRoot = process.cwd()
): Promise<void> {
  const dir = resolve(migrationsRoot, "migrations/ops");
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(resolve(dir, file), "utf8"));
  }
}
