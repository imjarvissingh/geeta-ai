# Data model — Geeta AI

Version: 0.2 | Status: G1 reconciliation, pending coordinator review | Date: 2026-12-24

Specification for SQLite on D1. This is not a migration and has not been applied anywhere. The SQL below was loaded into local in-memory SQLite 3.55 during G1; D1 behaviour is tested in FEA-03 and FEA-04.

## Two databases

| Database | Contents | Mutability |
|---|---|---|
| Corpus | Sources, verses, passages, concepts, search | Immutable. One database per corpus version |
| Operations | Budget counters, session counters, feedback | Mutable, short retention |

There are no conversation, message, account, owner or consent tables. This removes the v0.1 design (RES-005). SQLite has no row-level security and none is needed, because no per-user records are stored.

## Corpus schema

```sql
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
  rowid INTEGER PRIMARY KEY,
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
```

## Operations schema

```sql
CREATE TABLE budget_counters (
  day_utc TEXT NOT NULL,              -- YYYY-MM-DD
  pool TEXT NOT NULL CHECK (pool IN ('guided','safety')),
  used INTEGER NOT NULL DEFAULT 0 CHECK (used >= 0),   -- milli-Neurons
  cap INTEGER NOT NULL CHECK (cap >= 0),
  PRIMARY KEY (day_utc, pool),
  CHECK (used <= cap)
) WITHOUT ROWID;
CREATE TABLE session_counters (
  session_hash TEXT NOT NULL,
  window_start INTEGER NOT NULL,      -- Unix seconds, start of the hour
  turns INTEGER NOT NULL CHECK (turns >= 0),
  PRIMARY KEY (session_hash, window_start)
) WITHOUT ROWID;
CREATE TABLE anonymous_feedback (
  id INTEGER PRIMARY KEY,
  day_utc TEXT NOT NULL,
  rating TEXT NOT NULL CHECK (rating IN ('helpful','not_helpful')),
  reason TEXT CHECK (reason IN ('wrong_verse','unclear','not_relevant','tone','language','other')),
  lang TEXT NOT NULL CHECK (lang IN ('en','hi','hinglish')),
  corpus_version TEXT NOT NULL,
  model_version TEXT NOT NULL
);
CREATE INDEX idx_feedback_day ON anonymous_feedback(day_utc);
```

## Table notes

Volumes are estimates for one Sanskrit text, two English translations and one commentary.

| Table | Purpose | Rows | Main query | Retention |
|---|---|---|---|---|
| `corpus_meta` | Version and compatibility check at startup | 1 | By id | Life of version |
| `sources` | Rights evidence for each source | 5 | By id | Life of version |
| `editions` | Printed edition, tradition, numbering scheme | 5 | By id | Life of version |
| `verses` | Permanent internal identity | 701 | By id, by `seq` | IDs never reused |
| `edition_verse_mappings` | Printed label to verse | 3,500 | By chapter and number | Life of version |
| `passages` | Displayable text, all kinds | 3,500 | By id | Life of version |
| `passage_verses` | Verses each passage covers | 4,000 | By verse | Life of version |
| `concepts`, `concept_aliases` | Concepts, life situations, multilingual aliases | 60, 600 | By alias | Life of version |
| `verse_concept_edges`, `situation_concept_edges` | Reviewed graph edges | 600, 150 | By concept | Life of version |
| `retrieval_chunks`, `chunks_fts` | Normalised search copy | 3,500 | Full-text match | Life of version |
| `budget_counters` | Daily inference budget | 2 per day | Conditional update | 30 days |
| `session_counters` | Turns per guest session | 1 per session-hour | Upsert by key | 24 hours |
| `anonymous_feedback` | Fixed-choice feedback | Low | By day | 180 days, proposed |

Provenance is `source_id`, `rights_record_url`, `sha256` and `reviewed_by`. Foreign keys are declared and checked with `PRAGMA foreign_key_check` in the build.

Differences from the suggested table list, to keep the model small:

- `translations` and `commentaries` are one `passages` table with a `kind`. Both are attributed text about one or more verses, and one passage may cover a range, as Telang's prose does.
- `life_situations` is a `kind` of `concepts`.
- `corpus_versions` is `corpus_meta`, because each version is its own database.
- `verse_cross_refs` is left out. No reviewed cross-references exist; add it with the first set.

## Verse identity

An internal verse ID such as `V0494` is permanent, opaque and never shown. Users see an edition's printed label.

Two numbering schemes were confirmed in Phase G1 by comparing files. They differ only in chapter 13:

| Scheme | Chapter 13 | Total | 13.1 begins |
|---|---|---|---|
| `ch13-34` | 34 verses | 700 | "idaṃ śarīraṃ kaunteya" |
| `ch13-35` | 35 verses | 701 | Arjuna's question, "prakṛtiṃ puruṣaṃ caiva" |

So 13.*n* in the first scheme is 13.*n*+1 in the second, for the whole chapter. A flag on one verse cannot express this, which is why the report's `canonical_id` with `variant_flag` was not adopted.

Resolution of a reference such as "13.5":

1. If the user names an edition, use its mapping.
2. Otherwise look up the label in both schemes.
3. If they agree, there is one answer. This covers every chapter except 13.
4. If they differ, show the verse from the default displayed edition, name its scheme and return the other verse as an alternative.
5. If the label exists in one scheme only, such as 13.35, use that one and say so.
6. If it exists in neither, return `VERSE_NOT_FOUND`. Never substitute a nearby verse.

`relation` records split and merged verses. `is_editorial` marks labels this project assigned because the edition prints none.

## Search

- **Normalisation.** NFC, lower case for Latin, remove zero-width joiners, collapse whitespace. Applied equally to indexed text and queries. Display text is never normalised.
- **Tokenizer.** `unicode61 remove_diacritics 2` with categories `L* N* Co Mn Mc`. With default categories SQLite splits Devanagari at vowel signs, so a search for कुरु also matches करु. The custom categories fixed this in the local test, and `karmany` still matched `karmaṇy`.
- **Exact references.** Accept `2.47`, `2:47`, `BG 2.47`, `Gita 2/47`, `chapter 2 verse 47`, `अध्याय 2 श्लोक 47` and Devanagari digits, using anchored patterns with a length limit. Reference lookup runs before full-text search.
- **Romanised Hindi.** Curated aliases such as `gussa` and `krodh` lead to a concept. No automatic Hindi transliteration in the MVP.
- **Sandhi.** Joined Sanskrit words are not split. A search for a word inside a compound may miss; FEA-05 measures this before any trigram index is added.
- **Safe queries.** Split into at most 12 tokens, wrap each in double quotes with inner quotes doubled, join with `OR`, and bind as one parameter. FTS operators from users are never interpreted.
- **Ranking.** `bm25`, limit 20, ties by verse `seq`.
- **Synchronisation.** The corpus is immutable, so the index is built once with `rebuild` followed by `integrity-check`. No triggers.

## Migrations

Corpus changes produce a new database: build, check, load, evaluate, switch the binding, keep the previous version for rollback. Operations changes are additive SQL files applied in order, each with a tested rollback note. IDs in `verses` are append-only across versions.

## To validate in FEA-03 and FEA-04

FTS5 custom categories on D1, contentless or external-content support, rows read per query, foreign key behaviour on import, import time and size.
