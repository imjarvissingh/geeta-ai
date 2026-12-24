/** Operations database: budget ledger, session counters, feedback and their retention. docs/DATA_MODEL.md. */
import type { FeedbackReason } from "../../contracts/api.ts";
import { LIMITS } from "../../contracts/limits.ts";
import type { Receipt } from "../guard/session.ts";
import type { BudgetGuard, BudgetRefusal, Clock, Pool, SessionCounters } from "../ports.ts";

const COMMITTED = `SELECT COALESCE(SUM(CASE WHEN state IN ('RESERVED','INVOKED') THEN reserved ELSE used END), 0)
  FROM budget_reservations WHERE day_utc = ?2 AND pool = ?3`;
const DISPUTED = "SELECT 1 FROM budget_reservations WHERE discrepancy = 1 AND state <> 'RECONCILED'";
export const LEDGER = {
  reserve: `INSERT INTO budget_reservations (id, day_utc, pool, reserved, created_at)
    SELECT ?1, ?2, ?3, ?4, ?6 WHERE (${COMMITTED}) + ?4 <= ?5 AND NOT (?3 = 'guided' AND EXISTS (${DISPUTED}))
    ON CONFLICT (id) DO NOTHING`,
  invoke: "UPDATE budget_reservations SET state = 'INVOKED' WHERE id = ?1 AND state = 'RESERVED'",
  extend: `UPDATE budget_reservations SET reserved = ?4 WHERE id = ?1 AND state IN ('RESERVED','INVOKED') AND reserved < ?4
    AND (${COMMITTED}) - reserved + ?4 <= ?5 AND NOT (?3 = 'guided' AND EXISTS (${DISPUTED}))`,
  settle: `UPDATE budget_reservations SET
    used = CASE WHEN ?2 > 0 THEN MAX(used, ?2) WHEN state = 'RESERVED' THEN 0 ELSE reserved END,
    reported = CASE WHEN ?2 > 0 THEN ?2 WHEN state = 'RESERVED' THEN 0 END,
    discrepancy = CASE WHEN ?2 > reserved THEN 1 ELSE discrepancy END,
    state = CASE WHEN ?2 > 0 OR state = 'RESERVED' THEN 'SETTLED_CONFIRMED' ELSE 'SETTLED_UNCONFIRMED' END,
    settled_at = ?3
    WHERE id = ?1 AND (state IN ('RESERVED','INVOKED') OR ?2 > COALESCE(reported, 0))`,
  /** Why a request was refused. Rows open longer than any live request count as used. */
  explain: `SELECT COALESCE(SUM(CASE WHEN state IN ('RESERVED','INVOKED') THEN
      CASE WHEN created_at < ?3 THEN reserved ELSE 0 END ELSE used END), 0) AS spent,
    EXISTS (${DISPUTED}) AS disputed FROM budget_reservations WHERE day_utc = ?1 AND pool = ?2`,
  sweep: `UPDATE budget_reservations SET used = reserved, state = 'SETTLED_UNCONFIRMED', settled_at = ?1
    WHERE state IN ('RESERVED','INVOKED') AND created_at < ?2`,
  close: `UPDATE budget_reservations SET state = 'RECONCILED'
    WHERE state = 'SETTLED_CONFIRMED' AND discrepancy = 0 AND day_utc <= ?1`,
  expire: "DELETE FROM budget_reservations WHERE state = 'RECONCILED' AND day_utc < ?1",
};
const STALE_S = 300;
const BUSY_RETRY_S = 10;
const DAY_MS = 86_400_000;

const seconds = (clock: Clock) => Math.floor(clock.now() / 1000);
export const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function d1Budget(db: D1Database, caps: Record<Pool, number>, clock: Clock): BudgetGuard {
  const run = async (sql: string, ...args: unknown[]) =>
    (
      await db
        .prepare(sql)
        .bind(...args)
        .run()
    ).meta.changes > 0;
  const refusal = async (pool: Pool, day: string, amount: number): Promise<BudgetRefusal> => {
    const row = await db
      .prepare(LEDGER.explain)
      .bind(day, pool, seconds(clock) - STALE_S)
      .first<{ spent: number; disputed: number }>();
    if (!row || (pool === "guided" && row.disputed)) return { granted: false, reason: "UNAVAILABLE" };
    if (row.spent + amount <= caps[pool]) return { granted: false, reason: "BUSY", retryAfterS: BUSY_RETRY_S };
    const resetsAt = new Date(Date.parse(`${utcDay(clock.now())}T00:00:00Z`) + DAY_MS).toISOString();
    return { granted: false, reason: "BUDGET_EXHAUSTED", resetsAt };
  };
  const closed = { granted: false, reason: "UNAVAILABLE" } as const;

  return {
    async reserve({ pool, milliNeurons }) {
      if (!Number.isInteger(milliNeurons) || milliNeurons <= 0) return closed;
      const reservation = { id: crypto.randomUUID(), day: utcDay(clock.now()), pool };
      try {
        const { id, day } = reservation;
        return (await run(LEDGER.reserve, id, day, pool, milliNeurons, caps[pool], seconds(clock)))
          ? { granted: true, reservation }
          : await refusal(pool, day, milliNeurons);
      } catch {
        return closed;
      }
    },
    invoke: (r) => run(LEDGER.invoke, r.id).catch(() => false),
    async extend(r, total) {
      if (!Number.isInteger(total) || total <= 0) return closed;
      try {
        return (await run(LEDGER.extend, r.id, r.day, r.pool, total, caps[r.pool]))
          ? { granted: true }
          : await refusal(r.pool, r.day, total);
      } catch {
        return closed;
      }
    },
    async settle(r, reported) {
      await run(LEDGER.settle, r.id, reported, seconds(clock));
    },
  };
}

export function d1Counters(db: D1Database, clock: Clock): SessionCounters {
  const hour = () => Math.floor(clock.now() / 3_600_000) * 3600;
  return {
    async attempt(hash) {
      const row = await db
        .prepare(
          `INSERT INTO session_counters (session_hash, window_start, attempts) VALUES (?1, ?2, 1)
           ON CONFLICT DO UPDATE SET attempts = attempts + 1 WHERE attempts < ?3 RETURNING turns`,
        )
        .bind(hash, hour(), LIMITS.attemptsPerHour)
        .first<{ turns: number }>();
      return row && row.turns < LIMITS.turnsPerHour
        ? { allowed: true }
        : { allowed: false, retryAfterS: Math.max(1, hour() + 3600 - seconds(clock)) };
    },
    async turn(hash) {
      const r = await db
        .prepare(
          `INSERT INTO session_counters (session_hash, window_start, turns) VALUES (?1, ?2, 1)
           ON CONFLICT DO UPDATE SET turns = turns + 1 WHERE turns < ?3`,
        )
        .bind(hash, hour(), LIMITS.turnsPerHour)
        .run();
      return r.meta.changes > 0;
    },
  };
}

export async function saveFeedback(
  db: D1Database,
  clock: Clock,
  f: { rating: "helpful" | "not_helpful"; reason: FeedbackReason | null; receipt: Receipt },
) {
  await db
    .prepare(
      `INSERT INTO anonymous_feedback (day_utc, rating, reason, lang, corpus_version, model_version, receipt_id)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT DO NOTHING`,
    )
    .bind(utcDay(clock.now()), f.rating, f.reason, f.receipt.lang, f.receipt.corpus, f.receipt.model, f.receipt.id)
    .run();
}

/** Hourly job. Every step is safe to repeat. Returns counts that a maintainer must act on. */
export async function maintain(db: D1Database, clock: Clock): Promise<{ disputed: number; overdue: number }> {
  const now = seconds(clock);
  const ago = (days: number) => utcDay(clock.now() - days * DAY_MS);
  await db.batch([
    db.prepare(LEDGER.sweep).bind(now, now - STALE_S),
    db.prepare(LEDGER.close).bind(ago(2)), // the day has been over for at least 24 hours
    db.prepare(LEDGER.expire).bind(ago(30)),
    db.prepare("DELETE FROM session_counters WHERE window_start < ?1").bind(now - 86_400),
    // A receipt lives for an hour, so its ID has done its work within two days.
    db
      .prepare("UPDATE anonymous_feedback SET receipt_id = NULL WHERE receipt_id IS NOT NULL AND day_utc < ?1")
      .bind(ago(1)),
    db.prepare("DELETE FROM anonymous_feedback WHERE day_utc < ?1").bind(ago(180)),
  ]);
  const row = await db
    .prepare(
      `SELECT COALESCE(SUM(discrepancy), 0) AS disputed, COALESCE(SUM(day_utc < ?1), 0) AS overdue
       FROM budget_reservations WHERE state <> 'RECONCILED'`,
    )
    .bind(ago(30))
    .first<{ disputed: number; overdue: number }>();
  return row ?? { disputed: 0, overdue: 0 };
}
