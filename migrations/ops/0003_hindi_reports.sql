-- "This Hindi looks wrong": how many times a day a verse was reported (DATA_MODEL.md, ADR-020).
-- Holds the day, the verse and the language, and a count. Nothing about the person, and no text.

CREATE TABLE IF NOT EXISTS hindi_reports (
  day_utc TEXT NOT NULL CHECK (day_utc GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  verse_id TEXT NOT NULL CHECK (length(verse_id) BETWEEN 1 AND 16 AND verse_id NOT GLOB '*[^A-Z0-9-]*'),
  lang TEXT NOT NULL CHECK (lang = 'hi'),
  n INTEGER NOT NULL DEFAULT 1 CHECK (n > 0),
  PRIMARY KEY (day_utc, verse_id, lang)
) WITHOUT ROWID;
