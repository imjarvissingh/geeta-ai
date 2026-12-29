// What the day's AI is spent on: visitors who leave, one visitor who comes back again and again, and cost disputes
// (backend review of December 2026, findings 1, 2 and 5).
import { describe, expect, it } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { NodeSqlAdapter } from "../../src/data/sqlite-adapter.js";
import { initOperationsDatabase } from "../../src/data/corpus-builder.js";
import { HealthRepository } from "../../src/data/health-repo.js";
import { OperationsRepository, utcDayString } from "../../src/data/ops-repo.js";
import { dailyAddressCode } from "../../src/worker/address-code.js";
import { runScheduledJobs } from "../../src/worker/scheduled.js";
import {
  ADDRESS_ANSWERS_SHARE,
  ADDRESS_MESSAGES_PER_DAY,
  ADDRESS_MESSAGES_SHARE,
} from "../../src/shared/constants.js";
import { countingAi, makeApp, readEvents } from "../support/app.js";

const QUESTION = "How do I work hard without being consumed by the outcome?";
const DANGER = "I don't want to be here anymore.";
const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Lets a test hold one step until it says go. */
function gate() {
  let open!: () => void;
  const opened = new Promise<void>((r) => (open = r));
  return { open, opened };
}
type Row = { reserved: number; used: number; state: string };

describe("A visitor who leaves", () => {
  it("starts no AI call at all when they go before the first one", async () => {
    const { ai, calls } = countingAi();
    const app = await makeApp({ ai });
    const reached = gate();
    const hold = gate();
    const invoke = app.deps.ops.invoke.bind(app.deps.ops);
    app.deps.ops.invoke = async (id) => (reached.open(), await hold.opened, invoke(id));
    const res = await app.chat(QUESTION);
    await reached.opened;
    await res.body!.cancel();
    hold.open();
    await pause(20);
    expect(calls).toEqual([]);
  });

  it("gets no answer written when they go while verses are looked up", async () => {
    const { ai, calls } = countingAi();
    const app = await makeApp({ ai });
    const reached = gate();
    const hold = gate();
    const getMeta = app.corpus.getMeta.bind(app.corpus);
    app.corpus.getMeta = async () => (reached.open(), await hold.opened, getMeta());
    const res = await app.chat(QUESTION);
    await reached.opened;
    await res.body!.cancel();
    hold.open();
    await pause(30);
    expect(calls).toEqual(["safety"]);
    // Charged for the danger check alone, and the answer that was never written uses up no turn.
    const row = app.opsRaw.prepare("SELECT reserved, used, state FROM budget_reservations").get() as Row;
    expect(row.state).toBe("SETTLED_CONFIRMED");
    expect(row.used).toBeLessThan(row.reserved);
    expect(app.opsRaw.prepare("SELECT SUM(turns) AS n FROM session_counters").get()).toEqual({ n: 0 });
  });

  it("gets no check and no second try when they go while the answer is written", async () => {
    const reached = gate();
    const hold = gate();
    const mock = countingAi();
    const { ai, calls } = countingAi({
      // The provider ignores the signal and finishes, as Workers AI may.
      generateGuidance: async (p) => (reached.open(), await hold.opened, mock.ai.generateGuidance({ ...p, signal: undefined })),
    });
    const app = await makeApp({ ai });
    const res = await app.chat(QUESTION);
    await reached.opened;
    await res.body!.cancel();
    hold.open();
    await pause(30);
    expect(calls.filter((c) => c !== "embed")).toEqual(["safety", "generate"]);
    // That call may still be billed, so the whole hold is charged.
    const row = app.opsRaw.prepare("SELECT reserved, used, state FROM budget_reservations").get() as Row;
    expect(row.state).toBe("SETTLED_UNCONFIRMED");
    expect(row.used).toBe(row.reserved);
  });
});

describe("One address and the day's budget (ADR-029)", () => {
  /** Every message starts a new session, as if the visitor cleared it each time. */
  async function visitor(over: Parameters<typeof makeApp>[0] = {}, address = "visitor-a") {
    const { ai, calls } = countingAi();
    let who: string | null = address;
    const app = await makeApp({ ai, dailyAddressCode: async () => who, ...over });
    const health = new HealthRepository(app.opsDb);
    app.deps.health = health;
    const ask = async (message = QUESTION) => {
      await app.post("/api/session/clear", {});
      const res = await app.chat(message);
      return { status: res.status, events: res.ok ? await readEvents(res) : [], body: res.ok ? null : ((await res.json()) as Record<string, any>) };
    };
    const seed = (code: string, messages: number, answers: number) =>
      app.opsRaw
        .prepare("INSERT OR REPLACE INTO session_counters VALUES (?, ?, ?, ?)")
        .run(`day:${code}`, Date.parse(utcDayString()) / 1000, messages, answers);
    const spend = (pool: string, milli: number) =>
      app.opsRaw
        .prepare("INSERT INTO budget_reservations (id, day_utc, pool, reserved, used, state, created_at) VALUES (?, ?, ?, ?, ?, 'SETTLED_CONFIRMED', 0)")
        .run(`spent-${pool}`, utcDayString(), pool, milli, milli);
    return { ...app, health, calls, ask, seed, spend, become: (a: string | null) => (who = a) };
  }

  it("counts across new sessions", async () => {
    const v = await visitor();
    for (let i = 0; i < 3; i++) await v.ask();
    expect(v.opsRaw.prepare("SELECT attempts, turns FROM session_counters WHERE session_hash LIKE 'day:%'").all()).toEqual([
      { attempts: 3, turns: 3 },
    ]);
  });

  it("leaves the second half of the day to others once an address has had its share", async () => {
    const v = await visitor({ guidedCapMilli: 8_000_000 });
    v.seed("visitor-a", ADDRESS_ANSWERS_SHARE, ADDRESS_ANSWERS_SHARE);
    v.spend("guided", 4_000_000);
    v.calls.length = 0;

    const { events } = await v.ask();
    // Still checked for danger, still shown verses, but no answer is written.
    expect(v.calls).toEqual(["safety"]);
    expect(events.some((e) => e.event === "citations")).toBe(true);
    expect(events.at(-1)?.data.outcome).toBe("cards_only");
    expect(JSON.stringify(events)).toContain("had its share of today's AI answers");
    // Their own limit must not look like an outage to the owner.
    expect((await v.health.getAnswerHealth()).recent).toBe("");
    expect(await v.health.getDay(utcDayString())).toMatchObject({ refused_limit: 1 });

    v.become("visitor-b");
    expect((await v.ask()).events.at(-1)?.data.outcome).toBe("complete");
  });

  it("lets a busy school or phone network go on while half of the day is left", async () => {
    const v = await visitor({ guidedCapMilli: 8_000_000 });
    v.seed("visitor-a", ADDRESS_MESSAGES_SHARE + 40, ADDRESS_ANSWERS_SHARE + 40);
    v.spend("guided", 3_000_000);
    expect((await v.ask()).events.at(-1)?.data.outcome).toBe("complete");
  });

  it("does not call it an outage when the share ends between the danger check and the answer", async () => {
    const v = await visitor({ guidedCapMilli: 8_000_000 });
    v.seed("visitor-a", ADDRESS_ANSWERS_SHARE, ADDRESS_ANSWERS_SHARE);
    v.spend("guided", 3_970_000);
    const { events } = await v.ask();
    expect(events.at(-1)?.data.outcome).toBe("cards_only");
    expect(JSON.stringify(events)).toContain("had its share of today's AI answers");
    expect((await v.health.getAnswerHealth()).recent).toBe("");
  });

  it("also counts messages that never became an answer", async () => {
    const v = await visitor({ guidedCapMilli: 8_000_000 });
    v.seed("visitor-a", ADDRESS_MESSAGES_SHARE, 0);
    v.spend("guided", 4_000_000);
    expect((await v.ask()).events.at(-1)?.data.outcome).toBe("cards_only");
  });

  it("cannot use up the danger checks kept for everyone", async () => {
    const v = await visitor({ guidedCapMilli: 8_000_000, safetyCapMilli: 1_000_000 });
    v.seed("visitor-a", ADDRESS_MESSAGES_SHARE, 0);
    v.spend("guided", 8_000_000);
    v.spend("safety", 500_000);
    v.calls.length = 0;
    const refused = await v.ask();
    expect(refused.status).toBe(503);
    expect(refused.body!.support.url).toBe("/support");
    expect(v.calls).toEqual([]);
    expect((await v.health.getAnswerHealth()).recent).toBe("");

    v.become("visitor-b");
    await v.ask();
    expect(v.calls).toEqual(["safety"]);
  });

  it("never holds back helplines or verses, however many messages came", async () => {
    const v = await visitor();
    v.seed("visitor-a", ADDRESS_MESSAGES_PER_DAY, 0);
    v.calls.length = 0;
    const refused = await v.ask();
    expect(refused.status).toBe(429);
    expect(refused.body!.support.url).toBe("/support");
    expect(refused.body!.error.message).toContain("You can still read");
    expect(v.calls).toEqual([]);

    expect((await v.ask(DANGER)).events[0]?.event).toBe("support");
    expect((await v.post("/api/verses/search", { v: 1, q: "anger" })).status).toBe(200);
  });

  it("shows helplines for danger before the count is even read", async () => {
    const v = await visitor({ dailyAddressCode: async () => Promise.reject(new Error("down")) });
    expect((await v.ask(DANGER)).events[0]?.event).toBe("support");
    expect((await v.ask()).status).toBe(503);
  });

  it("works without an address, as on a local computer", async () => {
    const v = await visitor();
    v.become(null);
    expect((await v.ask()).events.at(-1)?.data.outcome).toBe("complete");
    expect(v.opsRaw.prepare("SELECT COUNT(*) AS n FROM session_counters WHERE session_hash LIKE 'day:%'").get()).toEqual({ n: 0 });
  });

  it("stores a code that hides the address, changes every day, and is gone a day later", async () => {
    const from = (ip: string) => new Request("https://geeta.local", { headers: { "CF-Connecting-IP": ip } });
    const code = (await dailyAddressCode(from("203.0.113.9"), "secret", "2026-12-30"))!;
    expect(code).toMatch(/^[0-9a-f]{32}$/);
    expect(await dailyAddressCode(from("203.0.113.9"), "secret", "2026-12-30")).toBe(code);
    expect(await dailyAddressCode(from("203.0.113.9"), "secret", "2026-12-31")).not.toBe(code);
    expect(await dailyAddressCode(from("203.0.113.9"), "other", "2026-12-30")).not.toBe(code);
    expect(await dailyAddressCode(from("2001:db8:1:2::1"), "secret", "2026-12-30")).toBe(
      await dailyAddressCode(from("2001:db8:1:2:ffff::9"), "secret", "2026-12-30")
    );
    expect(await dailyAddressCode(new Request("https://geeta.local"), "secret", "2026-12-30")).toBeNull();

    const v = await visitor();
    const day = Date.UTC(2026, 11, 30) / 1000;
    await v.deps.ops.countAddressMessage(code, day);
    await v.deps.ops.countAddressMessage(code, day + 86_400);
    expect(await v.deps.ops.deleteOldAddressCodes(day + 86_400 - 1 - 86_400)).toBe(0);
    expect(await v.deps.ops.deleteOldAddressCodes(day + 86_400 - 86_400)).toBe(1);
  });
});

describe("A cost dispute", () => {
  const dispute = (raw: DatabaseSync, pool: string, day: string, settledAt: number) =>
    raw
      .prepare(
        "INSERT INTO budget_reservations (id, day_utc, pool, reserved, used, reported, state, discrepancy, created_at, settled_at) VALUES (?, ?, ?, 100, 140, 140, 'SETTLED_CONFIRMED', 1, ?, ?)"
      )
      .run(`dispute-${settledAt}`, day, pool, settledAt, settledAt);

  it("promises no time when an old dispute still stops answers", async () => {
    const { ai, calls } = countingAi();
    const app = await makeApp({ ai });
    dispute(app.opsRaw, "safety", "2026-12-01", 1);
    const events = await readEvents(await app.chat(QUESTION));
    expect(calls).toEqual(["safety"]);
    const error = events.at(-1)!;
    expect(error.data).toMatchObject({ code: "UNAVAILABLE", retryable: false, safety: "ASSESSED" });
    expect(error.data.message).toBe("AI answers are paused for now. You can still read and search every verse.");
    expect(error.data.resets_at).toBeUndefined();
  });

  it("says the same when the danger checks have run out too", async () => {
    const app = await makeApp({ safetyCapMilli: 0 });
    const health = new HealthRepository(app.opsDb);
    app.deps.health = health;
    dispute(app.opsRaw, "guided", "2026-12-01", 1);
    const res = await app.chat(QUESTION);
    expect(res.status).toBe(503);
    const body = (await res.json()) as { error: Record<string, unknown> };
    expect(body.error).toEqual({ code: "UNAVAILABLE", message: "AI answers are paused for now. You can still read and search every verse." });
    expect((await health.topChatFailures(0))[0]?.reason).toBe("BUDGET_DISCREPANCY");
  });

  it("also stops an answer that was already under way from reserving more", async () => {
    const app = await makeApp();
    const { ops } = app.deps;
    const base = { dayUtc: "2026-12-30", capMilli: 1_000, nowSec: 10 };
    await ops.reserve({ ...base, id: "guided", pool: "guided", amountMilli: 100 });
    await ops.reserve({ ...base, id: "safety", pool: "safety", amountMilli: 100 });
    dispute(app.opsRaw, "safety", "2026-12-01", 1);
    expect(await ops.extend({ id: "guided", newTotalMilli: 200, capMilli: 1_000 })).toBe(false);
    expect(await ops.extend({ id: "safety", newTotalMilli: 200, capMilli: 1_000 })).toBe(true);
    await ops.reconcile("dispute-1");
    expect(await ops.extend({ id: "guided", newTotalMilli: 200, capMilli: 1_000 })).toBe(true);
  });

  it("emails the owner in the next hourly run, then once a day until it is closed", async () => {
    const raw = new DatabaseSync(":memory:");
    const db = new NodeSqlAdapter(raw);
    await initOperationsDatabase(db);
    const ops = new OperationsRepository(db);
    const mail: string[] = [];
    let down = true;
    const HOUR = 3600;
    const NOON = Date.UTC(2026, 11, 30, 12) / 1000;
    const run = (nowSec: number) =>
      runScheduledJobs({
        ops,
        health: new HealthRepository(db),
        settings: {
          from: "app@example.workers.dev",
          to: "owner@example.com",
          binding: { send: async (m) => (down ? Promise.reject(new Error("down")) : void mail.push(m.subject)) },
        },
        nowSec,
        log: () => {},
      });
    dispute(raw, "guided", "2026-12-30", NOON - 600);
    await run(NOON); // the email fails, so it is tried again
    down = false;
    for (let h = 1; h <= 26; h++) await run(NOON + h * HOUR);
    expect(mail).toEqual(Array(2).fill("Geeta AI: answers are paused by a cost dispute"));

    await ops.reconcile(`dispute-${NOON - 600}`);
    for (let h = 27; h <= 54; h++) await run(NOON + h * HOUR);
    expect(mail).toHaveLength(2);
    // A new one is not hidden by the last email.
    dispute(raw, "guided", "2027-01-01", NOON + 54 * HOUR + 60);
    await run(NOON + 55 * HOUR);
    expect(mail).toHaveLength(3);
  });
});
