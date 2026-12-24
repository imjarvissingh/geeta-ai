// G2-FV probes. Synthetic data only. Does not touch another worktree's database.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { after, test } from "node:test";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { splitSql } from "../../../corpus/publish.ts";
import { maintain } from "../../../src/worker/adapters/d1-ops.ts";
import { databases, HOUR, inProcess, one, ROOT, wipe } from "../../../tests/harness.ts";

const out: Record<string, unknown> = {};
const ASK = "I feel anger about a quarrel at work";
const dbs = await databases();
after(async () => {
  writeFileSync(new URL("../probe-results.json", import.meta.url), `${JSON.stringify(out, null, 1)}\n`);
  await dbs.mf.dispose();
});

test("concurrent ratings on one receipt leave one row and the first stored rating", async () => {
  await wipe(dbs.ops);
  const a = inProcess(dbs);
  const chat = await a.chat(ASK);
  const receipt = one(chat, "done")?.feedback_receipt;
  assert.ok(receipt);
  const send = (rating: "helpful" | "not_helpful") =>
    a.post("/api/feedback", { v: 1, rating, receipt }, { cookie: chat.cookie });
  const replies = await Promise.all([send("helpful"), send("not_helpful"), send("helpful")]);
  const rows = (await dbs.ops.prepare("SELECT rating, model_version, receipt_id FROM anonymous_feedback").all())
    .results;
  out.concurrent = { statuses: replies.map((r) => r.status), rows };
  assert.deepEqual(
    replies.map((r) => r.status),
    [204, 204, 204],
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.model_version, "mock-model-1");
  assert.equal((await send("not_helpful")).status, 204);
  assert.equal((await dbs.ops.prepare("SELECT count(*) AS n FROM anonymous_feedback").first("n")), 1);
});

test("a missing screen does not report the message as assessed", async () => {
  await wipe(dbs.ops);
  const a = inProcess(dbs, { screen: null, providers: null });
  const c = await a.chat("synthetic-acute");
  out.releaseScreen = { status: c.status, error: c.error?.code, safety: c.body?.safety, names: c.names };
  assert.equal(c.error?.code, "UNAVAILABLE");
  assert.equal(c.body?.safety, "SAFETY_UNAVAILABLE");
  assert.ok(!c.names.includes("guidance"));
  assert.notEqual(c.body?.safety, "ASSESSED");
});

test("receipt id removal follows the accounting day, not a 48-hour timer", async () => {
  await wipe(dbs.ops);
  const a = inProcess(dbs);
  const chat = await a.chat(ASK);
  const receipt = one(chat, "done")?.feedback_receipt ?? "";
  assert.equal((await a.post("/api/feedback", { v: 1, rating: "helpful", receipt }, { cookie: chat.cookie })).status, 204);
  const day = String((await dbs.ops.prepare("SELECT day_utc AS d FROM anonymous_feedback").first("d")));
  const at = (hours: number) => Date.parse(`${day}T00:30:00Z`) + hours * HOUR;
  await maintain(dbs.ops, { now: () => at(30) });
  const after30h = (await dbs.ops.prepare("SELECT receipt_id FROM anonymous_feedback").first("receipt_id"));
  await maintain(dbs.ops, { now: () => at(50) });
  const after50h = (await dbs.ops.prepare("SELECT receipt_id, rating, model_version FROM anonymous_feedback").all())
    .results;
  out.retention = { day, after30h, after50h };
  assert.ok(after30h);
  assert.equal(after50h[0]?.receipt_id, null);
  assert.equal(after50h[0]?.rating, "helpful");
  assert.equal(after50h[0]?.model_version, "mock-model-1");
});

test("migration 0002 keeps a 0001 ledger and rejects a duplicate receipt id", async () => {
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: "export default { fetch: () => new Response() }",
      compatibilityDate: "2026-12-17",
      d1Databases: ["OPS"],
      telemetry: { enabled: false },
      cf: false,
    }),
  );
  try {
    const ops = await mf.getD1Database("OPS");
    const apply = async (file: string) => {
      for (const statement of splitSql(readFileSync(`${ROOT}migrations/ops/${file}`, "utf8")))
        await ops.prepare(statement).run();
    };
    await apply("0001_init.sql");
    await ops
      .prepare(
        "INSERT INTO anonymous_feedback (day_utc, rating, reason, lang, corpus_version, model_version) VALUES ('2026-12-01','helpful',NULL,'en','synthetic-1','legacy-model')",
      )
      .run();
    await ops
      .prepare(
        "INSERT INTO budget_reservations (id, day_utc, pool, reserved, used, state, discrepancy, created_at) VALUES ('keep', '2026-12-01', 'guided', 10, 10, 'SETTLED_CONFIRMED', 0, 1)",
      )
      .run();
    await ops
      .prepare("INSERT INTO session_counters (session_hash, window_start, attempts, turns) VALUES ('h', 1, 2, 1)")
      .run();
    await apply("0002_feedback_receipt.sql");
    const legacy = await ops.prepare("SELECT model_version, receipt_id FROM anonymous_feedback").all();
    const ledger = await ops.prepare("SELECT id, used FROM budget_reservations").all();
    const counts = await ops.prepare("SELECT attempts, turns FROM session_counters").all();
    await ops
      .prepare(
        "INSERT INTO anonymous_feedback (day_utc, rating, lang, corpus_version, model_version, receipt_id) VALUES ('2026-12-02','helpful','en','synthetic-1','mock-model-1','same-id')",
      )
      .run();
    const duplicate = await ops
      .prepare(
        "INSERT INTO anonymous_feedback (day_utc, rating, lang, corpus_version, model_version, receipt_id) VALUES ('2026-12-02','not_helpful','en','synthetic-1','other-model','same-id')",
      )
      .run()
      .then(() => "accepted")
      .catch((e: Error) => e.message.slice(0, 80));
    const rows = await ops.prepare("SELECT rating, model_version FROM anonymous_feedback WHERE receipt_id = 'same-id'").all();
    out.migration = { legacy: legacy.results, ledger: ledger.results, counts: counts.results, duplicate, rows: rows.results };
    assert.deepEqual(legacy.results, [{ model_version: "legacy-model", receipt_id: null }]);
    assert.deepEqual(ledger.results, [{ id: "keep", used: 10 }]);
    assert.deepEqual(counts.results, [{ attempts: 2, turns: 1 }]);
    assert.match(String(duplicate), /UNIQUE/);
    assert.equal(rows.results.length, 1);
  } finally {
    await mf.dispose();
  }
});

test("release source does not import the synthetic screen", () => {
  const release = readFileSync(`${ROOT}src/worker/index.ts`, "utf8");
  out.releaseSource = { hasScreenNull: release.includes("screen: null"), importsScreen: /synthetic-screen/.test(release) };
  assert.match(release, /screen: null/);
  assert.doesNotMatch(release, /synthetic-screen/);
});
