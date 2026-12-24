/** ADR-016 and ADR-017 on local D1. Remote D1 behaves differently under load and is not covered. */
import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { d1Budget, d1Counters, maintain } from "../../src/worker/adapters/d1-ops.ts";
import type { Pool, Reservation } from "../../src/worker/ports.ts";
import { databases, HOUR, NOON, reservations, wipe } from "../harness.ts";

const { mf, ops } = await databases(false);
after(() => mf.dispose());
const clock = { at: NOON, now: () => clock.at };
beforeEach(async () => {
  clock.at = NOON;
  await wipe(ops);
});
const guard = (guided = 1000, safety = 1000) => d1Budget(ops, { guided, safety }, clock);
async function open(g: ReturnType<typeof guard>, milliNeurons: number, pool: Pool = "guided"): Promise<Reservation> {
  const r = await g.reserve({ pool, milliNeurons });
  assert.ok(r.granted, JSON.stringify(r));
  assert.ok(await g.invoke(r.reservation));
  return r.reservation;
}
const row = async () => {
  const [r] = await reservations(ops);
  return r && [r.reserved, r.used, r.reported, r.state, r.discrepancy];
};
const refused = async (g: ReturnType<typeof guard>, milliNeurons: number, pool: Pool = "guided") => {
  const r = await g.reserve({ pool, milliNeurons });
  return r.granted ? "granted" : r.reason;
};

test("EVAL-177/178 duplicate and lower reports change nothing; a higher one raises use", async () => {
  const g = guard();
  const r = await open(g, 200);
  await g.settle(r, 150);
  await g.settle(r, 150);
  await g.settle(r, 20);
  await g.settle(r, null);
  assert.deepEqual(await row(), [200, 150, 150, "SETTLED_CONFIRMED", 0]);
  await g.settle(r, 180);
  assert.deepEqual(await row(), [200, 180, 180, "SETTLED_CONFIRMED", 0]);
});

test("EVAL-179 a missing or zero report charges the reservation; a later one never lowers it", async () => {
  for (const missing of [null, 0]) {
    await wipe(ops);
    const g = guard();
    const r = await open(g, 200);
    await g.settle(r, missing);
    assert.deepEqual(await row(), [200, 200, null, "SETTLED_UNCONFIRMED", 0]);
    await g.settle(r, 150);
    assert.deepEqual(await row(), [200, 200, 150, "SETTLED_CONFIRMED", 0]);
  }
});

test("verified non-invocation is free", async () => {
  const g = guard();
  const r = await g.reserve({ pool: "guided", milliNeurons: 200 });
  assert.ok(r.granted);
  await g.settle(r.reservation, null);
  assert.deepEqual(await row(), [200, 0, 0, "SETTLED_CONFIRMED", 0]);
});

test("EVAL-180 an overage is recorded above the cap and stops guidance until reconciled; safety continues", async () => {
  const g = guard(8_000_000, 1_000_000);
  await g.settle(await open(g, 7_800_000), 7_800_000);
  const r = await open(g, 200_000);
  await g.settle(r, 330_000);
  const rows = await reservations(ops);
  assert.equal(
    rows.reduce((n, x) => n + x.used, 0),
    8_130_000,
  );
  assert.equal(await refused(g, 1), "UNAVAILABLE");
  clock.at += 24 * HOUR;
  assert.equal(await refused(g, 1), "UNAVAILABLE", "a new day does not clear a dispute");
  assert.equal(await refused(g, 75_000, "safety"), "granted");
  await ops.prepare("UPDATE budget_reservations SET state = 'RECONCILED' WHERE discrepancy = 1").run(); // a person decided
  assert.equal(await refused(g, 1), "granted");
});

test("staged extension is absolute, repeatable and capped; not after settlement", async () => {
  const g = guard();
  const r = await open(g, 100);
  assert.ok((await g.extend(r, 400)).granted);
  assert.equal((await reservations(ops))[0]?.reserved, 400);
  await open(g, 500);
  const over = await g.extend(r, 501);
  assert.equal(over.granted, false);
  assert.ok((await g.extend(r, 500)).granted);
  await g.settle(r, 90);
  assert.equal((await g.extend(r, 600)).granted, false);
});

test("EVAL-184 BUSY for held budget, BUDGET_EXHAUSTED for spent budget", async () => {
  const g = guard();
  const r = await open(g, 900);
  const busy = await g.reserve({ pool: "guided", milliNeurons: 200 });
  assert.deepEqual(busy, { granted: false, reason: "BUSY", retryAfterS: 10 });
  await g.settle(r, 100);
  assert.equal(await refused(g, 200), "granted");
  await g.settle(await open(g, 700), 700);
  const spent = await g.reserve({ pool: "guided", milliNeurons: 300 });
  assert.deepEqual(spent, { granted: false, reason: "BUDGET_EXHAUSTED", resetsAt: "2026-12-25T00:00:00.000Z" });
});

test("cap reduction loses nothing and refuses new work", async () => {
  const r = await open(guard(1000), 900);
  const low = guard(500);
  await low.settle(r, 800);
  assert.equal(await refused(low, 1), "BUDGET_EXHAUSTED");
  assert.equal((await reservations(ops))[0]?.used, 800);
});

test("EVAL-183 an abandoned reservation is swept at its full amount; a late report still counts", async () => {
  const g = guard();
  const r = await open(g, 200);
  await maintain(ops, clock);
  assert.equal((await reservations(ops))[0]?.state, "INVOKED", "a live request is left alone");
  clock.at += 301_000;
  await maintain(ops, clock);
  assert.deepEqual(await row(), [200, 200, null, "SETTLED_UNCONFIRMED", 0]);
  await g.settle(r, 250);
  assert.deepEqual(await row(), [200, 250, 250, "SETTLED_CONFIRMED", 1]);
  assert.deepEqual(await maintain(ops, clock), { disputed: 1, overdue: 0 });
});

test("UTC rollover: a turn settles on the day it was reserved", async () => {
  clock.at = Date.parse("2026-12-24T23:59:59Z");
  const g = guard();
  const r = await open(g, 1000);
  assert.equal(await refused(g, 1), "BUSY");
  clock.at += 2000;
  assert.equal(await refused(g, 1000), "granted");
  await g.settle(r, 7);
  const { results } = await ops.prepare("SELECT day_utc AS d, used FROM budget_reservations ORDER BY 1").all();
  assert.deepEqual(results, [
    { d: "2026-12-24", used: 7 },
    { d: "2026-12-25", used: 0 },
  ]);
});

test("retention: settled rows close and expire; unconfirmed and disputed rows stay and are reported", async () => {
  const g = guard();
  await g.settle(await open(g, 10), 5); // ordinary
  await g.settle(await open(g, 11), null); // unconfirmed
  await g.settle(await open(g, 12), 20); // disputed
  await d1Counters(ops, clock).attempt("h");
  clock.at += 24 * HOUR;
  await maintain(ops, clock);
  assert.equal((await reservations(ops)).filter((r) => r.state === "RECONCILED").length, 0, "too early to close");
  clock.at += 24 * HOUR;
  await maintain(ops, clock);
  assert.deepEqual(
    (await reservations(ops)).filter((r) => r.state === "RECONCILED").map((r) => r.reserved),
    [10],
  );
  clock.at += 31 * 24 * HOUR;
  assert.deepEqual(await maintain(ops, clock), { disputed: 1, overdue: 2 });
  assert.deepEqual((await reservations(ops)).map((r) => r.reserved).sort(), [11, 12]);
  assert.equal(await ops.prepare("SELECT count(*) AS n FROM session_counters").first("n"), 0);
});

test("200 parallel staged turns never hold more than the cap", async () => {
  const cap = 2_000_000;
  const g = guard(cap);
  let peak = 0;
  let admitted = 0;
  const held = async () => {
    const n = await ops
      .prepare(
        "SELECT SUM(CASE WHEN state IN ('RESERVED','INVOKED') THEN reserved ELSE used END) AS n FROM budget_reservations",
      )
      .first<number>("n");
    peak = Math.max(peak, n ?? 0);
  };
  await Promise.all(
    Array.from({ length: 200 }, async (_, i) => {
      const r = await g.reserve({ pool: "guided", milliNeurons: 80_000 });
      if (!r.granted) return;
      admitted++;
      await g.invoke(r.reservation);
      const more = (await g.extend(r.reservation, 400_000)).granted;
      await held();
      await g.settle(r.reservation, [null, 0, more ? 390_000 : 79_000, 5000][i % 4] ?? null);
      await held();
    }),
  );
  assert.ok(admitted >= 25 && admitted < 200, `${admitted}`);
  assert.ok(peak > 0 && peak <= cap, `${peak}`);
});

test("random histories match a simple model", async () => {
  let s = 7;
  const rand = (n: number) => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return s % n;
  };
  for (let run = 0; run < 25; run++) {
    await wipe(ops);
    const g = guard();
    const model: {
      r: Reservation;
      reserved: number;
      used: number;
      reported: number;
      open: boolean;
      invoked: boolean;
    }[] = [];
    let disputed = false;
    const total = () => model.reduce((n, m) => n + (m.open ? m.reserved : m.used), 0);
    for (let step = 0; step < 14; step++) {
      const amount = 1 + rand(600);
      const m = model[rand(model.length || 1)];
      const op = rand(5);
      if (op === 0 || !m) {
        const expected: boolean = total() + amount <= 1000 && !disputed;
        const r = await g.reserve({ pool: "guided", milliNeurons: amount });
        assert.equal(r.granted, expected);
        if (r.granted)
          model.push({ r: r.reservation, reserved: amount, used: 0, reported: 0, open: true, invoked: false });
      } else if (op === 1) {
        assert.equal(await g.invoke(m.r), m.open && !m.invoked);
        m.invoked ||= m.open;
      } else if (op === 2) {
        const expected: boolean = m.open && amount > m.reserved && total() - m.reserved + amount <= 1000 && !disputed;
        assert.equal((await g.extend(m.r, amount)).granted, expected);
        if (expected) m.reserved = amount;
      } else {
        const report = [null, 0, amount][rand(3)] ?? null;
        await g.settle(m.r, report);
        if (report && (m.open || report > m.reported)) {
          m.used = Math.max(m.used, report);
          m.reported = report;
          disputed ||= report > m.reserved;
          m.open = false;
        } else if (!report && m.open) {
          m.used = m.invoked ? m.reserved : 0;
          m.open = false;
        }
      }
      const rows = await reservations(ops);
      assert.equal(
        rows.reduce((n, r) => n + (["RESERVED", "INVOKED"].includes(r.state) ? r.reserved : r.used), 0),
        total(),
      );
    }
  }
});

test("a broken database refuses instead of admitting", async () => {
  const broken = {
    prepare: () => {
      throw new Error("down");
    },
  } as unknown as D1Database;
  const g = d1Budget(broken, { guided: 10, safety: 10 }, clock);
  assert.deepEqual(await g.reserve({ pool: "guided", milliNeurons: 1 }), { granted: false, reason: "UNAVAILABLE" });
  assert.equal(await g.invoke({ id: "x", day: "2026-12-24", pool: "guided" }), false);
  for (const bad of [0, -1, 1.5, Number.NaN]) assert.equal(await refused(guard(), bad), "UNAVAILABLE");
});
