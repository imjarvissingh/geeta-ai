-- Daily totals, failure reasons and answer health (DATA_MODEL.md, ADR-025).
-- No message, session, address, request ID, language or safety level. The CHECKs keep free text out.

CREATE TABLE IF NOT EXISTS daily_counts (
  day_utc TEXT NOT NULL CHECK (day_utc GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  metric TEXT NOT NULL CHECK (metric IN (
    'questions','answered','answers_rejected','failed','paused','fixed_replies','left_early',
    'helpline_shown','refused_check','refused_limit','refused_invalid')),
  n INTEGER NOT NULL CHECK (n > 0),
  PRIMARY KEY (day_utc, metric)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS failure_counts (
  hour_start INTEGER NOT NULL CHECK (hour_start % 3600 = 0),
  route TEXT NOT NULL CHECK (route IN ('chat','search','verse','browse','feedback','other')),
  reason TEXT NOT NULL CHECK (length(reason) BETWEEN 1 AND 48 AND reason NOT GLOB '*[^A-Z0-9_]*'),
  provider_code TEXT NOT NULL DEFAULT '' CHECK (length(provider_code) <= 40 AND provider_code NOT GLOB '*[^A-Z0-9_]*'),
  n INTEGER NOT NULL CHECK (n > 0),
  PRIMARY KEY (hour_start, route, reason, provider_code)
) WITHOUT ROWID;

-- One row. "recent" is the last 20 results in order: A = answered, N = should have been answered and was not.
CREATE TABLE IF NOT EXISTS answer_health (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  recent TEXT NOT NULL DEFAULT '' CHECK (length(recent) <= 20 AND recent NOT GLOB '*[^AN]*'),
  missed_since_email INTEGER NOT NULL DEFAULT 0 CHECK (missed_since_email >= 0),
  alert_reason TEXT CHECK (alert_reason IN ('STOPPED','MOSTLY_MISSED')),
  last_email_at INTEGER,
  daily_notice_day TEXT
);

INSERT OR IGNORE INTO answer_health (id) VALUES (1);
