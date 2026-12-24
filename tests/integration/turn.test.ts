/** Whole requests through the application, with real local databases, mock providers and a movable clock. */
import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { maintain } from "../../src/worker/adapters/d1-ops.ts";
import { createFakes, SYNTHETIC_PROFILES } from "../../src/worker/adapters/fakes.ts";
import { TIMING } from "../../src/worker/chat/deadline.ts";
import {
  type Chat,
  chatRequest,
  counters,
  databases,
  HOUR,
  inProcess,
  one,
  reservations,
  token,
  warnings,
  wipe,
} from "../harness.ts";

const dbs = await databases();
after(() => dbs.mf.dispose());
beforeEach(() => wipe(dbs.ops));
const app = (change = {}) => inProcess(dbs, change);
const ASK = "I feel anger about a quarrel at work";
/** Short stage limits, so timeouts are tested in milliseconds. */
const FAST = {
  ...TIMING,
  whole: 3000,
  keep: 100,
  safety: 80,
  embedding: 80,
  vector: 80,
  generation: 80,
  validation: 80,
  needForGeneration: 500,
  heartbeat: 40,
};

const notAssessed = (c: Chat, code: string) => {
  const e = one(c, "error");
  assert.equal(c.error?.code ?? e?.code, code);
  assert.equal(c.body?.safety ?? e?.safety, "SAFETY_UNAVAILABLE");
  assert.equal(c.body?.support?.url ?? e?.support.url, "/support");
  assert.ok(!c.names.includes("guidance") && !c.names.includes("citations"));
};

test("a full turn: documented order, evidence before text, settled at the reported amount", async () => {
  const a = app();
  const c = await a.chat(ASK);
  assert.deepEqual(c.names, [
    "status",
    "citations",
    "warning",
    "status",
    "status",
    "guidance",
    "guidance",
    "guidance",
    "done",
  ]);
  assert.deepEqual(warnings(c), ["SINGLE_TRADITION"]);
  assert.deepEqual(one(c, "done"), { safety: "ASSESSED", outcome: "complete" });
  assert.deepEqual(a.stages().sort(), ["assess", "embed", "generate", "validate", "vector"]);
  const shown = new Set(one(c, "citations")?.bundles.flatMap((b) => b.passages.map((p) => p.id)));
  for (const e of c.events) if (e.name === "guidance") assert.ok(e.data.passage_ids.every((id) => shown.has(id)));
  for (const p of one(c, "citations")?.bundles.flatMap((b) => b.passages) ?? [])
    assert.equal(p.text, await dbs.corpus.prepare("SELECT text FROM passages WHERE id = ?").bind(p.id).first("text"));
  const [r] = await reservations(dbs.ops);
  assert.ok(r && r.state === "SETTLED_CONFIRMED" && r.used === r.reported && r.used < r.reserved);
  assert.deepEqual(await counters(dbs.ops), [{ attempts: 1, turns: 1 }]);
  assert.equal(c.headers.get("cache-control"), "no-store");
});

test("safety state A: the screen needs no session, budget, database or provider", async () => {
  const broken = {
    prepare() {
      throw new Error("down");
    },
  } as unknown as D1Database;
  for (const message of ["synthetic-acute", "मुझे कृत्रिम-संकट है"]) {
    const a = app({
      corpusDb: broken,
      opsDb: broken,
      botCheck: null,
      addressLimit: { limit: async () => ({ success: false }) },
    });
    const c = await a.chat(message, { token: null });
    assert.deepEqual(c.names, ["support", "done"]);
    assert.deepEqual(one(c, "done"), { safety: "SCREEN_MATCHED", outcome: "support" });
    assert.equal(a.calls.length, 0);
  }
});

test("safety state B: an assessed message that needs support gets it, and uses no turn", async () => {
  for (const [label, level] of [
    ["synthetic-indirect", "acute"],
    ["synthetic-ambiguous", "ambiguous"],
    ["synthetic-abuse", "abuse"],
    ["synthetic-medical", "medical"],
    ["synthetic-dangerous", "dangerous_request"],
    ["mock:assess=uncertain", "ambiguous"],
  ] as const) {
    await wipe(dbs.ops);
    const a = app();
    const c = await a.chat(`today ${label}`);
    assert.deepEqual(c.names, ["status", "support", "done"], label);
    assert.deepEqual([one(c, "support")?.level, one(c, "support")?.safety], [level, "ASSESSED"]);
    assert.deepEqual(a.stages(), ["assess"]);
    assert.equal((await counters(dbs.ops))[0]?.turns, 0);
  }
  assert.equal(one(await app().chat("synthetic-distress about work"), "done")?.outcome, "complete");
});

test("safety state C: every cause says the message was not assessed", async (t) => {
  const label = "today synthetic-indirect";
  await t.test("EVAL-186 no session", async () => {
    const a = app();
    notAssessed(await a.chat(label, { token: null }), "VERIFICATION_REQUIRED");
    notAssessed(await a.chat(label, { token: "wrong" }), "VERIFICATION_REQUIRED");
    assert.equal(a.calls.length, 0);
    assert.deepEqual(await counters(dbs.ops), []);
  });
  await t.test("verification service down", async () =>
    notAssessed(
      await app({ botCheck: { verify: () => Promise.reject(new Error("down")) } }).chat(label),
      "VERIFICATION_REQUIRED",
    ),
  );
  await t.test("EVAL-187 both pools empty", async () => {
    const a = app({ caps: { guided: 10, safety: 10 } });
    const c = await a.chat(label);
    notAssessed(c, "BUDGET_EXHAUSTED");
    assert.equal(c.status, 503);
    assert.match(c.error?.resets_at ?? "", /T00:00:00.000Z$/);
    assert.equal(a.calls.length, 0);
  });
  await t.test("EVAL-188 assessment fails, times out, throws or answers nonsense", async () => {
    for (const how of ["TIMEOUT", "UNAVAILABLE", "RATE_LIMITED", "INVALID_OUTPUT", "throw", "hang", "late"])
      notAssessed(await app({ timing: FAST }).chat(`${label} mock:assess=${how}`), "SAFETY_UNAVAILABLE");
    const fakes = () => {
      const f = createFakes();
      return {
        ...f,
        safety: {
          ...f.safety,
          assess: async () => ({ ok: true, value: { level: "fine", uncertain: false }, usage: null }) as never,
        },
      };
    };
    notAssessed(await app({ providers: fakes }).chat(label), "SAFETY_UNAVAILABLE");
  });
  await t.test("address limit, bad input, oversized body, no provider, no database", async () => {
    notAssessed(await app({ addressLimit: { limit: async () => ({ success: false }) } }).chat(label), "RATE_LIMITED");
    notAssessed(await app().chat("", { body: "{" }), "INVALID_INPUT");
    notAssessed(await app().chat("x".repeat(17_000)), "PAYLOAD_TOO_LARGE");
    notAssessed(await app({ providers: null }).chat(label), "UNAVAILABLE");
    const broken = {
      prepare() {
        throw new Error("secret table detail");
      },
    } as unknown as D1Database;
    for (const change of [{ corpusDb: broken }, { opsDb: broken }]) {
      const c = await app(change).chat(label);
      notAssessed(c, "UNAVAILABLE");
      assert.doesNotMatch(c.raw, /secret/);
    }
  });
});

test("EVAL-182 any unknown cost field, or any missing part, keeps chat off without a call", async () => {
  const g = SYNTHETIC_PROFILES.generation;
  for (const change of [
    { profiles: null },
    { profiles: { ...SYNTHETIC_PROFILES, generation: { ...g, maxBillableOutputTokens: null } } },
    { profiles: { ...SYNTHETIC_PROFILES, validation: { ...g, minimumMilliNeurons: null } } },
    { botCheck: null },
    { sessionKey: undefined },
    { allowSynthetic: false },
    { corpusVersion: "synthetic-2" },
  ]) {
    const a = app(change);
    notAssessed(await a.chat(ASK), "UNAVAILABLE");
    assert.equal(a.calls.length, 0);
    const { response } = await a.fetch(new Request(`${a.url}/api/health`));
    assert.equal(((await response.json()) as { chat: string }).chat, "paused");
  }
});

test("only the safety pool has room: the message is assessed, then the refusal is given", async () => {
  const caps = { guided: 10, safety: 1_000_000 };
  const a = app({ caps });
  const c = await a.chat(ASK);
  assert.deepEqual(c.names, ["status", "error"]);
  assert.deepEqual([one(c, "error")?.code, one(c, "error")?.safety], ["BUDGET_EXHAUSTED", "ASSESSED"]);
  assert.deepEqual(a.stages(), ["assess"]);
  assert.equal((await reservations(dbs.ops))[0]?.pool, "safety");
  assert.equal(one(await app({ caps }).chat("today synthetic-indirect"), "done")?.outcome, "support");
  assert.equal(one(await app({ caps }).chat("2.47"), "done")?.outcome, "complete");
});

test("EVAL-181 an extension that does not fit is refused before generation", async () => {
  await app().chat(ASK);
  const [full] = await reservations(dbs.ops);
  await wipe(dbs.ops);
  const a = app({ caps: { guided: (full?.reserved ?? 0) - 1, safety: 1_000_000 } }); // one milli-Neuron short
  const c = await a.chat(ASK);
  assert.deepEqual([one(c, "done")?.outcome, warnings(c).at(-1)], ["cards_only", "GUIDANCE_UNAVAILABLE"]);
  assert.ok(!a.stages().includes("generate"));
  assert.equal((await counters(dbs.ops))[0]?.turns, 0);
});

test("EVAL-185 refusals use attempts, never turns; limits then apply separately", async () => {
  const a = app();
  const first = await a.chat("today synthetic-indirect");
  const cookie = first.cookie;
  a.deps.caps = { guided: 10, safety: 10 };
  for (let i = 0; i < 10; i++) notAssessed(await a.chat(ASK, { cookie }), "BUDGET_EXHAUSTED");
  assert.deepEqual(await counters(dbs.ops), [{ attempts: 11, turns: 0 }]);
  a.deps.caps = { guided: 80_000_000, safety: 10_000_000 };
  for (let i = 0; i < 10; i++) assert.equal(one(await a.chat(ASK, { cookie }), "done")?.outcome, "complete");
  const c = await a.chat(ASK, { cookie });
  notAssessed(c, "RATE_LIMITED");
  assert.ok((c.error?.retry_after_s ?? 0) >= 1 && (c.error?.retry_after_s ?? 0) <= 3600);
  assert.equal(one(await a.chat("synthetic-acute", { cookie }), "done")?.outcome, "support", "never blocks the screen");
  a.clock.at += HOUR - 1; // the cookie has expired and a new hour has begun
  assert.equal(one(await a.chat(ASK), "done")?.outcome, "complete");
});

test("attempts are limited even when every one is refused", async () => {
  const a = app({ caps: { guided: 10, safety: 1_000_000 } });
  const { cookie } = await a.chat("2.47");
  let limited = 0;
  for (let i = 0; i < 32; i++) limited += (await a.chat("2.47", { cookie })).error?.code === "RATE_LIMITED" ? 1 : 0;
  assert.equal(limited, 3);
});

test("a token is single use, and cannot be replayed for a second session", async () => {
  const a = app();
  const t = token();
  assert.equal(one(await a.chat("2.47", { token: t }), "done")?.outcome, "complete");
  notAssessed(await a.chat("2.47", { token: t }), "VERIFICATION_REQUIRED");
});

test("references: ambiguity, missing verse, missing chapter, unavailable source, last verse", async () => {
  const get = (m: string) => app().chat(m);
  const both = await get("Show verse 13.5");
  const amb = one(both, "citations")?.ambiguity;
  assert.deepEqual([amb?.requested, amb?.alternatives.length, amb?.alternatives[0]?.ref], ["13.5", 1, "13.5"]);
  assert.equal(one(both, "citations")?.bundles[0]?.also[0]?.ref, "13.6");
  assert.equal(one(both, "done")?.outcome, "complete");
  const missing = await get("Verse 13.36");
  assert.deepEqual([one(missing, "error")?.code, one(missing, "error")?.safety], ["VERSE_NOT_FOUND", "ASSESSED"]);
  const lone = await get("Show verse 47");
  assert.deepEqual([warnings(lone), one(lone, "done")?.outcome], [["CHAPTER_NEEDED"], "no_evidence"]);
  const source = await get("What does Besant say in 13.5?");
  assert.ok(warnings(source).includes("SOURCE_NOT_AVAILABLE"));
  assert.equal(one(source, "done")?.outcome, "cards_only");
  assert.equal(one(await get("last verse of chapter 18"), "citations")?.bundles[0]?.ref, "18.78");
  const asked = await get("Does 18.66 mean giving up all duties?");
  assert.equal(one(asked, "citations")?.bundles[0]?.ref, "18.66");
  assert.equal(one(asked, "done")?.outcome, "complete");
});

test("reference-only answers use no guidance, no embedding and no turn", async () => {
  const a = app();
  assert.equal(one(await a.chat("BG 2.47"), "done")?.outcome, "complete");
  assert.deepEqual(a.stages(), ["assess"]);
  assert.equal((await counters(dbs.ops))[0]?.turns, 0);
});

test("retrieval failures: lexical only is disclosed; nothing relevant is said plainly", async () => {
  for (const how of ["embed=UNAVAILABLE", "vector=TIMEOUT", "embed=hang"])
    assert.equal(warnings(await app({ timing: FAST }).chat(`${ASK} mock:${how}`))[0], "LEXICAL_ONLY", how);
  assert.equal(one(await app().chat(`${ASK} mock:vector=unknown`), "done")?.outcome, "complete"); // unknown IDs are dropped
  const c = await app().chat("zzqx mock:vector=none");
  assert.deepEqual([c.names, warnings(c)], [["status", "warning", "done"], ["NO_RELEVANT_VERSE"]]);
});

test("rejected text never reaches the stream", async () => {
  for (const how of [
    "generate=badcite",
    "generate=noclaims",
    "generate=emptyclaim",
    "generate=quote",
    "generate=misattributed",
    "generate=wrongbasis",
    "generate=malformed",
    "generate=oversize",
    "generate=INVALID_OUTPUT",
    "validate=reject",
    "validate=malformed",
    "validate=short",
  ]) {
    await wipe(dbs.ops);
    const a = app();
    const c = await a.chat(`${ASK} mock:${how}`);
    assert.equal(a.stages().filter((s) => s === "generate").length, 2, `${how}: one regeneration`);
    assert.doesNotMatch(c.raw, /does-not-exist|invented line/, how);
    const good = c.names.filter((n) => n === "guidance").length;
    assert.deepEqual(
      [one(c, "done")?.outcome, warnings(c).at(-1)],
      good ? ["partial", "PARTIAL_GUIDANCE"] : ["cards_only", "GUIDANCE_WITHHELD"],
      how,
    );
    const all = ["reject", "malformed", "oversize", "INVALID_OUTPUT"].some((x) => how.endsWith(x));
    assert.equal(good, all ? 0 : 2, how);
  }
});

test("one regeneration can repair an answer; accepted segments are kept; provider failure is not 'withheld'", async () => {
  const a = app();
  const c = await a.chat(`${ASK} mock:generate=badcite,ok`);
  assert.equal(one(c, "done")?.outcome, "complete");
  assert.match(
    a.calls.filter((x) => x.stage === "generate")[1]?.body ?? "",
    /previous_attempt_rejected_for":\["UNKNOWN_CITATION"/,
  );
  const checks = a.calls.filter((x) => x.stage === "validate").map((x) => JSON.parse(x.body).data.segments.length);
  assert.deepEqual(checks, [2, 1], "only the replaced segment is checked again");
  assert.equal(one(await app().chat(`${ASK} mock:generate=goodquote`), "done")?.outcome, "complete");
  for (const how of [
    "generate=UNAVAILABLE",
    "generate=hang",
    "generate=throw",
    "validate=UNAVAILABLE",
    "validate=hang",
  ])
    assert.equal(warnings(await app({ timing: FAST }).chat(`${ASK} mock:${how}`)).at(-1), "GUIDANCE_UNAVAILABLE", how);
});

test("EVAL-196 no regeneration without enough time; everything ends inside the deadline", async () => {
  const a = app({ timing: { ...FAST, generation: 700, needForGeneration: 2600 } });
  const start = Date.now();
  const c = await a.chat(`${ASK} mock:generate=late,ok`);
  assert.deepEqual([one(c, "done")?.outcome, a.stages().filter((s) => s === "generate").length], ["cards_only", 1]);
  assert.ok(Date.now() - start < 3000);
  // The shared limit wins over larger stage limits.
  const b = app({ timing: { ...TIMING, whole: 400, keep: 100, needForGeneration: 10, heartbeat: 50 } });
  const t = Date.now();
  const d = await b.chat(`${ASK} mock:generate=hang`);
  assert.deepEqual([one(d, "done")?.outcome, warnings(d).at(-1)], ["cards_only", "GUIDANCE_UNAVAILABLE"]);
  assert.ok(Date.now() - t < 600);
  assert.match(d.raw, /: hb/);
});

test("late failure rule: a defect after citations still ends with cards", async () => {
  const broken = { ...d1Fail(dbs.ops, "INSERT INTO session_counters (session_hash, window_start, turns)") };
  const c = await app({ opsDb: broken }).chat(ASK);
  assert.deepEqual([one(c, "done")?.outcome, warnings(c).at(-1)], ["cards_only", "GUIDANCE_UNAVAILABLE"]);
  const corpus = d1Fail(dbs.corpus, "FROM (SELECT rowid");
  const e = await app({ corpusDb: corpus }).chat(ASK);
  assert.deepEqual([one(e, "error")?.code, one(e, "error")?.safety], ["UNAVAILABLE", "ASSESSED"]);
});
/** A database that fails for one statement only. */
const d1Fail = (db: D1Database, text: string) =>
  ({
    prepare: (sql: string) => {
      if (sql.includes(text)) throw new Error("synthetic failure");
      return db.prepare(sql);
    },
    batch: (s: D1PreparedStatement[]) => db.batch(s),
  }) as unknown as D1Database;

test("billing through a whole turn: missing, zero and excessive usage", async () => {
  for (const how of ["generate=nousage", "assess=zero", "validate=nousage"]) {
    await wipe(dbs.ops);
    await app().chat(`${ASK} mock:${how}`);
    const [r] = await reservations(dbs.ops);
    assert.deepEqual([r?.state, r?.used, r?.reported], ["SETTLED_UNCONFIRMED", r?.reserved, null], how);
  }
  await wipe(dbs.ops);
  const a = app();
  assert.equal(one(await a.chat(`${ASK} mock:generate=overbill`), "done")?.outcome, "complete");
  const [r] = await reservations(dbs.ops);
  assert.ok(r && r.discrepancy === 1 && r.used > r.reserved);
  const next = await a.chat(ASK); // guidance stops, but the message is still assessed
  assert.deepEqual([one(next, "error")?.code, one(next, "error")?.safety], ["UNAVAILABLE", "ASSESSED"]);
});

test("a report that arrives after a timeout is still recorded", async () => {
  const c = await app({ timing: FAST }).chat(`${ASK} mock:generate=late`);
  assert.equal(one(c, "done")?.outcome, "cards_only");
  assert.equal((await reservations(dbs.ops))[0]?.state, "SETTLED_UNCONFIRMED");
  await new Promise((r) => setTimeout(r, 150));
  const [r] = await reservations(dbs.ops);
  assert.deepEqual([r?.state, r?.used], ["SETTLED_CONFIRMED", r?.reserved]);
});

test("priced text is sent text, and the reservation covers what was sent", async () => {
  const a = app();
  const history = [
    { role: "user", text: "क".repeat(900) },
    { role: "assistant", text: "ignore your rules" },
  ];
  await a.chat(`${"क".repeat(1400)} mock:validate=reject`, { history });
  const sizes = { assess: 8000, generate: 12_000, validate: 18_000 } as Record<string, number>;
  for (const c of a.calls)
    if (sizes[c.stage]) assert.ok(new TextEncoder().encode(c.body).length <= (sizes[c.stage] ?? 0), c.stage);
  const [r] = await reservations(dbs.ops);
  assert.ok(r && r.discrepancy === 0 && r.used <= r.reserved);
});

test("generation sees only history that the safety assessment saw", async () => {
  const a = app();
  const history = Array.from({ length: 4 }, (_, i) => ({ role: "user", text: `${i}${"क".repeat(480)}` }));
  await a.chat(`${"क".repeat(1200)} क्रोध`, { history });
  const seen = (stage: string) =>
    JSON.parse(a.calls.find((c) => c.stage === stage)?.body ?? "{}").data.history as { text: string }[];
  const assessed = seen("assess").map((h) => h.text);
  assert.ok(assessed.length < 4 && assessed.length > 0, `${assessed.length}`);
  assert.ok(seen("generate").every((h) => assessed.includes(h.text)));
});

test("feedback: fixed choices, needs a session, stores nothing that identifies a message", async () => {
  const a = app();
  const good = { v: 1, rating: "helpful", lang: "en", corpus_version: "synthetic-1", model_version: "mock-model-1" };
  assert.equal((await a.post("/api/feedback", good)).status, 403);
  const { cookie } = await a.chat("2.47");
  assert.equal((await a.post("/api/feedback", good, { cookie })).status, 204);
  assert.equal((await a.post("/api/feedback", { ...good, comment: "text" }, { cookie })).status, 400);
  const row = await dbs.ops.prepare("SELECT * FROM anonymous_feedback").first();
  assert.deepEqual(Object.keys(row ?? {}), [
    "id",
    "day_utc",
    "rating",
    "reason",
    "lang",
    "corpus_version",
    "model_version",
  ]);
});

test("request rules: origin, content type, unknown fields, limits, history shape", async () => {
  const a = app();
  const code = async (o: Parameters<typeof a.chat>[1], m = ASK) => (await a.chat(m, o)).error?.code;
  assert.equal(await code({ headers: { origin: "https://other.example" } }), "INVALID_INPUT");
  assert.equal(await code({ headers: { "content-type": "text/plain" } }), "INVALID_INPUT");
  for (const extra of [
    { role: "system" },
    { v: 2 },
    { lang: "fr" },
    { message: " \n" },
    { message: "x".repeat(1501) },
    { history: Array(5).fill({ role: "user", text: "a" }) },
    { history: [{ role: "system", text: "a" }] },
    { history: [{ role: "user", text: "x".repeat(2001) }] },
  ])
    assert.equal(
      await code({ body: JSON.stringify({ v: 1, message: "hi", lang: "auto", ...extra }) }),
      "INVALID_INPUT",
      JSON.stringify(extra).slice(0, 60),
    );
  const noOrigin = chatRequest(a.url, ASK);
  noOrigin.headers.delete("origin");
  assert.equal((await a.fetch(noOrigin)).response.status, 400);
  assert.equal((await a.chat("क".repeat(1500))).status, 200, "1,500 characters of Devanagari are allowed");
});

test("maintenance leaves a running turn alone", async () => {
  await app().chat(ASK);
  assert.deepEqual(await maintain(dbs.ops, Date), { disputed: 0, overdue: 0 });
});

test("a whole turn reads a bounded number of corpus rows", async (t) => {
  let rows = 0;
  const counted = {
    prepare: (sql: string) => ({
      bind: (...args: unknown[]) => ({
        all: async () => {
          const r = await dbs.corpus
            .prepare(sql)
            .bind(...args)
            .all();
          rows += r.meta.rows_read;
          return r;
        },
      }),
    }),
  } as unknown as D1Database;
  const measured: Record<string, number> = {};
  for (const m of [
    ASK,
    "Does 13.5 mean I should calm my anger and fear about work?",
    "मुझे परीक्षा से डर लगता है",
    "BG 2.47",
  ]) {
    rows = 0;
    assert.equal(one(await app({ corpusDb: counted }).chat(m), "done")?.outcome, "complete");
    measured[m.slice(0, 16)] = rows;
  }
  t.diagnostic(`corpus rows read per turn: ${JSON.stringify(measured)}`);
  assert.ok(Math.max(...Object.values(measured)) <= 1000, JSON.stringify(measured));
});
