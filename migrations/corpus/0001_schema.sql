-- From docs/DATA_MODEL.md, Corpus schema. One database per corpus version.
CREATE TABLE corpus_meta (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  corpus_version TEXT NOT NULL,
  schema_version INTEGER NOT NULL,
  embedding_version TEXT NOT NULL,
  manifest_sha256 TEXT NOT NULL CHECK (length(manifest_sha256) = 64),
  built_at TEXT NOT NULL
);
CREATE TABLE sources (
  id TEXT PRIMARY KEY,                -- registry ID, e.g. SRC-05
  work_title TEXT NOT NULL,
  rights_status TEXT NOT NULL CHECK (rights_status = 'APPROVED_FOR_INGESTION'),
  rights_record_url TEXT NOT NULL,
  attribution TEXT NOT NULL,
  sha256 TEXT NOT NULL CHECK (length(sha256) = 64)
);
CREATE TABLE editions (
  id TEXT PRIMARY KEY,                -- e.g. besant-1895
  source_id TEXT NOT NULL REFERENCES sources(id),
  title TEXT NOT NULL,
  author TEXT NOT NULL,               -- commentator or original author
  translator TEXT,
  tradition TEXT,                     -- NULL for plain translations
  published_year INTEGER NOT NULL,
  numbering_scheme TEXT NOT NULL CHECK (numbering_scheme IN ('ch13-34','ch13-35'))
);
CREATE TABLE verses (
  id TEXT PRIMARY KEY,                -- opaque and permanent; never displayed
  chapter INTEGER NOT NULL CHECK (chapter BETWEEN 1 AND 18),
  seq INTEGER NOT NULL UNIQUE,        -- reading order
  speaker TEXT,
  variant_note TEXT
);
CREATE TABLE edition_verse_mappings (
  edition_id TEXT NOT NULL REFERENCES editions(id),
  chapter INTEGER NOT NULL,
  verse_no INTEGER NOT NULL,
  part TEXT NOT NULL DEFAULT '',      -- 'a', 'b' when an edition splits a verse
  verse_id TEXT NOT NULL REFERENCES verses(id),
  relation TEXT NOT NULL CHECK (relation IN ('exact','split','merged')),
  is_editorial INTEGER NOT NULL DEFAULT 0 CHECK (is_editorial IN (0,1)),
  PRIMARY KEY (edition_id, chapter, verse_no, part, verse_id)
) WITHOUT ROWID;
CREATE INDEX idx_mapping_verse ON edition_verse_mappings(verse_id, edition_id);
CREATE INDEX idx_mapping_label ON edition_verse_mappings(chapter, verse_no);
CREATE TABLE passages (
  id TEXT PRIMARY KEY,
  edition_id TEXT NOT NULL REFERENCES editions(id),
  kind TEXT NOT NULL CHECK (kind IN ('sanskrit','transliteration','translation','commentary')),
  lang TEXT NOT NULL,                 -- BCP 47, e.g. sa-Deva, sa-Latn, en
  text TEXT NOT NULL,
  text_sha256 TEXT NOT NULL CHECK (length(text_sha256) = 64),
  reviewed_by TEXT NOT NULL
);
CREATE TABLE passage_verses (
  passage_id TEXT NOT NULL REFERENCES passages(id),
  verse_id TEXT NOT NULL REFERENCES verses(id),
  PRIMARY KEY (passage_id, verse_id)
) WITHOUT ROWID;
CREATE INDEX idx_passage_verses_verse ON passage_verses(verse_id);
CREATE TABLE concepts (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('concept','life_situation')),
  label_en TEXT NOT NULL,
  label_hi TEXT
);
CREATE TABLE concept_aliases (
  alias_norm TEXT NOT NULL,           -- normalised, e.g. gussa, krodh
  concept_id TEXT NOT NULL REFERENCES concepts(id),
  PRIMARY KEY (alias_norm, concept_id)
) WITHOUT ROWID;
CREATE TABLE verse_concept_edges (
  concept_id TEXT NOT NULL REFERENCES concepts(id),
  verse_id TEXT NOT NULL REFERENCES verses(id),
  weight REAL NOT NULL CHECK (weight > 0 AND weight <= 1),
  evidence_passage_id TEXT NOT NULL REFERENCES passages(id),
  reviewed_by TEXT NOT NULL,
  PRIMARY KEY (concept_id, verse_id)
) WITHOUT ROWID;
CREATE TABLE situation_concept_edges (
  situation_id TEXT NOT NULL REFERENCES concepts(id),
  concept_id TEXT NOT NULL REFERENCES concepts(id),
  weight REAL NOT NULL CHECK (weight > 0 AND weight <= 1),
  reviewed_by TEXT NOT NULL,
  PRIMARY KEY (situation_id, concept_id)
) WITHOUT ROWID;
CREATE TABLE retrieval_chunks (
  rowid INTEGER PRIMARY KEY,          -- assigned in reading order; see Ranking
  id TEXT NOT NULL UNIQUE CHECK (length(CAST(id AS BLOB)) <= 64),
  passage_id TEXT NOT NULL REFERENCES passages(id),
  search_text TEXT NOT NULL           -- normalised copy; never displayed
);
CREATE INDEX idx_chunks_passage ON retrieval_chunks(passage_id);
CREATE VIRTUAL TABLE chunks_fts USING fts5(
  search_text,
  content='retrieval_chunks',
  content_rowid='rowid',
  tokenize="unicode61 remove_diacritics 2 categories 'L* N* Co Mn Mc'"
);
