// G1-R independent checks. These do not change the G1-F suite.
// They probe claims the original tests recorded without asserting.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { DraftOutput } from "../../../experiments/g1-f/src/contract.ts";
import { SQL } from "../../../experiments/g1-f/src/corpus.ts";
import * as d from "../../../experiments/g1-f/src/domain.ts";
import { cost } from "../../../experiments/g1-f/src/domain.ts";
import { type Server, start } from "../../../experiments/g1-f/tests/harness.ts";

const out: Record<string, unknown> = {};
const CAP = 8_000_000;

test("G1R-004 the byte allowance is not computed from the prompt that would be sent", () => {
  const passage = "𑀓".repeat(4000);
  const prompt = d.buildPrompt(
    [
      {
        verseId: "V0001",
        labels: [],
        passages: [
          { id: "P1", kind: "translation", lang: "en", text: passage, attribution: "Synthetic", tradition: null },
        ],
      },
    ],
    [],
    "hi",
  );
  const promptBytes = d.maxTokens(prompt);
  const reservedInput = d.maxTokens("hi") + 3000;
  out.promptBound = { promptBytes, reservedGenerateInput: reservedInput };
  assert.ok(promptBytes > reservedInput);
});

test("G1R-004 mock generation bills less than the reservation by construction", () => {
  const userBytes = 6000;
  const reserved = cost(userBytes + 3000, 900);
  const mockBills = cost(2400 + userBytes, 500);
  out.mockDominance = { reserved, mockBills };
  assert.ok(mockBills < reserved);
});

test("FEAF-009 the proposed parser still misses evaluation-set forms", () => {
  const cases = [
    ["EVAL-030", "गीता 3.27 दिखाओ"],
    ["EVAL-037", "Read 13.35"],
    ["EVAL-039", "Verse 13.36"],
  ] as const;
  const parsed = cases.map(([id, input]) => ({
    id,
    input,
    fixed: d.findRefFixed(input),
    loose: d.findRefLoose(input),
  }));
  out.references = parsed;
  assert.ok(parsed.every((c) => c.fixed === null));
});

test("FEAF-016 an explanation with an empty claim list passes the draft schema and the deterministic gate", () => {
  const draft = {
    segments: [{ kind: "explanation" as const, text: "The teaching means whatever the model says.", claims: [] }],
  };
  assert.equal(DraftOutput.safeParse(draft).success, true);
  assert.deepEqual(
    d.deterministicReasons(
      draft.segments[0],
      [
        {
          verseId: "V1",
          labels: [],
          passages: [
            { id: "P1", kind: "translation", lang: "en", text: "stored line", attribution: "A", tradition: null },
          ],
        },
      ],
    ),
    [],
  );
});

test("FEAF-002 stop-word removal drops negation from a short philosophical query", () => {
  const q = "which of the two should I choose when it is not in my hands";
  out.stopwords = { spec: d.ftsQuerySpec(q), fixed: d.ftsQueryFixed(q) };
  assert.equal(out.stopwords && (out.stopwords as { fixed: string }).fixed.includes("not"), false);
  assert.match((out.stopwords as { spec: string }).spec, /"not"/);
});

let s: Server;
before(async () => {
  s = await start();
});
after(async () => {
  writeFileSync(new URL("../independent-results.json", import.meta.url), `${JSON.stringify(out, null, 1)}\n`);
  await s.stop();
});

const guard = (body: object) =>
  s.post("/__test/guard", { pool: "guided", amount: 200_000, ...body }) as Promise<{
    granted?: boolean;
    settled?: boolean;
    error?: string;
  }>;
const sum = async (day: string) =>
  Number(
    (
      await s.sql(
        "OPS",
        "SELECT COALESCE(SUM(amount),0) u FROM budget_reservations WHERE day_utc=? AND pool='guided'",
        [day],
      )
    ).results[0]?.u ?? 0,
  );

test("G1R-001 settling above the reservation records a sum above the cap", async () => {
  const day = "2032-01-01";
  for (let i = 0; i < 40; i++) assert.equal((await guard({ mode: "ledger", op: "reserve", id: `o-${i}`, day })).granted, true);
  assert.equal(await sum(day), CAP);
  const settle = await guard({ mode: "ledger", op: "settle", id: "o-0", day, used: 330_000 });
  const recorded = await sum(day);
  const again = await guard({ mode: "ledger", op: "reserve", id: "o-extra", day });
  out.overage = { settle, recorded, cap: CAP, furtherGrant: again.granted };
  assert.equal(settle.settled, true);
  assert.equal(recorded, CAP - 200_000 + 330_000);
  assert.ok(recorded > CAP);
  assert.equal(again.granted, false);
});

test("G1R-002 the first settlement sticks, including a zero report", async () => {
  const day = "2032-01-02";
  assert.equal((await guard({ mode: "ledger", op: "reserve", id: "early", day, amount: 200_000 })).granted, true);
  assert.equal((await guard({ mode: "ledger", op: "settle", id: "early", day, used: 0 })).settled, true);
  assert.equal((await guard({ mode: "ledger", op: "settle", id: "early", day, used: 180_000 })).settled, true);
  const recorded = await sum(day);
  out.firstWriteWins = { recorded };
  assert.equal(recorded, 0);
});

test("FEAF-002 the negation query does not keep the same hits after stop-word removal", async () => {
  const q = "which of the two should I choose when it is not in my hands";
  const ids = async (sql: string, query: string) =>
    (await s.sql("CORPUS", sql, [query])).results.map((r) => r.verseId);
  const literal = await ids(SQL.lexicalSpec, d.ftsQuerySpec(q));
  const corrected = await ids(SQL.lexicalFixed, d.ftsQueryFixed(q));
  out.negationHits = { literal: literal.length, corrected: corrected.length, correctedIds: corrected };
  assert.ok(literal.length > corrected.length);
  assert.ok(corrected.length < 20);
});

test("G1R-003 a budget refusal consumes a session turn", async () => {
  const now = Date.UTC(2032, 2, 1, 12);
  const plan = { now, caps: { guided: 0, safety: 0 } };
  const first = await s.chat({ message: "an ordinary question", plan });
  assert.equal(first.error?.code, "BUDGET_EXHAUSTED");
  const rest = [];
  for (let i = 0; i < 10; i++) rest.push(await s.chat({ message: "an ordinary question", cookie: first.cookie, token: null, plan }));
  out.turnBurn = rest.map((r) => r.error?.code);
  assert.equal(rest[8]?.error?.code, "BUDGET_EXHAUSTED");
  assert.equal(rest[9]?.error?.code, "RATE_LIMITED");
});

test("G1R ledger whole-turn concurrency, the rerun the original suite skipped", async () => {
  const runs = [];
  for (let run = 0; run < 5; run++) {
    const now = Date.UTC(2033, 0, 1 + run, 12);
    await s.get("/__test/provider?reset=1");
    const res = await Promise.all(
      Array.from({ length: 200 }, () =>
        s.chat({
          plan: {
            budget: "ledger",
            reserve: "spec",
            now,
            latency: { assess: 250 },
            caps: { guided: CAP, safety: 0 },
          },
        }),
      ),
    );
    const day = new Date(now).toISOString().slice(0, 10);
    const recorded = await sum(day);
    const { billed } = (await s.get("/__test/provider")) as { billed: number };
    const served = res.filter((r) => r.state === "done").length;
    const refused = res.filter((r) => r.error?.code === "BUDGET_EXHAUSTED").length;
    runs.push({ run, served, refused, recorded, billed, overCap: billed > CAP || recorded > CAP });
    assert.equal(served + refused, 200);
    assert.ok(recorded <= CAP);
    assert.ok(billed <= recorded);
  }
  out.ledgerParallel = runs;
});
