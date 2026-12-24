-- ADR-022. One row per receipt. The ID is random, tied to no session or message, and removed within two days.
-- Rollback: DROP INDEX idx_feedback_receipt; ALTER TABLE anonymous_feedback DROP COLUMN receipt_id;
ALTER TABLE anonymous_feedback ADD COLUMN receipt_id TEXT;
CREATE UNIQUE INDEX idx_feedback_receipt ON anonymous_feedback(receipt_id) WHERE receipt_id IS NOT NULL;
