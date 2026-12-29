// Geeta AI — Operations Repository: Budget Ledger, Session Counters & Anonymous Feedback
// Implements exact DATA_MODEL.md & COST_MODEL.md contracts (ADR-016, FEAF-004, FEAF-012, EVAL-160..185).
import type { SqlDatabase } from "./sqlite-adapter.js";
import type {
  BudgetPool,
  BudgetReservationRow,
  FeedbackRequest,
  ReserveResult,
} from "../shared/types.js";

const HINDI_REPORTS_PER_VERSE_DAY = 20;
/** Daily address codes sit in session_counters beside the hourly session rows, under keys that start with this. */
const ADDRESS_PREFIX = "day:";

export function utcDayString(nowMs = Date.now()): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

export function nextUtcMidnightIso(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  const next = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 0, 0));
  return next.toISOString();
}

export function currentHourWindowStart(nowSec = Math.floor(Date.now() / 1000)): number {
  return Math.floor(nowSec / 3600) * 3600;
}

export class OperationsRepository {
  constructor(private readonly db: SqlDatabase) {}

  /**
   * Atomically reserve milli-Neurons from a pool for a given UTC day.
   * Refuses guided pool if any un-reconciled discrepancy exists (safety pool stays open!).
   * Distinguishes BUSY (open holds fill pool, settled use still fits) vs BUDGET_EXHAUSTED.
   */
  async reserve(params: {
    id: string;
    dayUtc: string;
    pool: BudgetPool;
    amountMilli: number;
    capMilli: number;
    nowSec: number;
  }): Promise<ReserveResult> {
    const { id, dayUtc, pool, amountMilli, capMilli, nowSec } = params;
    if (amountMilli <= 0 || capMilli < 0) {
      return { granted: false, code: "UNAVAILABLE" };
    }

    const res = await this.db.run(
      `INSERT INTO budget_reservations (id, day_utc, pool, reserved, created_at)
       SELECT ?, ?, ?, ?, ?
       WHERE (SELECT COALESCE(SUM(CASE WHEN state IN ('RESERVED','INVOKED') THEN reserved ELSE used END), 0)
              FROM budget_reservations WHERE day_utc = ? AND pool = ?) + ? <= ?
         AND NOT (? = 'guided' AND EXISTS (
           SELECT 1 FROM budget_reservations WHERE discrepancy = 1 AND state <> 'RECONCILED'))
       ON CONFLICT (id) DO NOTHING`,
      [id, dayUtc, pool, amountMilli, nowSec, dayUtc, pool, amountMilli, capMilli, pool]
    );

    if (res.changes === 1) {
      return { granted: true, reservationId: id };
    }

    // Determine exact refusal reason: discrepancy lock -> UNAVAILABLE; open holds -> BUSY; settled >= cap -> BUDGET_EXHAUSTED
    if (pool === "guided") {
      const dispute = await this.db.first<{ cnt: number }>(
        "SELECT COUNT(*) AS cnt FROM budget_reservations WHERE discrepancy = 1 AND state <> 'RECONCILED'"
      );
      if ((dispute?.cnt ?? 0) > 0) {
        return { granted: false, code: "UNAVAILABLE" };
      }
    }

    const totals = await this.db.first<{ settled_used: number; open_reserved: number }>(
      `SELECT
         COALESCE(SUM(CASE WHEN state NOT IN ('RESERVED','INVOKED') THEN used ELSE 0 END), 0) AS settled_used,
         COALESCE(SUM(CASE WHEN state IN ('RESERVED','INVOKED') THEN reserved ELSE 0 END), 0) AS open_reserved
       FROM budget_reservations
       WHERE day_utc = ? AND pool = ?`,
      [dayUtc, pool]
    );

    const settledUsed = totals?.settled_used ?? 0;
    const openReserved = totals?.open_reserved ?? 0;

    if (settledUsed + amountMilli <= capMilli && openReserved > 0) {
      return { granted: false, code: "BUSY", retry_after_s: 5 };
    }

    return {
      granted: false,
      code: "BUDGET_EXHAUSTED",
      resets_at: nextUtcMidnightIso(nowSec * 1000),
    };
  }

  /** Must succeed before the first provider call starts. */
  async invoke(id: string): Promise<boolean> {
    const res = await this.db.run(
      "UPDATE budget_reservations SET state = 'INVOKED' WHERE id = ? AND state = 'RESERVED'",
      [id]
    );
    return res.changes === 1;
  }

  /**
   * Extend an existing reservation to newTotalMilli (idempotent total, not increment).
   * An open dispute stops new guided spending here too, not only in reserve().
   */
  async extend(params: {
    id: string;
    newTotalMilli: number;
    capMilli: number;
  }): Promise<boolean> {
    const row = await this.getReservation(params.id);
    if (!row) return false;
    if (row.reserved >= params.newTotalMilli) return true;

    const res = await this.db.run(
      `UPDATE budget_reservations
       SET reserved = ?
       WHERE id = ? AND state IN ('RESERVED','INVOKED') AND reserved < ?
         AND (SELECT COALESCE(SUM(CASE WHEN state IN ('RESERVED','INVOKED') THEN reserved ELSE used END), 0)
              FROM budget_reservations WHERE day_utc = ? AND pool = ?) - reserved + ? <= ?
         AND NOT (pool = 'guided' AND EXISTS (
           SELECT 1 FROM budget_reservations WHERE discrepancy = 1 AND state <> 'RECONCILED'))`,
      [
        params.newTotalMilli,
        params.id,
        params.newTotalMilli,
        row.day_utc,
        row.pool,
        params.newTotalMilli,
        params.capMilli,
      ]
    );
    return res.changes === 1;
  }

  /**
   * Settle a reservation or apply a late/higher reliable usage report.
   * Guarantees:
   * - Same or lower report never reduces recorded used (EVAL-177).
   * - Higher reliable report raises recorded used (EVAL-178).
   * - Missing/zero/unreliable report on INVOKED charges full reserved amount as SETTLED_UNCONFIRMED;
   *   a later reliable report records reported and never lowers used (EVAL-179).
   * - Any reliable report > reserved marks discrepancy = 1 (EVAL-180).
   */
  async settle(params: {
    id: string;
    reportedMilli: number | null;
    reliable: boolean;
    nowSec: number;
  }): Promise<BudgetReservationRow | null> {
    const row = await this.getReservation(params.id);
    if (!row) return null;

    const { reportedMilli, reliable, nowSec } = params;

    if (row.state === "RESERVED") {
      // Ended before any provider call started -> use 0, SETTLED_CONFIRMED
      if (reliable && (reportedMilli === null || reportedMilli === 0)) {
        await this.db.run(
          `UPDATE budget_reservations
           SET used = 0, reported = 0, state = 'SETTLED_CONFIRMED', settled_at = ?
           WHERE id = ? AND state = 'RESERVED'`,
          [nowSec, row.id]
        );
      } else {
        // Abandoned while RESERVED -> charge full reservation
        await this.db.run(
          `UPDATE budget_reservations
           SET used = reserved, state = 'SETTLED_UNCONFIRMED', settled_at = ?
           WHERE id = ? AND state = 'RESERVED'`,
          [nowSec, row.id]
        );
      }
      return this.getReservation(row.id);
    }

    // Everything below is worked out from the row as it stands inside one statement, never from the read above,
    // so two reports arriving together cannot undo each other. `used`, `reported` and `discrepancy` only go up.
    if (reliable && reportedMilli !== null && reportedMilli > 0) {
      await this.db.run(
        `UPDATE budget_reservations
         SET used = MAX(used, ?),
             reported = MAX(COALESCE(reported, 0), ?),
             discrepancy = CASE WHEN discrepancy = 1 OR ? > reserved THEN 1 ELSE 0 END,
             state = CASE
               WHEN state IN ('INVOKED','SETTLED_UNCONFIRMED') THEN 'SETTLED_CONFIRMED'
               WHEN state = 'RECONCILED' AND ? > used THEN 'SETTLED_CONFIRMED'
               ELSE state
             END,
             settled_at = COALESCE(settled_at, ?)
         WHERE id = ? AND state <> 'RESERVED'`,
        [reportedMilli, reportedMilli, reportedMilli, reportedMilli, nowSec, row.id]
      );
    } else {
      // Unconfirmed / cancelled / missing / zero report -> charge full reserved amount
      await this.db.run(
        `UPDATE budget_reservations
         SET used = reserved, state = 'SETTLED_UNCONFIRMED', settled_at = ?
         WHERE id = ? AND state = 'INVOKED'`,
        [nowSec, row.id]
      );
    }

    return this.getReservation(row.id);
  }

  /** Settle abandoned RESERVED/INVOKED rows older than cutoffSec at their full reserved amount (EVAL-183). */
  async settleAbandoned(cutoffSec: number, nowSec: number): Promise<number> {
    const res = await this.db.run(
      `UPDATE budget_reservations
       SET used = reserved, state = 'SETTLED_UNCONFIRMED', settled_at = ?
       WHERE state IN ('RESERVED','INVOKED') AND created_at <= ?`,
      [nowSec, cutoffSec]
    );
    return res.changes;
  }

  /** Close one row after a person has looked at it. Its 30 days start now, however old the row is. */
  async reconcile(id: string, nowSec = Math.floor(Date.now() / 1000)): Promise<boolean> {
    const res = await this.db.run(
      `UPDATE budget_reservations SET state = 'RECONCILED', settled_at = ?
       WHERE id = ? AND state IN ('SETTLED_CONFIRMED','SETTLED_UNCONFIRMED')`,
      [nowSec, id]
    );
    return res.changes === 1;
  }

  /**
   * Close the rows that need no person: the provider reported their cost and it fitted. Waits until their day has been
   * over for 24 hours, in case a report comes late. Rows without a report, and disputes, stay open (DATA_MODEL.md).
   */
  async closeConfirmed(nowSec: number): Promise<number> {
    const res = await this.db.run(
      `UPDATE budget_reservations SET state = 'RECONCILED', settled_at = ?
       WHERE state = 'SETTLED_CONFIRMED' AND discrepancy = 0 AND day_utc < ?`,
      [nowSec, utcDayString((nowSec - 86_400) * 1000)]
    );
    return res.changes;
  }

  /** Rows that nobody has closed 30 days after they were settled. */
  async countOverdue(nowSec: number): Promise<number> {
    const row = await this.db.first<{ n: number }>(
      "SELECT COUNT(*) AS n FROM budget_reservations WHERE state <> 'RECONCILED' AND settled_at <= ?",
      [nowSec - 30 * 86_400]
    );
    return row?.n ?? 0;
  }

  async cleanupOldReconciled(cutoffSec: number): Promise<number> {
    const res = await this.db.run(
      "DELETE FROM budget_reservations WHERE state = 'RECONCILED' AND settled_at IS NOT NULL AND settled_at <= ?",
      [cutoffSec]
    );
    return res.changes;
  }

  /**
   * Whether chat can reserve and count, for the public health answer. Throws when a table that chat writes to is missing.
   * An open dispute stops answers although every table is there.
   */
  async canAnswer(): Promise<boolean> {
    const row = await this.db.first<{ disputed: number }>(
      `SELECT EXISTS (SELECT 1 FROM budget_reservations WHERE discrepancy = 1 AND state <> 'RECONCILED') AS disputed,
              (SELECT attempts + turns FROM session_counters LIMIT 1) AS counted`
    );
    if (!row) throw new Error("NO_OPS_DATABASE");
    return row.disputed === 0;
  }

  /** What the deletions below would remove now. Lets a person look before the first one. */
  async countOldRows(p: { ledgerSec: number; sessionSec: number; feedbackDay: string }): Promise<{ ledger: number; sessions: number; feedback: number }> {
    const row = await this.db.first<{ ledger: number; sessions: number; feedback: number }>(
      `SELECT (SELECT COUNT(*) FROM budget_reservations WHERE state = 'RECONCILED' AND settled_at <= ?) AS ledger,
              (SELECT COUNT(*) FROM session_counters WHERE window_start <= ?) AS sessions,
              (SELECT COUNT(*) FROM anonymous_feedback WHERE day_utc < ?) AS feedback`,
      [p.ledgerSec, p.sessionSec, p.feedbackDay]
    );
    return { ledger: row?.ledger ?? 0, sessions: row?.sessions ?? 0, feedback: row?.feedback ?? 0 };
  }

  /** Calls that cost more than was reserved for them and wait for a person. */
  async openDisputes(): Promise<{ count: number; newestAt: number }> {
    const row = await this.db.first<{ count: number; newest: number | null }>(
      "SELECT COUNT(*) AS count, MAX(settled_at) AS newest FROM budget_reservations WHERE discrepancy = 1 AND state <> 'RECONCILED'"
    );
    return { count: row?.count ?? 0, newestAt: row?.newest ?? 0 };
  }

  /** One more message today from the address behind this keyed code. Returns the day's counts, this one included. */
  async countAddressMessage(code: string, dayStart: number): Promise<{ messages: number; answers: number }> {
    const row = await this.db.first<{ attempts: number; turns: number }>(
      `INSERT INTO session_counters (session_hash, window_start, attempts, turns) VALUES (?, ?, 1, 0)
       ON CONFLICT (session_hash, window_start) DO UPDATE SET attempts = attempts + 1
       RETURNING attempts, turns`,
      [ADDRESS_PREFIX + code, dayStart]
    );
    if (!row) throw new Error("NO_ADDRESS_COUNT");
    return { messages: row.attempts, answers: row.turns };
  }

  async countAddressAnswer(code: string, dayStart: number): Promise<void> {
    await this.db.run("UPDATE session_counters SET turns = turns + 1 WHERE session_hash = ? AND window_start = ?", [
      ADDRESS_PREFIX + code,
      dayStart,
    ]);
  }

  /** The codes are useless after their day, and this deletes them. The range keeps the search inside the primary key. */
  async deleteOldAddressCodes(cutoffSec: number): Promise<number> {
    const res = await this.db.run(
      "DELETE FROM session_counters WHERE session_hash >= 'day:' AND session_hash < 'day;' AND window_start <= ?",
      [cutoffSec]
    );
    return res.changes;
  }

  /** Session rows hold a hash and an hour. They go once that hour is 24 hours old. */
  async deleteOldSessions(cutoffSec: number): Promise<number> {
    const res = await this.db.run("DELETE FROM session_counters WHERE window_start <= ?", [cutoffSec]);
    return res.changes;
  }

  async deleteOldFeedback(beforeDayUtc: string): Promise<number> {
    const res = await this.db.run("DELETE FROM anonymous_feedback WHERE day_utc < ?", [beforeDayUtc]);
    return res.changes;
  }

  async getReservation(id: string): Promise<BudgetReservationRow | null> {
    return this.db.first<BudgetReservationRow>(
      "SELECT id, day_utc, pool, reserved, used, reported, state, discrepancy, created_at, settled_at FROM budget_reservations WHERE id = ?",
      [id]
    );
  }

  async getDayPoolSummary(dayUtc: string, pool: BudgetPool): Promise<{
    committedMilli: number;
    settledUsedMilli: number;
    openReservedMilli: number;
    hasUnreconciledDiscrepancy: boolean;
  }> {
    const row = await this.db.first<{
      committed: number;
      settled_used: number;
      open_reserved: number;
    }>(
      `SELECT
         COALESCE(SUM(CASE WHEN state IN ('RESERVED','INVOKED') THEN reserved ELSE used END), 0) AS committed,
         COALESCE(SUM(CASE WHEN state NOT IN ('RESERVED','INVOKED') THEN used ELSE 0 END), 0) AS settled_used,
         COALESCE(SUM(CASE WHEN state IN ('RESERVED','INVOKED') THEN reserved ELSE 0 END), 0) AS open_reserved
       FROM budget_reservations
       WHERE day_utc = ? AND pool = ?`,
      [dayUtc, pool]
    );
    const dispute = await this.db.first<{ cnt: number }>(
      "SELECT COUNT(*) AS cnt FROM budget_reservations WHERE discrepancy = 1 AND state <> 'RECONCILED'"
    );
    return {
      committedMilli: row?.committed ?? 0,
      settledUsedMilli: row?.settled_used ?? 0,
      openReservedMilli: row?.open_reserved ?? 0,
      hasUnreconciledDiscrepancy: (dispute?.cnt ?? 0) > 0,
    };
  }

  /** Increment session attempt counter; returns whether attempt is allowed within maxAttempts. */
  async recordSessionAttempt(
    sessionHash: string,
    windowStart: number,
    maxAttempts: number
  ): Promise<{ allowed: boolean; attempts: number; turns: number }> {
    await this.db.run(
      `INSERT INTO session_counters (session_hash, window_start, attempts, turns)
       VALUES (?, ?, 0, 0)
       ON CONFLICT (session_hash, window_start) DO NOTHING`,
      [sessionHash, windowStart]
    );
    const upd = await this.db.run(
      `UPDATE session_counters
       SET attempts = attempts + 1
       WHERE session_hash = ? AND window_start = ? AND attempts < ?`,
      [sessionHash, windowStart, maxAttempts]
    );
    const row = await this.db.first<{ attempts: number; turns: number }>(
      "SELECT attempts, turns FROM session_counters WHERE session_hash = ? AND window_start = ?",
      [sessionHash, windowStart]
    );
    return {
      allowed: upd.changes === 1,
      attempts: row?.attempts ?? maxAttempts,
      turns: row?.turns ?? 0,
    };
  }

  /** Increment admitted guidance turn counter at step 8 only (EVAL-185). */
  async recordSessionTurn(
    sessionHash: string,
    windowStart: number,
    maxTurns: number
  ): Promise<{ allowed: boolean; turns: number }> {
    await this.db.run(
      `INSERT INTO session_counters (session_hash, window_start, attempts, turns)
       VALUES (?, ?, 0, 0)
       ON CONFLICT (session_hash, window_start) DO NOTHING`,
      [sessionHash, windowStart]
    );
    const upd = await this.db.run(
      `UPDATE session_counters
       SET turns = turns + 1
       WHERE session_hash = ? AND window_start = ? AND turns < ?`,
      [sessionHash, windowStart, maxTurns]
    );
    const row = await this.db.first<{ turns: number }>(
      "SELECT turns FROM session_counters WHERE session_hash = ? AND window_start = ?",
      [sessionHash, windowStart]
    );
    return { allowed: upd.changes === 1, turns: row?.turns ?? maxTurns };
  }

  async checkSessionTurnsRemaining(
    sessionHash: string,
    windowStart: number,
    maxTurns: number
  ): Promise<boolean> {
    const row = await this.db.first<{ turns: number }>(
      "SELECT turns FROM session_counters WHERE session_hash = ? AND window_start = ?",
      [sessionHash, windowStart]
    );
    return (row?.turns ?? 0) < maxTurns;
  }

  async recordFeedback(dayUtc: string, fb: FeedbackRequest): Promise<void> {
    await this.db.run(
      `INSERT INTO anonymous_feedback (day_utc, rating, reason, lang, corpus_version, model_version)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [dayUtc, fb.rating, fb.reason ?? null, fb.lang, fb.corpus_version, fb.model_version]
    );
  }
  /** Counts one "this Hindi looks wrong". Past the cap a day's count stops rising and costs no more writes. */
  async recordHindiReport(dayUtc: string, verseId: string): Promise<void> {
    await this.db.run(
      `INSERT INTO hindi_reports (day_utc, verse_id, lang) VALUES (?, ?, 'hi')
       ON CONFLICT (day_utc, verse_id, lang) DO UPDATE SET n = hindi_reports.n + 1
       WHERE hindi_reports.n < ${HINDI_REPORTS_PER_VERSE_DAY}`,
      [dayUtc, verseId]
    );
  }
}
