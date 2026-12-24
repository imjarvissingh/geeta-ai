-- From docs/DATA_MODEL.md, Operations schema. Rollback: drop the three tables; they hold no content.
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
