// DISPOSABLE G1-F experiment code. FEA-11 through whole HTTP turns: parallel load, aborts, crash, rollover.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import type { Plan } from "../src/mocks.ts";
import { evidence, type Server, start } from "./harness.ts";

let s: Server;
before(async () => {
  s = await start();
});
after(() => s.stop());
const CAP = 8_000_000;
const PROVIDER_DAY = 10_000_000;
const log: Record<string, unknown> = {};
const at = (n: number, h = 12, m = 0, sec = 0) => Date.UTC(2031, 0, 1 + n, h, m, sec);
const day = (t: number) => new Date(t).toISOString().slice(0, 10);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const recorded = async (budget: "spec" | "ledger", t: number) =>
  Number(
    (
      await s.sql(
        "OPS",
        budget === "spec"
          ? "SELECT used u FROM budget_counters WHERE day_utc=? AND pool='guided'"
          : "SELECT COALESCE(SUM(amount),0) u FROM budget_reservations WHERE day_utc=? AND pool='guided'",
        [day(t)],
      )
    ).results[0]?.u ?? 0,
  );
const provider = async () => (await s.get("/__test/provider")) as { billed: number; calls: number; inflight: number };
const quiet = async () => {
  while ((await provider()).inflight > 0) await sleep(50);
};

const attack = async (
  label: string,
  n: number,
  plan: Partial<Plan>,
  o: { message?: string; history?: { role: string; text: string }[]; abortAfter?: number },
  dayNo: number,
  batch = 50,
) => {
  const now = at(dayNo);
  await quiet();
  await s.get("/__test/provider?reset=1");
  let served = 0;
  let refused = 0;
  for (let i = 0; i < n; i += batch) {
    await quiet();
    await Promise.all(
      Array.from({ length: Math.min(batch, n - i) }, async () => {
        const ctl = new AbortController();
        if (o.abortAfter) setTimeout(() => ctl.abort(), o.abortAfter);
        const r = await s
          .chat({
            message: o.message,
            history: o.history,
            signal: o.abortAfter ? ctl.signal : undefined,
            plan: { ...plan, now },
          })
          .catch(() => null);
        if (r?.error?.code === "BUDGET_EXHAUSTED") refused++;
        else served++;
      }),
    );
  }
  await quiet();
  const { billed } = await provider();
  const total = await recorded(plan.budget ?? "ledger", now);
  return {
    label,
    attempts: n,
    admitted: served,
    refused,
    recorded: total,
    billedByFakeProvider: billed,
    overAppCap: billed > CAP,
    overProviderDay: billed > PROVIDER_DAY,
  };
};

test("FEAF-004 cancelled calls: usage the contract cannot report", async () => {
  // A cancelled call returns { ok: false, code } with no usage. The provider may still have billed it.
  const slow = { latency: { generate: 3000 }, heartbeatMs: 50, caps: { guided: CAP, safety: 0 } };
  const zero = await attack(
    "failed calls charged as zero",
    300,
    { ...slow, budget: "spec", reserve: "spec", chargeFailures: false },
    { abortAfter: 500 },
    40,
    30,
  );
  const bound = await attack(
    "failed calls charged at their bound",
    300,
    { ...slow, budget: "ledger", reserve: "bound", chargeFailures: true },
    { abortAfter: 500 },
    41,
    30,
  );
  assert.ok(zero.billedByFakeProvider > zero.recorded * 2);
  assert.equal(zero.refused, 0);
  assert.equal(zero.overProviderDay, true);
  assert.ok(bound.billedByFakeProvider <= bound.recorded && bound.recorded <= CAP);
  log.cancelled = [zero, bound];
});

test("FEAF-006 200 Neurons is not an upper bound for worst-case text", async () => {
  // 𑀓 is a rare 4-byte character: a tokenizer without it falls back to bytes, up to 4 tokens each.
  const message = "𑀓".repeat(1500);
  const history = Array.from({ length: 4 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", text: "𑀓".repeat(500) }));
  const worst = {
    tokens: "bytes" as const,
    validate: ["reject:1"],
    latency: { assess: 500 },
    caps: { guided: CAP, safety: 0 },
  };
  const flat = await attack(
    "flat 200 reservation",
    200,
    { ...worst, budget: "spec", reserve: "spec" },
    { message, history },
    42,
  );
  const sized = await attack(
    "reservation sized from bytes",
    200,
    { ...worst, budget: "ledger", reserve: "bound" },
    { message, history },
    43,
  );
  log.worstCaseText = { perTurnNeurons: Math.round(flat.billedByFakeProvider / flat.admitted / 1000), flat, sized };
  assert.equal(flat.overAppCap, true);
  assert.equal(sized.overAppCap, false);
  assert.ok(sized.billedByFakeProvider <= sized.recorded);
});

test("FEA-11 kill -9 mid-turn, then restart", async () => {
  const now = at(50);
  const turns = Array.from({ length: 10 }, () =>
    s.chat({ plan: { now, latency: { generate: 8000 } } }).catch(() => null),
  );
  await sleep(700);
  const held = await recorded("ledger", now);
  await s.restart();
  await Promise.all(turns);
  const kept = await recorded("ledger", now);
  const open = (
    await s.sql("OPS", "SELECT count(*) n FROM budget_reservations WHERE day_utc=? AND settled=0", [day(now)])
  ).results[0]?.n;
  assert.ok(held > 0);
  assert.equal(kept, held);
  assert.equal(open, 10);
  log.crash = { turnsKilled: 10, reservedBefore: held, reservedAfterRestart: kept, stillOutstanding: open };
});

test("FEAF-011 both sides of midnight UTC", async () => {
  await s.get("/__test/provider?reset=1");
  const plan = {
    budget: "spec" as const,
    reserve: "spec" as const,
    latency: { assess: 800 },
    caps: { guided: CAP, safety: 0 },
  };
  const res = await Promise.all(
    [at(60, 23, 59, 59), at(61, 0, 0, 0)].flatMap((now) =>
      Array.from({ length: 60 }, () => s.chat({ plan: { ...plan, now } })),
    ),
  );
  const admitted = res.filter((r) => r.state === "done").length;
  log.midnight = {
    admittedWithinOneSecond: admitted,
    reservedAcrossBothDays: admitted * 200_000,
    providerDay: PROVIDER_DAY,
    note: "Turns reserved before midnight are billed after it, so one provider day can see both pools.",
  };
  assert.ok(admitted >= 80);
});

test("FEA-11 session cap holds under parallel use of one cookie", async () => {
  const first = await s.chat({ plan: { now: at(70) } });
  const rest = await Promise.all(
    Array.from({ length: 30 }, () => s.chat({ cookie: first.cookie, token: null, plan: { now: at(70, 12, 1) } })),
  );
  const ok = rest.filter((r) => r.state === "done").length;
  assert.equal(ok, 9);
  assert.equal(rest.filter((r) => r.error?.code === "RATE_LIMITED").length, 21);
  log.session = { parallel: 30, allowed: ok + 1, cap: 10 };
});

test("FEAF-012 a burst is told the day's budget is gone when almost nothing was spent", async () => {
  const out: Record<string, unknown> = {};
  for (const [i, budget] of (["spec", "ledger"] as const).entries()) {
    const now = at(75 + i);
    await s.get("/__test/provider?reset=1");
    const plan = { budget, reserve: "spec" as const, now, latency: { assess: 300 }, caps: { guided: CAP, safety: 0 } };
    // Each visitor asks for one verse by number: no embedding, generation or validation.
    const res = await Promise.all(
      Array.from({ length: 100 }, (_, k) => s.chat({ message: `2.${1 + (k % 27)}`, plan })),
    );
    const refused = res.filter((r) => r.error?.code === "BUDGET_EXHAUSTED");
    const { billed } = await provider();
    const later = await s.chat({ message: "2.1", plan });
    out[budget] = {
      visitors: 100,
      refused: refused.length,
      toldToWaitUntil: refused[0]?.error?.resets_at,
      percentOfCapSpent: Number(((100 * billed) / CAP).toFixed(1)),
      oneRequestLater: later.state,
    };
    assert.equal(refused.length, 60);
    assert.ok(billed < CAP / 10);
    assert.equal(later.state, "done");
  }
  log.falseExhaustion = out;
});

test("empty guided pool: the safety pool still routes to support", async () => {
  const now = at(80);
  const caps = { guided: 0, safety: 1_000_000 };
  const paused = await s.chat({ plan: { now, caps } });
  assert.equal(paused.error?.code, "BUDGET_EXHAUSTED");
  assert.equal(paused.error?.resets_at, "2031-03-23T00:00:00.000Z");
  const helped = await s.chat({ plan: { now, caps, assess: ["acute"] } });
  assert.deepEqual(helped.names, ["support", "done"]);
  const both = await s.chat({ message: "synthetic-acute", plan: { now, caps: { guided: 0, safety: 0 } } });
  assert.deepEqual(both.names, ["support", "done"]);
  const contextual = await s.chat({ plan: { now, caps: { guided: 0, safety: 0 }, assess: ["acute"] } });
  log.exhausted = {
    paused: paused.error,
    contextualSignalWithSafetyPool: helped.names,
    deterministicSignalWithNoPools: both.names,
    contextualSignalWithNoPools: contextual.error,
  };
  evidence("fea11-turns", log);
});
