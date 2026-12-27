-- Geeta AI Corpus Database Schema (DATA_MODEL.md v0.3)
-- Immutable after build; write-refusing triggers are applied after ingestion.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS corpus_meta (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  corpus_version TEXT NOT NULL,
  schema_version INTEGER NOT NULL,
  embedding_version TEXT NOT NULL,
  manifest_sha256 TEXT NOT NULL CHECK (length(manifest_sha256) = 64),
  built_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sources (
  id TEXT PRIMARY KEY,
  work_title TEXT NOT NULL,
  rights_status TEXT NOT NULL CHECK (rights_status = 'APPROVED_FOR_INGESTION'),
  rights_record_url TEXT NOT NULL,
  attribution TEXT NOT NULL,
  sha256 TEXT NOT NULL CHECK (length(sha256) = 64)
);

CREATE TABLE IF NOT EXISTS editions (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL REFERENCES sources(id),
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  translator TEXT,
  tradition TEXT,
  published_year INTEGER NOT NULL,
  numbering_scheme TEXT NOT NULL CHECK (numbering_scheme IN ('ch13-34','ch13-35'))
);

CREATE TABLE IF NOT EXISTS verses (
  id TEXT PRIMARY KEY,
  chapter INTEGER NOT NULL CHECK (chapter BETWEEN 1 AND 18),
  seq INTEGER NOT NULL UNIQUE,
  speaker TEXT,
  variant_note TEXT
);

CREATE TABLE IF NOT EXISTS edition_verse_mappings (
  edition_id TEXT NOT NULL REFERENCES editions(id),
  chapter INTEGER NOT NULL,
  verse_no INTEGER NOT NULL,
  part TEXT NOT NULL DEFAULT '',
  verse_id TEXT NOT NULL REFERENCES verses(id),
  relation TEXT NOT NULL CHECK (relation IN ('exact','split','merged')),
  is_editorial INTEGER NOT NULL DEFAULT 0 CHECK (is_editorial IN (0,1)),
  PRIMARY KEY (edition_id, chapter, verse_no, part, verse_id)
) WITHOUT ROWID;

CREATE INDEX IF NOT EXISTS idx_mapping_verse ON edition_verse_mappings(verse_id, edition_id);
CREATE INDEX IF NOT EXISTS idx_mapping_label ON edition_verse_mappings(chapter, verse_no);

CREATE TABLE IF NOT EXISTS passages (
  id TEXT PRIMARY KEY,
  edition_id TEXT NOT NULL REFERENCES editions(id),
  kind TEXT NOT NULL CHECK (kind IN ('sanskrit','transliteration','translation','commentary')),
  lang TEXT NOT NULL,
  text TEXT NOT NULL,
  text_sha256 TEXT NOT NULL CHECK (length(text_sha256) = 64),
  reviewed_by TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS passage_verses (
  passage_id TEXT NOT NULL REFERENCES passages(id),
  verse_id TEXT NOT NULL REFERENCES verses(id),
  PRIMARY KEY (passage_id, verse_id)
) WITHOUT ROWID;

CREATE INDEX IF NOT EXISTS idx_passage_verses_verse ON passage_verses(verse_id);

CREATE TABLE IF NOT EXISTS concepts (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('concept','life_situation')),
  label_en TEXT NOT NULL,
  label_hi TEXT
);

CREATE TABLE IF NOT EXISTS concept_aliases (
  alias_norm TEXT NOT NULL,
  concept_id TEXT NOT NULL REFERENCES concepts(id),
  PRIMARY KEY (alias_norm, concept_id)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS verse_concept_edges (
  concept_id TEXT NOT NULL REFERENCES concepts(id),
  verse_id TEXT NOT NULL REFERENCES verses(id),
  weight REAL NOT NULL CHECK (weight > 0 AND weight <= 1),
  evidence_passage_id TEXT NOT NULL REFERENCES passages(id),
  reviewed_by TEXT NOT NULL,
  PRIMARY KEY (concept_id, verse_id)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS situation_concept_edges (
  situation_id TEXT NOT NULL REFERENCES concepts(id),
  concept_id TEXT NOT NULL REFERENCES concepts(id),
  weight REAL NOT NULL CHECK (weight > 0 AND weight <= 1),
  reviewed_by TEXT NOT NULL,
  PRIMARY KEY (situation_id, concept_id)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS retrieval_chunks (
  rowid INTEGER PRIMARY KEY,
  id TEXT NOT NULL UNIQUE CHECK (length(CAST(id AS BLOB)) <= 64),
  passage_id TEXT NOT NULL REFERENCES passages(id),
  search_text TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_chunks_passage ON retrieval_chunks(passage_id);

CREATE VIRTUAL TABLE IF NOT EXISTS chunks_fts USING fts5(
  search_text,
  content='retrieval_chunks',
  content_rowid='rowid',
  tokenize="unicode61 remove_diacritics 2 categories 'L* N* Co Mn Mc'"
);
