import { describe, it, expect } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { NodeSqlAdapter } from "../../src/data/sqlite-adapter.js";
import { initOperationsDatabase } from "../../src/data/corpus-builder.js";
import { OperationsRepository } from "../../src/data/ops-repo.js";
import { DAILY_COUNT_CAP, HealthRepository, type CountMetric } from "../../src/data/health-repo.js";
import { judgeRecent, type AlertSettings } from "../../src/worker/answer-alerts.js";
import { runScheduledJobs } from "../../src/worker/scheduled.js";

const NOON = Date.UTC(2026, 11, 30, 12) / 1000;
const HOUR = 3600;

async function harness(settings?: Partial<AlertSettings>) {
  const db = new NodeSqlAdapter(new DatabaseSync(":memory:"));
  await initOperationsDatabase(db);
  const health = new HealthRepository(db);
  const mail: { from: string; to: string; subject: string; text: string }[] = [];
  const logs: Record<string, unknown>[] = [];
  const full: AlertSettings = {
    binding: { send: async (m) => void mail.push(m) },
    from: "app@example.workers.dev",
    to: "owner@example.com",
    ...settings,
  };
  const run = (nowSec: number, deleteOldRows?: boolean) =>
    runScheduledJobs({ ops: new OperationsRepository(db), health, settings: full, nowSec, deleteOldRows, log: (e) => logs.push(e) });
  const results = async (letters: string) => {
    for (const c of letters) await health.addAnswerResult(c === "A");
  };
  const counts = async (day: string, m: Partial<Record<CountMetric, number>>) => {
    for (const [k, n] of Object.entries(m)) await db.run("INSERT INTO daily_counts VALUES (?, ?, ?)", [day, k, n]);
  };
  return { db, health, mail, logs, run, results, counts, full };
}

describe("Answer warnings (ADR-025)", () => {
  it("judges the last results", () => {
    expect(judgeRecent("")).toBeNull();
    expect(judgeRecent("NN")).toBeNull();
    expect(judgeRecent("ANNN")).toBe("STOPPED");
    expect(judgeRecent("NNNA")).toBeNull();
    expect(judgeRecent("NNANNANNAN")).toBe("MOSTLY_MISSED");
    expect(judgeRecent("NANANANANA")).toBeNull();
  });

  it("sends one email when answers stop, stays quiet, then one when they are back", async () => {
    const h = await harness();
    await h.results("AANN");
    await h.run(NOON);
    expect(h.mail).toHaveLength(0);

    await h.results("N");
    await h.health.addFailure(NOON, { route: "chat", reason: "PROVIDER_ERROR", providerCode: "CF_3040" });
    await h.counts("2026-12-30", { questions: 5, answered: 2, failed: 3, helpline_shown: 1 });
    await h.run(NOON + HOUR);
    expect(h.mail).toHaveLength(1);
    expect(h.mail[0]!.subject).toBe("Man Ki Geeta: answers have stopped");
    expect(h.mail[0]!.text).toContain("The last 3 questions");
    expect(h.mail[0]!.text).toContain("PROVIDER_ERROR (CF_3040) x1");
    expect(h.mail[0]!.text).not.toMatch(/helpline/i);

    await h.results("N");
    await h.run(NOON + 2 * HOUR);
    expect(h.mail).toHaveLength(1);

    await h.results("A");
    await h.run(NOON + 3 * HOUR);
    await h.run(NOON + 4 * HOUR);
    expect(h.mail.map((m) => m.subject)).toEqual(["Man Ki Geeta: answers have stopped", "Man Ki Geeta: answers are back"]);
  });

  it("reminds after a day only if more questions were missed", async () => {
    const h = await harness();
    await h.results("NNN");
    await h.run(NOON);
    await h.run(NOON + 25 * HOUR);
    expect(h.mail).toHaveLength(1);
    await h.results("N");
    await h.run(NOON + 26 * HOUR);
    expect(h.mail).toHaveLength(2);
  });

  it("warns when most answers fail even though some get through", async () => {
    const h = await harness();
    await h.results("NNANNANNAN");
    await h.run(NOON);
    expect(h.mail[0]!.subject).toBe("Man Ki Geeta: most answers are failing");
    expect(h.mail[0]!.text).toContain("7 of the last 10");
  });

  it("catches a quiet day with one missed question, once", async () => {
    const h = await harness();
    await h.results("N");
    await h.counts("2026-12-29", { questions: 1, answers_rejected: 1 });
    await h.run(NOON);
    await h.run(NOON + HOUR);
    expect(h.mail.map((m) => m.subject)).toEqual(["Man Ki Geeta: no answers yesterday"]);
  });

  it("catches a day when nobody got past the human check", async () => {
    const h = await harness();
    await h.counts("2026-12-29", { refused_check: 3 });
    await h.run(NOON);
    expect(h.mail.map((m) => m.subject)).toEqual(["Man Ki Geeta: nobody got past the human check"]);
  });

  it("sends nothing on a good day or a day without visitors", async () => {
    const h = await harness();
    await h.run(NOON);
    await h.counts("2026-12-30", { questions: 4, answered: 3, failed: 1, refused_check: 9 });
    await h.run(NOON + 24 * HOUR);
    expect(h.mail).toHaveLength(0);
  });

  it("tries again next hour when the email could not be sent, and logs a code without the address", async () => {
    let fail = true;
    const h = await harness();
    const send = h.full.binding!.send;
    h.full.binding = {
      send: async (m) => {
        if (fail) throw Object.assign(new Error("owner@example.com is not verified"), { code: "E_RECIPIENT_NOT_ALLOWED" });
        return send(m);
      },
    };
    await h.results("NNN");
    await h.run(NOON);
    expect(h.logs).toContainEqual({ event: "alert_not_sent", code: "E_RECIPIENT_NOT_ALLOWED" });
    expect(JSON.stringify(h.logs)).not.toContain("owner@");
    fail = false;
    await h.run(NOON + HOUR);
    expect(h.mail).toHaveLength(1);
  });

  it("says in the log that no address is set up, and keeps trying", async () => {
    const h = await harness({ to: undefined });
    await h.results("NNN");
    await h.run(NOON);
    expect(h.logs).toContainEqual({ event: "alert_not_sent", code: "ALERT_NOT_CONFIGURED" });
    expect((await h.health.getAnswerHealth()).alert_reason).toBeNull();
  });

  it("warns when the counts cannot be read, for example before the migration has run", async () => {
    const h = await harness();
    await h.db.exec("DROP TABLE answer_health");
    await h.run(NOON);
    expect(h.mail[0]!.subject).toBe("Man Ki Geeta: the counts cannot be read");
  });

  it("warns when a counting table is there but lacks a column", async () => {
    const h = await harness();
    // CREATE TABLE IF NOT EXISTS leaves such a table alone and reports success.
    await h.db.exec("DROP TABLE daily_counts; CREATE TABLE daily_counts (day_utc TEXT)");
    await h.health.markDailyNotice("2026-12-29");
    await h.run(NOON);
    expect(h.mail.map((m) => m.subject)).toEqual(["Man Ki Geeta: the counts cannot be read"]);
  });

  it("says that a capped total is only the least it can be", async () => {
    const h = await harness();
    await h.results("NNN");
    await h.counts("2026-12-30", { questions: DAILY_COUNT_CAP, failed: 3 });
    await h.run(NOON);
    expect(h.mail[0]!.text).toContain("at least 5000 questions, 0 answered");
    expect(h.mail[0]!.text).toContain("3 failed");
  });

  it("deletes old rows at the ages the privacy page promises, and keeps newer ones", async () => {
    const h = await harness();
    const day = (ago: number) => new Date((NOON - ago * 86_400) * 1000).toISOString().slice(0, 10);
    const hourStart = (ago: number) => NOON - ago * 86_400;
    for (const ago of [0.5, 2]) await h.db.run("INSERT INTO session_counters VALUES (?, ?, 1, 1)", [`h${ago}`, hourStart(ago)]);
    for (const ago of [179, 181])
      await h.db.run("INSERT INTO anonymous_feedback (day_utc, rating, lang, corpus_version, model_version) VALUES (?, 'helpful', 'en', 'c', 'm')", [day(ago)]);
    for (const ago of [29, 31]) await h.db.run("INSERT INTO failure_counts VALUES (?, 'chat', 'X', '', 1)", [hourStart(ago)]);
    for (const ago of [364, 366]) await h.db.run("INSERT INTO daily_counts VALUES (?, 'questions', 1)", [day(ago)]);
    const left = async () => {
      const n: Record<string, number> = {};
      for (const t of ["session_counters", "anonymous_feedback", "failure_counts", "daily_counts"]) {
        n[t] = (await h.db.first<{ n: number }>(`SELECT COUNT(*) AS n FROM ${t}`))!.n;
      }
      return n;
    };
    // Until the owner turns deletion on, everything stays and the log says how much is waiting.
    await h.run(NOON);
    expect(await left()).toEqual({ session_counters: 2, anonymous_feedback: 2, failure_counts: 2, daily_counts: 2 });
    expect(h.logs).toContainEqual({ event: "deletion_off", ledger: 0, sessions: 1, feedback: 1 });

    h.logs.length = 0;
    await h.run(NOON, true);
    expect(await left()).toEqual({ session_counters: 1, anonymous_feedback: 1, failure_counts: 1, daily_counts: 1 });
    expect(JSON.stringify(h.logs)).not.toContain("deletion_off");
  });
});
