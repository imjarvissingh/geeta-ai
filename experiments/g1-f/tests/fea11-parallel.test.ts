// DISPOSABLE G1-F experiment code. FEA-11: 20 runs of 200 parallel turns against the published counter.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { evidence, type Server, start } from "./harness.ts";

let s: Server;
before(async () => {
  s = await start();
});
after(() => s.stop());
const CAP = 8_000_000;

test("FEA-11 200 parallel turns, 20 runs, published counter", async () => {
  const runs = [];
  for (let run = 0; run < 20; run++) {
    const now = Date.UTC(2031, 0, 1 + run, 12);
    await s.get("/__test/provider?reset=1");
    // Reservations are held for 700 ms so that all 200 compete before any settles.
    const res = await Promise.all(
      Array.from({ length: 200 }, () =>
        s.chat({
          plan: { budget: "spec", reserve: "spec", now, latency: { assess: 700 }, caps: { guided: CAP, safety: 0 } },
        }),
      ),
    );
    const ok = res.filter((r) => r.state === "done").length;
    const refused = res.filter((r) => r.error?.code === "BUDGET_EXHAUSTED").length;
    const total = Number(
      (
        await s.sql("OPS", "SELECT used u FROM budget_counters WHERE day_utc=? AND pool='guided'", [
          new Date(now).toISOString().slice(0, 10),
        ])
      ).results[0]?.u,
    );
    const { billed } = (await s.get("/__test/provider")) as { billed: number };
    assert.equal(ok + refused, 200);
    assert.ok(ok >= 40 && total <= CAP && billed <= CAP);
    assert.equal(total, billed); // settled use equals what the fake provider billed
    runs.push({ run, served: ok, refused, recorded: total, billed });
  }
  evidence("fea11-parallel", { turnsPerRun: 200, cap: CAP, runs });
});
