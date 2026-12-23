// DISPOSABLE G1-F experiment code. Two implementations of the BudgetGuard port.

export type Pool = "guided" | "safety";
export const CAPS: Record<Pool, number> = { guided: 8_000_000, safety: 1_000_000 }; // milli-Neurons
export interface Guard {
  reserve(id: string, pool: Pool, amount: number, day: string): Promise<boolean>;
  settle(id: string, pool: Pool, day: string, reserved: number, used: number): Promise<void>;
}

/** COST_MODEL and DATA_MODEL as published: one counter row, reserve by conditional UPDATE, settle by difference. */
export const specGuard = (db: D1Database, caps = CAPS): Guard => ({
  async reserve(_id, pool, amount, day) {
    const [, r] = await db.batch([
      db.prepare("INSERT OR IGNORE INTO budget_counters(day_utc,pool,cap) VALUES(?,?,?)").bind(day, pool, caps[pool]),
      db
        .prepare("UPDATE budget_counters SET used = used + ?1 WHERE day_utc = ?2 AND pool = ?3 AND used + ?1 <= cap")
        .bind(amount, day, pool),
    ]);
    return r?.meta.changes === 1;
  },
  async settle(_id, pool, day, reserved, used) {
    await db
      .prepare("UPDATE budget_counters SET used = used - ?1 + ?2 WHERE day_utc = ?3 AND pool = ?4")
      .bind(reserved, used, day, pool)
      .run();
  },
});

/** Proposed correction: one row per reservation. Reserve and settle are each one idempotent statement. */
export const LEDGER_SQL = `CREATE TABLE IF NOT EXISTS budget_reservations (
  id TEXT PRIMARY KEY,
  day_utc TEXT NOT NULL,
  pool TEXT NOT NULL CHECK (pool IN ('guided','safety')),
  amount INTEGER NOT NULL CHECK (amount >= 0),
  settled INTEGER NOT NULL DEFAULT 0 CHECK (settled IN (0,1))
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS idx_reservations_day ON budget_reservations(day_utc, pool, amount);`;
export const ledgerGuard = (db: D1Database, caps = CAPS): Guard => ({
  async reserve(id, pool, amount, day) {
    const r = await db
      .prepare(
        `INSERT INTO budget_reservations(id,day_utc,pool,amount)
         SELECT ?1,?2,?3,?4 WHERE ?4 + (SELECT COALESCE(SUM(amount),0) FROM budget_reservations WHERE day_utc=?2 AND pool=?3) <= ?5
         ON CONFLICT(id) DO NOTHING`,
      )
      .bind(id, day, pool, amount, caps[pool])
      .run();
    return r.meta.changes > 0;
  },
  async settle(id, _pool, _day, _reserved, used) {
    await db
      .prepare("UPDATE budget_reservations SET amount=?1, settled=1 WHERE id=?2 AND settled=0")
      .bind(used, id)
      .run();
  },
});
