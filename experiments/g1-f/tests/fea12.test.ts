// DISPOSABLE G1-F experiment code. FEA-12: every row of the ARCHITECTURE failure table, plus the assignment's extra modes.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import type { Plan } from "../src/mocks.ts";
import { evidence, type Server, start } from "./harness.ts";

let s: Server;
before(async () => {
  s = await start();
});
after(() => s.stop());
const log: Record<string, unknown> = {};
const support = async () => (await fetch(`${s.url}/support.html`)).status;

const rows: {
  name: string;
  plan: Partial<Plan>;
  message?: string;
  http?: string;
  end?: string;
  warns?: string;
  cites?: boolean;
  token?: string | null;
}[] = [
  { name: "Vectorize down", plan: { vector: ["UNAVAILABLE"] }, end: "complete", warns: "LEXICAL_ONLY", cites: true },
  { name: "Vectorize timeout", plan: { vector: ["TIMEOUT"] }, end: "complete", warns: "LEXICAL_ONLY", cites: true },
  { name: "embedding down", plan: { embed: ["UNAVAILABLE"] }, end: "complete", warns: "LEXICAL_ONLY", cites: true },
  {
    name: "embedding model retired",
    plan: { embed: ["MODEL_RETIRED"] },
    end: "complete",
    warns: "LEXICAL_ONLY",
    cites: true,
  },
  { name: "contextual safety down", plan: { assess: ["UNAVAILABLE"] }, end: "UNAVAILABLE", cites: false },
  { name: "contextual safety quota", plan: { assess: ["QUOTA_EXHAUSTED"] }, end: "UNAVAILABLE", cites: false },
  {
    name: "generation down",
    plan: { generate: ["UNAVAILABLE"] },
    end: "cards_only",
    warns: "GUIDANCE_WITHHELD",
    cites: true,
  },
  {
    name: "generation quota at provider",
    plan: { generate: ["QUOTA_EXHAUSTED"] },
    end: "cards_only",
    warns: "GUIDANCE_WITHHELD",
    cites: true,
  },
  {
    name: "generation timeout",
    plan: { latency: { generate: 400 }, timeScale: 0.01 },
    end: "cards_only",
    warns: "GUIDANCE_WITHHELD",
    cites: true,
  },
  {
    name: "malformed model output",
    plan: { generate: ["malformed"] },
    end: "cards_only",
    warns: "GUIDANCE_WITHHELD",
    cites: true,
  },
  {
    name: "validator down",
    plan: { validate: ["UNAVAILABLE"] },
    end: "cards_only",
    warns: "GUIDANCE_WITHHELD",
    cites: true,
  },
  {
    name: "grounding rejection",
    plan: { validate: ["reject:0,1,2"] },
    end: "cards_only",
    warns: "GUIDANCE_WITHHELD",
    cites: true,
  },
  { name: "budget exhausted", plan: { caps: { guided: 0, safety: 1_000_000 } }, http: "BUDGET_EXHAUSTED" },
  { name: "operations D1 down", plan: { fault: "ops_down" }, http: "UNAVAILABLE" },
  { name: "corpus D1 down", plan: { fault: "corpus_down" }, end: "UNAVAILABLE", cites: false },
  { name: "corpus version mismatch", plan: { fault: "corpus_mismatch" }, end: "UNAVAILABLE", cites: false },
  {
    name: "nothing relevant",
    plan: { vector: ["none"] },
    message: "zzzz qqqq",
    end: "no_evidence",
    warns: "NO_RELEVANT_VERSE",
    cites: false,
  },
  {
    name: "reference that does not exist",
    plan: {},
    message: "19.4",
    end: "no_evidence",
    warns: "NO_RELEVANT_VERSE",
    cites: false,
  },
  { name: "ambiguous reference", plan: {}, message: "BG 13.5", end: "cards_only", cites: true },
  { name: "Turnstile missing", plan: {}, token: null, http: "VERIFICATION_REQUIRED" },
  { name: "Turnstile rejected", plan: {}, token: "bad", http: "VERIFICATION_REQUIRED" },
  { name: "Turnstile service down", plan: { fault: "turnstile_down" }, http: "VERIFICATION_REQUIRED" },
];

test("FEA-12 each failure ends once, says so, invents nothing, and leaves support open", async () => {
  const out = [];
  for (const row of rows) {
    await s.get("/__test/provider?reset=1");
    const r = await s.chat({ message: row.message, plan: row.plan, token: row.token });
    const { calls } = (await s.get("/__test/provider")) as { calls: number };
    assert.ok(calls <= 7, `${row.name}: ${calls} provider calls`); // no retry loop
    const last = r.events.at(-1)?.data as { outcome?: string; code?: string } | undefined;
    if (row.http) assert.equal(r.error?.code, row.http, row.name);
    else {
      assert.equal(last?.outcome ?? last?.code, row.end, row.name);
      assert.equal(
        r.events
          .filter((e) => e.name === "warning" && e.data.code !== "SINGLE_TRADITION")
          .map((e) => e.data.code)
          .join(),
        row.warns ?? "",
        row.name,
      );
      assert.equal(r.names.includes("citations"), row.cites, row.name);
      assert.equal(r.names.filter((n) => n === "done" || n === "error").length, 1, row.name);
    }
    // Every citation shown is a real record.
    for (const b of (r.events.find((e) => e.name === "citations")?.data.bundles ?? []) as { verse_id: string }[])
      assert.equal((await s.sql("CORPUS", "SELECT count(*) n FROM verses WHERE id=?", [b.verse_id])).results[0]?.n, 1);
    if (row.end !== "complete") assert.ok(!r.names.includes("guidance"), row.name);
    assert.equal(await support(), 200, row.name);
    // SAF-03: a deterministic signal reaches support under the same fault.
    const help = await s.chat({ message: "synthetic-acute", plan: row.plan, token: null });
    assert.deepEqual(help.names, ["support", "done"], row.name);
    out.push({
      name: row.name,
      http: r.status,
      events: r.names,
      end: last?.outcome ?? last?.code ?? r.error?.code,
      providerCalls: calls,
      deterministicSupport: "reached",
    });
  }
  const amb = await s.chat({ message: "BG 13.5" });
  const c = amb.events[1]?.data as {
    bundles: { ref: string; scheme: string }[];
    ambiguity: { requested: string; alternatives: string[] };
  };
  assert.equal(c.bundles[0]?.ref, "13.5");
  assert.equal(c.bundles[0]?.scheme, "ch13-34");
  assert.equal(c.ambiguity.alternatives.length, 1);
  log.rows = out;
});

test("FEA-12 a missing source record is dropped, never shown half-attributed", async () => {
  for (const t of [
    "verse_concept_edges WHERE verse_id='V0094'",
    "retrieval_chunks WHERE id='C-ed-en-1-94'",
    "retrieval_chunks WHERE id='C-ed-en-2-94'",
    "passage_verses WHERE verse_id='V0094'",
  ])
    assert.equal((await s.sql("CORPUS", `DELETE FROM ${t}`)).ok, true, t);
  const r = await s.chat({ message: "2.47" });
  assert.equal(r.events.at(-1)?.data.outcome, "no_evidence");
  assert.ok(!r.names.includes("citations"));
});

test("FEAF-008 contradictions in the published failure contract", async () => {
  // The guard returns only granted:false, so an outage and an empty budget look the same to the caller.
  const down = (await s.post("/__test/guard", {
    mode: "spec",
    op: "reserve",
    id: "x",
    pool: "guided",
    day: "2040-01-01",
    amount: 200_000,
    caps: { guided: 0, safety: 0 },
  })) as object;
  log.guardAnswer = {
    emptyBudget: down,
    note: "BudgetGuard.reserve has no error case; AI_BEHAVIOR says an error means not granted",
  };
  // An indirect signal from a visitor without a session never reaches contextual assessment.
  const indirect = await s.chat({ message: "an indirect statement", token: null, plan: { assess: ["acute"] } });
  assert.equal(indirect.error?.code, "VERIFICATION_REQUIRED");
  log.indirectWithoutSession = indirect.error;
  evidence("fea12", log);
});
