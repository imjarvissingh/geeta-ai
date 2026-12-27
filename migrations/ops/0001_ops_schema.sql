-- Geeta AI Operations Database Schema (DATA_MODEL.md v0.3)
-- No conversation, message, account, owner or consent tables (RES-005).

CREATE TABLE IF NOT EXISTS budget_reservations (
  id TEXT PRIMARY KEY,
  day_utc TEXT NOT NULL,
  pool TEXT NOT NULL CHECK (pool IN ('guided','safety')),
  reserved INTEGER NOT NULL CHECK (reserved > 0),
  used INTEGER NOT NULL DEFAULT 0 CHECK (used >= 0),
  reported INTEGER CHECK (reported >= 0),
  state TEXT NOT NULL DEFAULT 'RESERVED' CHECK (state IN
    ('RESERVED','INVOKED','SETTLED_UNCONFIRMED','SETTLED_CONFIRMED','RECONCILED')),
  discrepancy INTEGER NOT NULL DEFAULT 0 CHECK (discrepancy IN (0,1)),
  created_at INTEGER NOT NULL,
  settled_at INTEGER
) WITHOUT ROWID;

CREATE INDEX IF NOT EXISTS idx_reservations_day ON budget_reservations(day_utc, pool, state, reserved, used);
CREATE INDEX IF NOT EXISTS idx_reservations_dispute ON budget_reservations(state) WHERE discrepancy = 1;

CREATE TABLE IF NOT EXISTS session_counters (
  session_hash TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  turns INTEGER NOT NULL DEFAULT 0 CHECK (turns >= 0),
  PRIMARY KEY (session_hash, window_start)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS anonymous_feedback (
  id INTEGER PRIMARY KEY,
  day_utc TEXT NOT NULL,
  rating TEXT NOT NULL CHECK (rating IN ('helpful','not_helpful')),
  reason TEXT CHECK (reason IN ('wrong_verse','unclear','not_relevant','tone','language','other')),
  lang TEXT NOT NULL CHECK (lang IN ('en','hi','hinglish')),
  corpus_version TEXT NOT NULL,
  model_version TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_feedback_day ON anonymous_feedback(day_utc);
