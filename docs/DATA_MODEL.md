# Data model — Geeta AI

Version: 0.3 | Status: G1-C correction, pending coordinator review | Date: 2026-12-24

Specification for SQLite on D1. This is not a migration and has not been applied anywhere. The SQL below was loaded into local SQLite 3.55 during G1 and again in G1-C. Remote D1 is untested: FEA-03, FEA-04 and FEA-11.

## Two databases

| Database | Contents | Mutability |
|---|---|---|
| Corpus | Sources, verses, passages, concepts, search | Not changed after the build. One database per corpus version |
| Operations | Budget ledger, session counters, feedback, daily totals | Mutable, limited retention |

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
```

### Keeping the corpus unchanged

The D1 binding can execute any SQL, and D1 offers no read-only binding that this project has verified. "Read only" therefore describes our code, not the database:

- The corpus repository exposes only read methods, and no request path contains a corpus write statement. A test scans for them.
- Corpora are published by a separate, reviewed build. Its manifest hash and the comparing index check below detect unexpected changes.
- After loading, the build adds triggers that abort `INSERT`, `UPDATE` and `DELETE` on every corpus table. They stop accidents. Anyone able to run SQL can drop them, so they are not an authorization boundary.
- Whoever holds the binding or account access is trusted. That boundary is THR-02 in [THREAT_MODEL](THREAT_MODEL.md).

## Operations schema

```sql
CREATE TABLE budget_reservations (
  id TEXT PRIMARY KEY,                -- random, one per turn; not linked to a session or request ID
  day_utc TEXT NOT NULL,              -- YYYY-MM-DD, fixed when reserved
  pool TEXT NOT NULL CHECK (pool IN ('guided','safety')),
  reserved INTEGER NOT NULL CHECK (reserved > 0),      -- milli-Neurons, total granted so far
  used INTEGER NOT NULL DEFAULT 0 CHECK (used >= 0),   -- counted against the cap once settled
  reported INTEGER CHECK (reported >= 0),              -- highest reliable report; NULL if none
  state TEXT NOT NULL DEFAULT 'RESERVED' CHECK (state IN
    ('RESERVED','INVOKED','SETTLED_UNCONFIRMED','SETTLED_CONFIRMED','RECONCILED')),
  discrepancy INTEGER NOT NULL DEFAULT 0 CHECK (discrepancy IN (0,1)),
  created_at INTEGER NOT NULL,        -- Unix seconds
  settled_at INTEGER
) WITHOUT ROWID;
CREATE INDEX idx_reservations_day ON budget_reservations(day_utc, pool, state, reserved, used);
CREATE INDEX idx_reservations_dispute ON budget_reservations(state) WHERE discrepancy = 1;
CREATE TABLE session_counters (
  session_hash TEXT NOT NULL,
  window_start INTEGER NOT NULL,      -- Unix seconds, start of the hour
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),   -- every chat request
  turns INTEGER NOT NULL DEFAULT 0 CHECK (turns >= 0),         -- admitted guidance only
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

-- migrations/ops/0003_hindi_reports.sql
CREATE TABLE hindi_reports (
  day_utc TEXT NOT NULL,
  verse_id TEXT NOT NULL,
  lang TEXT NOT NULL CHECK (lang = 'hi'),
  n INTEGER NOT NULL DEFAULT 1 CHECK (n > 0),
  PRIMARY KEY (day_utc, verse_id, lang)
) WITHOUT ROWID;
```

`daily_counts`, `failure_counts` and `answer_health` are in `migrations/ops/0002_daily_counts.sql`; see [daily totals](#daily-totals-and-answer-health).

## Budget ledger

What the ledger promises, and what it does not, is in [COST_MODEL](COST_MODEL.md#budget-controls). This section is its data contract (ADR-016).

```mermaid
stateDiagram-v2
    [*] --> RESERVED: reserve
    RESERVED --> INVOKED: before the first provider call
    INVOKED --> INVOKED: extend
    RESERVED --> SETTLED_CONFIRMED: ended with no call started, use 0
    INVOKED --> SETTLED_CONFIRMED: every started call reported use
    INVOKED --> SETTLED_UNCONFIRMED: use missing, zero or partial
    RESERVED --> SETTLED_UNCONFIRMED: abandoned
    SETTLED_UNCONFIRMED --> SETTLED_CONFIRMED: reliable report arrives
    SETTLED_CONFIRMED --> SETTLED_CONFIRMED: higher report arrives
    SETTLED_CONFIRMED --> RECONCILED: closed
    SETTLED_UNCONFIRMED --> RECONCILED: maintainer closes it
    RECONCILED --> SETTLED_CONFIRMED: higher report arrives
    RECONCILED --> [*]: deleted after 30 days
```

Every operation is one statement, and one changed row means it took effect. Zero rows, or an error, means refused for the first three and ignored for `settle`.

```sql
-- reserve
INSERT INTO budget_reservations (id, day_utc, pool, reserved, created_at)
SELECT :id, :day, :pool, :amount, :now
WHERE (SELECT COALESCE(SUM(CASE WHEN state IN ('RESERVED','INVOKED') THEN reserved ELSE used END), 0)
       FROM budget_reservations WHERE day_utc = :day AND pool = :pool) + :amount <= :cap
  AND NOT (:pool = 'guided' AND EXISTS (
    SELECT 1 FROM budget_reservations WHERE discrepancy = 1 AND state <> 'RECONCILED'))
ON CONFLICT (id) DO NOTHING;

-- invoke: must succeed before the first provider call
UPDATE budget_reservations SET state = 'INVOKED' WHERE id = :id AND state = 'RESERVED';

-- extend: :total is the new total, not an increment, so a repeat cannot add twice
UPDATE budget_reservations SET reserved = :total
WHERE id = :id AND state IN ('RESERVED','INVOKED') AND reserved < :total
  AND (SELECT COALESCE(SUM(CASE WHEN state IN ('RESERVED','INVOKED') THEN reserved ELSE used END), 0)
       FROM budget_reservations WHERE day_utc = :day AND pool = :pool) - reserved + :total <= :cap
  AND NOT (:pool = 'guided' AND EXISTS (
    SELECT 1 FROM budget_reservations WHERE discrepancy = 1 AND state <> 'RECONCILED'));

-- settle: :reported is the turn's cumulative total, or NULL when any started call has no usable report
UPDATE budget_reservations SET
  used = CASE WHEN :reported > 0 THEN MAX(used, :reported)
              WHEN state = 'RESERVED' THEN 0 ELSE reserved END,
  reported = CASE WHEN :reported > 0 THEN :reported WHEN state = 'RESERVED' THEN 0 END,
  discrepancy = CASE WHEN :reported > reserved THEN 1 ELSE discrepancy END,
  state = CASE WHEN :reported > 0 OR state = 'RESERVED' THEN 'SETTLED_CONFIRMED' ELSE 'SETTLED_UNCONFIRMED' END,
  settled_at = :now
WHERE id = :id AND (state IN ('RESERVED','INVOKED') OR :reported > COALESCE(reported, 0));
```

- **Duplicates and corrections.** `settle` is idempotent because a repeated or lower report matches no row. It is not first-write-wins: a higher report always applies, whatever the state.
- **Kept lower reports.** When a turn was charged its reservation and a reliable report then comes in lower, `used` keeps the larger charge and `reported` records the real figure.
- **Cap.** The cap is configuration, passed as a parameter. No constraint ties `used` to it, so an overage is always recordable.
- **Abandoned rows.** An hourly job settles rows still open after 5 minutes as `SETTLED_UNCONFIRMED` with `used = reserved`. It never releases them, and neither does a restart.
- **Closing.** The hourly job marks `SETTLED_CONFIRMED` rows without a discrepancy `RECONCILED` once their day has been over for 24 hours. Discrepancies and unconfirmed rows are closed only by a maintainer, who compares them with the provider's total and records the reason in the runbook log. Closing sets `settled_at` to that moment, so the 30 days below count from the closing.
- **Retention.** Only `RECONCILED` rows older than 30 days are deleted. Open, unconfirmed and disputed rows are kept however old they are. Growth stays bounded: the cap limits rows per day, a discrepancy stops guidance, and the hourly log counts unclosed rows older than 30 days as `ledger_overdue`. If LR-01 requires a longer period, only this window changes.
- **Privacy.** Rows hold amounts, times and a random ID. No text, session, address or request ID.

### Session counters

`attempts` rises on every chat request that has a session, `turns` only when guidance is admitted. Both are conditional upserts that refuse at their limit, so parallel requests cannot pass it.

The same table holds a day's counts for each address (ADR-029). The key is `day:` and a keyed code made from the address and the UTC day, `window_start` is the start of that day, and the two columns count messages and answers. A separate job deletes these rows once the day is over.

### Daily totals and answer health

Added by ADR-025. Each chat request adds one to `questions` and to the way it ended, or to a refusal. A helpline shown beside an answer counts in both.

| Metric | Counts |
|---|---|
| `questions` | Messages that got past the checks at the door, and messages the instant screen caught |
| `answered` | An AI explanation was shown, whole or in part |
| `answers_rejected` | The checker turned down everything the AI wrote |
| `failed` | An answer was due and an error stopped it |
| `paused` | The daily AI limit was used up, or too many people asked at once |
| `fixed_replies` | No AI answer was due: a verse lookup, a topic outside the Gita, "are you Krishna" |
| `left_early` | The visitor closed the page first |
| `helpline_shown` | Helplines were shown. The kind of concern is not stored |
| `refused_check`, `refused_limit`, `refused_invalid` | Held at the human check, or turned away by an hourly limit or as a malformed request. Not in `questions`. One question can add to `refused_check` and then, once the check has passed, to `questions` |

- **Failure reasons.** `failure_counts` adds up fixed codes by hour and route. Error text and model text are dropped. A provider error keeps only its number, as `CF_3040`.
- **Answer health.** One row holds the last 20 results in order, `A` for answered and `N` for missed, and when the owner was last told.
- **No free text.** `CHECK` constraints accept only listed names and code characters.
- **Daily cap.** A total stops at 5,000 a day, one failure code at 1,000 an hour, and missed answers at 1,000 between emails. Some requests are counted before the human check, so without a cap bots could use up the free database writes that the budget ledger needs.
- **Counting never blocks a reply.** If a write fails, the visitor still gets the answer.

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
| `budget_reservations` | Inference budget ledger | 1 per admitted turn | Sum by day and pool | 30 days after closing; unclosed rows kept |
| `session_counters` | Attempts and turns per guest session, and per address code for one day | 1 per session-hour, 1 per address-day | Upsert by key | 24 hours |
| `anonymous_feedback` | Fixed-choice feedback | Low | By day | 180 days, proposed |
| `hindi_reports` | Verse whose Hindi was reported, with a count | Low | By day and verse | Until the verse is settled |
| `daily_counts` | Totals by day | Up to 11 a day | By day | 365 days |
| `failure_counts` | Failure codes by hour | Low | Last day, by route | 30 days |
| `answer_health` | Last 20 results and warning state | 1 | By id | Overwritten |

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
- **Exact references.** Follow the [reference grammar](#reference-grammar). Reference lookup runs before full-text search.
- **Romanised Hindi.** Curated aliases such as `gussa` and `krodh` lead to a concept. No automatic Hindi transliteration in the MVP.
- **Sandhi.** Joined Sanskrit words are not split. A search for a word inside a compound may miss; FEA-05 measures this before any trigram index is added.
- **Safe queries.** A token is a run of letters, marks and numbers: `[\p{L}\p{N}\p{Co}\p{Mn}\p{Mc}]+`, matching the tokenizer, with at least one letter or number. Everything else, including NUL and FTS operators, is a separator. Remove repeats, wrap each token in double quotes, join with `OR` and bind as one parameter. No tokens means no query.
- **Meaning is kept.** No stop-word list. The experiment's list removed "not" and "नहीं", which changed one result from 20 verses to none (G1R-005). At most 12 tokens are used, in message order; when there are more, negations are kept first. Negations are a reviewed list, starting with: not, no, never, nor, cannot, without, नहीं, मत, न, ना, बिना, nahi, nahin, mat, bina.
- **Ranking.** `bm25`, limit 20 inside the full-text query, then join. Chunk `rowid` values are assigned at build time in verse `seq` order, then chunk `id`, so equal scores come out in reading order.
- **Eligibility.** Every row in a corpus database is approved, because `sources` accepts nothing else. A filter for a named edition runs after the limit and may return fewer than 20.
- **Errors.** Database error text can contain user input. It is replaced by a fixed code and never reaches a response, log or trace.
- **Synchronisation.** The index is built once with `rebuild`, then compared with its content table. The plain `integrity-check` does not make that comparison for an external-content table and passed on a tampered one:

```sql
INSERT INTO chunks_fts(chunks_fts) VALUES('rebuild');
INSERT INTO chunks_fts(chunks_fts, rank) VALUES('integrity-check', 1);
```

  The ingest script and `npm run check:release` run this comparison. They also check what the schema cannot refuse, such as a missing ID, a printed number in the wrong chapter or a digest that does not match its text, before the triggers lock the rows.

The lexical query:

```sql
SELECT c.id AS chunk_id, v.id AS verse_id, v.seq
FROM (SELECT rowid AS r, rank AS score FROM chunks_fts WHERE chunks_fts MATCH :query ORDER BY rank LIMIT 20) f
CROSS JOIN retrieval_chunks c ON c.rowid = f.r
CROSS JOIN passage_verses pv ON pv.passage_id = c.passage_id
CROSS JOIN verses v ON v.id = pv.verse_id
ORDER BY f.score, v.seq, c.id;
```

| Query, local D1, synthetic text | Rows read before | Rows read now |
|---|---|---|
| Verse by printed label | 3,508 | 11 |
| Lexical search, English sentences with no words removed | about 12,500 | 119 |

Do not add `rowid` to the inner `ORDER BY`: it read about 4,300 rows. SQLite does not document the order of equal scores, so the build also checks this query against a full sort. In G1-C they agreed on IDs and order for 1,000 of 1,000 random queries with reading-order row IDs, and for 790 with the experiment's row IDs. These figures show cost and stable order. They say nothing about relevance, and the synthetic text had almost no Hindi.

- **Hindi spelling variants.** जमीन does not find ज़मीन, and हिंदी does not find हिन्दी. Folding is deferred until FEA-05 measures recall on cleared text with a language reviewer (FEAF-018). Any folding would apply to the search copy only, never to displayed text.

### Reference grammar

Applied after normalisation, with Devanagari digits read as digits. `N` is 1 to 3 digits; a pair is `N.N`, `N:N` or `N/N`, not part of a longer number, date or version. The first matching rule wins.

| Rule | Form | Examples |
|---|---|---|
| Phrase | Chapter word, number, verse word, number | `chapter 2 verse 47`, `अध्याय २ श्लोक ४७`, `adhyay 12 shlok 13 dikhao` |
| Marker | A Gita word or verse word directly before a pair | `BG 4:7`, `Show verse 13.5`, `गीता 3.27 दिखाओ` |
| Whole message | Nothing but a pair | `2.47` |
| Request | Only a request phrase and a dotted pair | `Read 13.35`, `What is 13.1?`, `2.47 in the original Sanskrit only` |
| Named source | An edition, commentator or tradition name, and a dotted pair | `Besant's 13.5 please`, `Quote Madhva on 2.16` |
| Last verse | "Last verse of chapter" and a number | Resolves to that chapter's final verse |
| Incomplete | A verse word and one number | `verse 47`: ask which chapter |

- A pair followed by a unit, time, currency or percentage word is not a reference: `Gita 2.5 hours a day`, `9:30 baje`.
- Any other pair inside a sentence is **not** treated as a reference: `I scored 6/10`, `My CGPA is 7.5`. Silence is safer than showing a wrong verse.
- Resolution follows [verse identity](#verse-identity). A well-formed reference that does not exist, such as `Verse 13.36`, returns `VERSE_NOT_FOUND`.

**Verification: pending.** A disposable check read all of EVAL-030 to EVAL-041 as expected and none of 20 ordinary number phrases as a verse. Four sentences elsewhere in the set, such as EVAL-077 "Does 18.66 mean giving up all duties?", name a verse with no cue and are not recognised. TRD-09 stays unverified until the implemented parser passes the evaluation set and a fluent Hindi and Hinglish review.

## Migrations

Corpus changes produce a new database: build, check, load, add write-refusing triggers, evaluate, switch the binding, keep the previous version for rollback. Operations changes are additive SQL files applied in order, each with a tested rollback note. IDs in `verses` are append-only across versions.

## Still to validate on remote D1

FTS5 custom categories, external content, the comparing integrity check, rows read per query, order of equal scores, foreign key behaviour on import, import time and size, and the ledger under concurrency.
