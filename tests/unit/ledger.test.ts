import { describe, it, expect } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { NodeSqlAdapter } from "../../src/data/sqlite-adapter.js";
import { initOperationsDatabase } from "../../src/data/corpus-builder.js";
import { OperationsRepository } from "../../src/data/ops-repo.js";

async function makeOps() {
  const db = new NodeSqlAdapter(new DatabaseSync(":memory:"));
  await initOperationsDatabase(db);
  return { db, ops: new OperationsRepository(db) };
}

describe("Budget Reservation Ledger (DATA_MODEL.md & ADR-016)", () => {
  it("enforces pool cap and distinguishes BUSY vs BUDGET_EXHAUSTED (EVAL-160, EVAL-161, EVAL-184)", async () => {
    const { ops } = await makeOps();
    const day = "2026-12-27";
    const cap = 8_000_000; // 8,000 Neurons in milli-Neurons

    // 200 concurrent attempts of 200 Neurons each -> at most 40 granted (EVAL-161)
    let granted = 0;
    const ids: string[] = [];
    for (let i = 0; i < 200; i++) {
      const r = await ops.reserve({
        id: `r-${i}`,
        dayUtc: day,
        pool: "guided",
        amountMilli: 200_000,
        capMilli: cap,
        nowSec: 1_700_000_000,
      });
      if (r.granted) {
        granted++;
        ids.push(`r-${i}`);
      } else {
        // Because all 40 are still open RESERVED holds, settled used = 0 -> BUSY, not BUDGET_EXHAUSTED! (EVAL-184)
        expect(r.code).toBe("BUSY");
        expect(r.retry_after_s).toBeGreaterThan(0);
      }
    }
    expect(granted).toBe(40);

    // Settle all 40 at 195 Neurons each -> 7,800 settled; 200 Neurons left; 201 fails with BUDGET_EXHAUSTED (EVAL-160)
    for (const id of ids) {
      await ops.invoke(id);
      await ops.settle({ id, reportedMilli: 195_000, reliable: true, nowSec: 1_700_000_010 });
    }
    const exhausted = await ops.reserve({
      id: "r-over",
      dayUtc: day,
      pool: "guided",
      amountMilli: 201_000,
      capMilli: cap,
      nowSec: 1_700_000_020,
    });
    expect(exhausted.granted).toBe(false);
    expect(exhausted.code).toBe("BUDGET_EXHAUSTED");
    expect(exhausted.resets_at).toBeTruthy();
  });

  it("handles duplicate, lower, higher, missing/zero, and overbilling discrepancy reports (EVAL-177..180, EVAL-183)", async () => {
    const { ops } = await makeOps();
    const day = "2026-12-27";

    // Reserve 200 Neurons, invoke, settle with 150
    await ops.reserve({ id: "t1", dayUtc: day, pool: "guided", amountMilli: 200_000, capMilli: 8_000_000, nowSec: 100 });
    await ops.invoke("t1");
    let row = await ops.settle({ id: "t1", reportedMilli: 150_000, reliable: true, nowSec: 105 });
    expect(row?.used).toBe(150_000);
    expect(row?.state).toBe("SETTLED_CONFIRMED");

    // Duplicate & lower reports do NOT lower used (EVAL-177)
    row = await ops.settle({ id: "t1", reportedMilli: 150_000, reliable: true, nowSec: 106 });
    expect(row?.used).toBe(150_000);
    row = await ops.settle({ id: "t1", reportedMilli: 90_000, reliable: true, nowSec: 107 });
    expect(row?.used).toBe(150_000);

    // Higher reliable report raises used (EVAL-178)
    row = await ops.settle({ id: "t1", reportedMilli: 180_000, reliable: true, nowSec: 108 });
    expect(row?.used).toBe(180_000);

    // Cancelled / zero report charges full reservation; later lower report never lowers charge (EVAL-179)
    await ops.reserve({ id: "t2", dayUtc: day, pool: "guided", amountMilli: 200_000, capMilli: 8_000_000, nowSec: 110 });
    await ops.invoke("t2");
    row = await ops.settle({ id: "t2", reportedMilli: null, reliable: false, nowSec: 115 });
    expect(row?.used).toBe(200_000);
    expect(row?.state).toBe("SETTLED_UNCONFIRMED");
    row = await ops.settle({ id: "t2", reportedMilli: 80_000, reliable: true, nowSec: 120 });
    expect(row?.used).toBe(200_000);
    expect(row?.reported).toBe(80_000);
    expect(row?.state).toBe("SETTLED_CONFIRMED");

    // Overbilling discrepancy locks guided pool while safety pool still works (EVAL-180)
    await ops.reserve({ id: "t3", dayUtc: day, pool: "guided", amountMilli: 200_000, capMilli: 8_000_000, nowSec: 130 });
    await ops.invoke("t3");
    row = await ops.settle({ id: "t3", reportedMilli: 330_000, reliable: true, nowSec: 135 });
    expect(row?.discrepancy).toBe(1);
    expect(row?.used).toBe(330_000);

    const guidedLocked = await ops.reserve({ id: "t4", dayUtc: day, pool: "guided", amountMilli: 10_000, capMilli: 8_000_000, nowSec: 140 });
    expect(guidedLocked.granted).toBe(false);
    expect(guidedLocked.code).toBe("UNAVAILABLE");

    const safetyOpen = await ops.reserve({ id: "t5", dayUtc: day, pool: "safety", amountMilli: 10_000, capMilli: 1_000_000, nowSec: 140 });
    expect(safetyOpen.granted).toBe(true);

    // Abandoned reservation settled at full reserved amount (EVAL-183)
    const settledCount = await ops.settleAbandoned(200, 500);
    expect(settledCount).toBe(1);
    expect((await ops.getReservation("t5"))?.used).toBe(10_000);
  });

  it("closes what needs no person a day after its day, and starts the 30 days when a row is closed", async () => {
    const { db, ops } = await makeOps();
    const DAY = 86_400;
    const now = Date.UTC(2026, 11, 30, 12) / 1000;
    const add = (id: string, day: string, state: string, discrepancy = 0) =>
      db.run(
        "INSERT INTO budget_reservations (id, day_utc, pool, reserved, used, state, discrepancy, created_at, settled_at) VALUES (?, ?, 'guided', 10, 5, ?, ?, ?, ?)",
        [id, day, state, discrepancy, now - 40 * DAY, now - 40 * DAY]
      );
    await add("fits", "2026-12-28", "SETTLED_CONFIRMED");
    await add("yesterday", "2026-12-29", "SETTLED_CONFIRMED");
    await add("no-report", "2026-11-20", "SETTLED_UNCONFIRMED");
    await add("disputed", "2026-11-20", "SETTLED_CONFIRMED", 1);

    expect(await ops.closeConfirmed(now)).toBe(1);
    expect((await ops.getReservation("fits"))?.state).toBe("RECONCILED");
    expect(await ops.countOverdue(now)).toBe(3);

    // Looked at today, so it is kept for another 30 days and not deleted by the next run.
    await ops.reconcile("disputed", now);
    expect(await ops.cleanupOldReconciled(now - 30 * DAY)).toBe(0);
    expect(await ops.cleanupOldReconciled(now)).toBe(2);
    expect(await ops.countOverdue(now)).toBe(2);
  });
});
