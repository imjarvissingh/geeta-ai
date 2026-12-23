// DISPOSABLE G1-F experiment code. FEA-11: try to spend more than the cap.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { evidence, type Server, start } from "./harness.ts";

let s: Server;
before(async () => {
  s = await start();
});
after(() => s.stop());
const CAP = 8_000_000;
const log: Record<string, unknown> = {};
type Mode = "spec" | "ledger";
let d = 0;
const freshDay = () => new Date(Date.UTC(2030, 0, 1 + d++)).toISOString().slice(0, 10);
const guard = (o: object) =>
  s.post("/__test/guard", { pool: "guided", amount: 200_000, ...o }) as Promise<{
    granted?: boolean;
    settled?: boolean;
    error?: string;
  }>;
const used = async (mode: Mode, day: string) =>
  Number(
    (
      await s.sql(
        "OPS",
        mode === "spec"
          ? "SELECT used u FROM budget_counters WHERE day_utc=? AND pool='guided'"
          : "SELECT COALESCE(SUM(amount),0) u FROM budget_reservations WHERE day_utc=? AND pool='guided'",
        [day],
      )
    ).results[0]?.u ?? 0,
  );
const rng = (seed: number) => () => {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return (seed >> 8) / 0x7fffff;
};

for (const mode of ["spec", "ledger"] as const)
  test(`FEA-11 ${mode}: 200 parallel reservations, 20 runs`, async () => {
    const runs = [];
    for (let run = 0; run < 20; run++) {
      const day = freshDay();
      const r = rng(run + 1);
      const sizes = Array.from({ length: 200 }, () => (run < 10 ? 200_000 : 50_000 + Math.floor(r() * 350_000)));
      const res = await Promise.all(
        sizes.map((amount, i) => guard({ mode, op: "reserve", id: `${mode}-${run}-${i}`, day, amount })),
      );
      const granted = sizes.reduce((n, a, i) => n + (res[i]?.granted ? a : 0), 0);
      const total = await used(mode, day);
      assert.equal(total, granted);
      assert.ok(total <= CAP);
      if (run < 10) assert.equal(res.filter((x) => x.granted).length, 40);
      runs.push({
        run,
        granted: res.filter((x) => x.granted).length,
        refused: res.filter((x) => x.granted === false).length,
        errors: res.filter((x) => x.error).length,
        reserved: total,
      });
    }
    log[`parallel_${mode}`] = runs;
  });

test("FEAF-004 a second settlement of one reservation", async () => {
  const out: Record<string, unknown> = {};
  for (const mode of ["spec", "ledger"] as const) {
    const day = freshDay();
    let turns = 0;
    const actual = 150_000;
    // Each turn really uses 150 of its 200 Neurons and is settled twice, as when completion and disconnect both settle.
    while (turns < 200 && (await guard({ mode, op: "reserve", id: `${mode}-dbl-${turns}`, day })).granted) {
      for (let k = 0; k < 2; k++) await guard({ mode, op: "settle", id: `${mode}-dbl-${turns}`, day, used: actual });
      turns++;
    }
    out[mode] = {
      turns,
      trueUse: turns * actual,
      recorded: await used(mode, day),
      cap: CAP,
      overCap: turns * actual > CAP,
    };
  }
  assert.equal((out.spec as { overCap: boolean }).overCap, true);
  assert.equal((out.ledger as { overCap: boolean }).overCap, false);
  log.doubleSettlement = out;
});

test("FEAF-004 use above the reservation near the cap", async () => {
  const out: Record<string, unknown> = {};
  for (const mode of ["spec", "ledger"] as const) {
    const day = freshDay();
    for (let i = 0; i < 40; i++)
      assert.equal((await guard({ mode, op: "reserve", id: `${mode}-o-${i}`, day })).granted, true);
    const settle = await guard({ mode, op: "settle", id: `${mode}-o-0`, day, used: 330_000 });
    out[mode] = { settle, recorded: await used(mode, day), true: 39 * 200_000 + 330_000 };
  }
  assert.match((out.spec as { settle: { error: string } }).settle.error, /CHECK constraint failed/);
  assert.equal((out.ledger as { recorded: number }).recorded, (out.ledger as { true: number }).true);
  // Lowering today's cap below what is already used is refused by the same CHECK.
  const day = freshDay();
  for (let i = 0; i < 40; i++) await guard({ mode: "spec", op: "reserve", id: `cap-${i}`, day });
  const lower = await s.sql("OPS", "UPDATE budget_counters SET cap = 6000000 WHERE day_utc = ? AND pool='guided'", [
    day,
  ]);
  assert.match(lower.error ?? "", /CHECK constraint failed/);
  log.overage = { ...out, loweringCap: lower.error };
});

test("FEA-11 duplicate request identifiers and midnight", async () => {
  const day = freshDay();
  const r = await Promise.all(
    Array.from({ length: 20 }, () => guard({ mode: "ledger", op: "reserve", id: "same", day })),
  );
  assert.equal(r.filter((x) => x.granted).length, 1);
  const r2 = await Promise.all(
    Array.from({ length: 20 }, () => guard({ mode: "spec", op: "reserve", id: "same", day })),
  );
  // Settlement after midnight lands on the day that reserved.
  const [a, b] = [freshDay(), freshDay()];
  await guard({ mode: "ledger", op: "reserve", id: "mid", day: a });
  await guard({ mode: "ledger", op: "settle", id: "mid", day: b, used: 60_000 });
  assert.deepEqual([await used("ledger", a), await used("ledger", b)], [60_000, 0]);
  log.duplicates = { ledgerGranted: 1, specGranted: r2.filter((x) => x.granted).length };
});

test("FEA-11 ledger: 3 seeded random histories keep settled plus outstanding within the cap", async () => {
  const out = await Promise.all(
    [11, 12, 13].map(async (seed) => {
      const r = rng(seed);
      const day = freshDay();
      const open = new Map<string, number>();
      const model = new Map<string, number>();
      let n = 0;
      for (let step = 0; step < 300; step++) {
        const batch = Array.from({ length: 4 }, async () => {
          const pick = [...open.keys()][Math.floor(r() * open.size)];
          const dice = r();
          if (dice < 0.6 || !pick) {
            const id = `f${seed}-${n++}`;
            const amount = 20_000 + Math.floor(r() * 400_000);
            if ((await guard({ mode: "ledger", op: "reserve", id, day, amount })).granted) {
              open.set(id, amount);
              model.set(id, amount);
            }
          } else {
            const usedNow = Math.floor((open.get(pick) ?? 0) * r());
            open.delete(pick);
            model.set(pick, usedNow);
            await guard({ mode: "ledger", op: "settle", id: pick, day, used: usedNow });
            if (dice > 0.9) await guard({ mode: "ledger", op: "settle", id: pick, day, used: 0 }); // late duplicate
          }
        });
        await Promise.all(batch);
        if (step % 20 === 0) assert.ok((await used("ledger", day)) <= CAP);
      }
      const want = [...model.values()].reduce((a, b) => a + b, 0);
      assert.equal(await used("ledger", day), want);
      return { seed, reservations: model.size, final: want };
    }),
  );
  const last = await s.sql(
    "OPS",
    "EXPLAIN QUERY PLAN SELECT COALESCE(SUM(amount),0) FROM budget_reservations WHERE day_utc='x' AND pool='guided'",
  );
  log.random = { out, plan: last.results.map((x) => x.detail) };
  evidence("fea11-guard", log);
});
