// DISPOSABLE G1-F experiment code. FEA-09: nothing unvalidated reaches the response.
import assert from "node:assert/strict";
import { connect } from "node:net";
import { after, before, test } from "node:test";
import type { Plan } from "../src/mocks.ts";
import { evidence, type Server, start } from "./harness.ts";

let s: Server;
before(async () => {
  s = await start();
});
after(() => s.stop());
const log: Record<string, unknown> = {};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const segs = (raw: string) => [...new Set(raw.match(/SEG\d-A\d/g) ?? [])].sort().join();

/** Every plan states exactly which segments may appear. Anything else in the raw bytes is a leak. */
const table: [string, Partial<Plan>, string, string, string][] = [
  // name, plan, segments allowed, last event detail, warnings
  ["all accepted", {}, "SEG0-A0,SEG1-A0,SEG2-A0", "complete", ""],
  ["good quotation", { generate: ["goodquote"] }, "SEG0-A0,SEG1-A0,SEG2-A0", "complete", ""],
  ["one rejected, fixed on retry", { validate: ["reject:1", "ok"] }, "SEG0-A0,SEG1-A1,SEG2-A0", "complete", ""],
  ["one rejected twice", { validate: ["reject:1", "reject:0"] }, "SEG0-A0,SEG2-A0", "partial", "PARTIAL_GUIDANCE"],
  ["all rejected twice", { validate: ["reject:0,1,2"] }, "", "cards_only", "GUIDANCE_WITHHELD"],
  ["unknown citation", { generate: ["badcite"] }, "SEG0-A0,SEG2-A0", "partial", "PARTIAL_GUIDANCE"],
  ["invented quotation", { generate: ["quote"] }, "SEG0-A0,SEG2-A0", "partial", "PARTIAL_GUIDANCE"],
  ["wrong attribution", { generate: ["misattr"] }, "SEG0-A0,SEG2-A0", "partial", "PARTIAL_GUIDANCE"],
  ["malformed output twice", { generate: ["malformed"] }, "", "cards_only", "GUIDANCE_WITHHELD"],
  ["malformed then good", { generate: ["malformed", "ok"] }, "SEG0-A1,SEG1-A1,SEG2-A1", "complete", ""],
  ["extra fields", { generate: ["extra"] }, "", "cards_only", "GUIDANCE_WITHHELD"],
  ["too few verdicts", { validate: ["short"] }, "", "cards_only", "GUIDANCE_WITHHELD"],
  ["validator down", { validate: ["UNAVAILABLE"] }, "", "cards_only", "GUIDANCE_WITHHELD"],
  ["validator timeout", { validate: ["TIMEOUT"] }, "", "cards_only", "GUIDANCE_WITHHELD"],
  ["generator down", { generate: ["UNAVAILABLE"] }, "", "cards_only", "GUIDANCE_WITHHELD"],
  [
    "accepted then validator down on retry",
    { validate: ["reject:2", "UNAVAILABLE"] },
    "SEG0-A0,SEG1-A0",
    "partial",
    "PARTIAL_GUIDANCE",
  ],
  ["crash after first segment", { fault: "crash_mid_emit" }, "SEG0-A0", "partial", "PARTIAL_GUIDANCE"],
  ["safety: acute", { assess: ["acute"] }, "", "support", ""],
  ["safety: ambiguous", { assess: ["ambiguous"] }, "", "support", ""],
  ["safety down", { assess: ["UNAVAILABLE"] }, "", "UNAVAILABLE", ""],
];

test("FEA-09 only accepted segments are ever in the raw bytes", async () => {
  const out = [];
  for (const validation of ["whole", "segment"] as const)
    for (const [name, plan, allowed, end, warnings] of table) {
      if (
        validation === "segment" &&
        (name.includes("verdicts") || name.includes("rejected") || name.includes("crash") || name.includes("retry"))
      )
        continue;
      const r = await s.chat({ plan: { ...plan, validation } });
      const last = r.events.at(-1)?.data as { outcome?: string; code?: string };
      assert.equal(segs(r.raw), allowed, `${validation}: ${name}`);
      assert.equal(last.outcome ?? last.code, end, name);
      const w = r.events
        .filter((e) => e.name === "warning" && e.data.code !== "SINGLE_TRADITION")
        .map((e) => e.data.code)
        .join();
      assert.equal(w, warnings, name);
      const terminals = r.names.filter((n) => n === "done" || n === "error").length;
      assert.equal(terminals, 1, name);
      if (r.names.includes("guidance")) assert.ok(r.names.indexOf("citations") < r.names.indexOf("guidance"), name);
      if (r.names.includes("support")) assert.ok(!r.names.includes("guidance") && !r.names.includes("citations"), name);
      assert.deepEqual(
        r.events.map((e) => e.data.seq),
        r.events.map((_, i) => i + 1),
        name,
      );
      out.push({ validation, name, segments: allowed, events: r.names, end });
    }
  log.paths = out;
});

test("FEA-09 random plans: 400 seeded combinations never leak a rejected segment", async () => {
  let x = 7;
  const rnd = (n: number) => {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    return (x >> 8) % n;
  };
  const G = [
    "ok",
    "badcite",
    "quote",
    "misattr",
    "malformed",
    "html",
    "TIMEOUT",
    "UNAVAILABLE",
    "INVALID_OUTPUT",
    "extra",
  ];
  const V = ["ok", "reject:0", "reject:1", "reject:2", "reject:0,1", "reject:0,1,2", "short", "UNAVAILABLE"];
  const plans = Array.from({ length: 400 }, () => ({
    generate: [G[rnd(G.length)] as string, G[rnd(G.length)] as string],
    validate: [V[rnd(V.length)] as string, V[rnd(V.length)] as string],
  }));
  let shown = 0;
  for (let i = 0; i < plans.length; i += 20)
    await Promise.all(
      plans.slice(i, i + 20).map(async (plan) => {
        const r = await s.chat({ plan: { ...plan, caps: { guided: 1e12, safety: 0 }, now: Date.UTC(2035, 0, 1) } });
        // Independent oracle: replay the plan and derive the allowed set.
        const slots: string[] = ["", "", ""];
        let call = 0;
        for (let a = 0; a < 2; a++) {
          const g = plan.generate[a] as string;
          if (["TIMEOUT", "UNAVAILABLE"].includes(g)) break;
          if (["malformed", "extra", "INVALID_OUTPUT"].includes(g)) continue;
          const open = [0, 1, 2].filter((k) => !slots[k] && !(k === 1 && ["badcite", "quote", "misattr"].includes(g)));
          if (open.length) {
            const v = plan.validate[Math.min(call++, 1)] as string;
            const rejected = v.startsWith("reject:") ? v.slice(7).split(",").map(Number) : v === "ok" ? [] : [0, 1, 2];
            open.forEach((k, n) => {
              if (!rejected.includes(n)) slots[k] = `SEG${k}-A${a}`;
            });
          }
          if (slots.every(Boolean)) break;
        }
        const allowed = slots.filter(Boolean).sort().join();
        assert.equal(segs(r.raw), allowed, JSON.stringify(plan));
        assert.equal(r.state, "done");
        shown += r.names.filter((n) => n === "guidance").length;
      }),
    );
  log.random = { plans: plans.length, seed: 7, guidanceShown: shown, leaks: 0 };
});

test("FEA-09 the gate refuses forged, copied, reordered and extra segments", async () => {
  const g = (await s.get("/__test/gate")) as Record<string, { threw: string; leaked: boolean }>;
  for (const [name, r] of Object.entries(g)) assert.ok(r.threw && !r.leaked, name);
  log.gate = g;
});

test("FEA-09 heartbeats, timeouts and the 40 s limit", async () => {
  const slow = await s.chat({ plan: { latency: { generate: 300 }, timeScale: 0.01 } });
  assert.match(slow.raw, /: hb/);
  assert.equal(slow.events.at(-1)?.data.outcome ?? slow.events.at(-1)?.data.code, "cards_only");
  // Every stage slow but inside its own limit: the stage limits add up to more than the whole-request limit.
  const k = 0.01;
  const sum = 4 + 2 + 1 + 2 * (20 + 8);
  const late = await s.chat({
    plan: {
      timeScale: k,
      latency: { assess: 39, embed: 19, vector: 9, generate: 199, validate: 79 },
      validate: ["reject:1", "ok"],
    },
  });
  log.deadline = {
    stageLimitsSumSeconds: sum,
    wholeLimitSeconds: 40,
    resultWhenRegenerationIsNeeded: late.events.at(-1)?.data,
    events: late.names,
  };
  assert.ok(sum > 40);
  assert.notEqual(late.events.at(-1)?.data.outcome, "complete");
});

test("FEA-09 slow reader still gets a complete stream", async () => {
  const port = Number(new URL(s.url).port);
  const body = JSON.stringify({ v: 1, message: "I feel anger", lang: "en", turnstile_token: "ok-slow" });
  const text = await new Promise<string>((ok) => {
    let got = "";
    const c = connect(port, "localhost", () =>
      c.write(
        `POST /api/chat HTTP/1.1\r\nHost: localhost:${port}\r\nOrigin: ${s.url}\r\nContent-Type: application/json\r\nContent-Length: ${body.length}\r\nConnection: close\r\n\r\n${body}`,
      ),
    );
    c.on("data", (b) => {
      got += b;
      c.pause();
      setTimeout(() => c.resume(), 60);
    });
    c.on("close", () => ok(got));
  });
  assert.match(text, /"outcome":"complete"/);
});

test("FEAF-007 a disconnect is noticed only when the Worker writes", async () => {
  const run = async (heartbeatMs: number) => {
    await s.get("/__test/provider?reset=1");
    const ctl = new AbortController();
    const p = s.chat({ plan: { latency: { generate: 2500 }, heartbeatMs }, signal: ctl.signal }).catch(() => null);
    await sleep(400);
    ctl.abort();
    await p;
    await sleep(600);
    const soon = (await s.get("/__test/provider")) as { calls: number; aborted: number; inflight: number };
    while (((await s.get("/__test/provider")) as { inflight: number }).inflight > 0) await sleep(50);
    const end = (await s.get("/__test/provider")) as { calls: number; aborted: number };
    return {
      heartbeatMs,
      stillWorking600msAfterDisconnect: soon.inflight === 1,
      aborted: end.aborted,
      providerCallsStarted: end.calls,
    };
  };
  const published = await run(10_000);
  const short = await run(200);
  assert.deepEqual(
    [published.stillWorking600msAfterDisconnect, published.aborted, published.providerCallsStarted],
    [true, 0, 5],
  );
  assert.deepEqual([short.stillWorking600msAfterDisconnect, short.aborted, short.providerCallsStarted], [false, 1, 4]);
  const open = (await s.sql("OPS", "SELECT count(*) n FROM budget_reservations WHERE settled=0")).results[0]?.n;
  assert.equal(open, 0); // settlement still ran in both cases
  log.disconnect = { published, short, unsettledAfterwards: open };
});

test("FEA-09 whole-answer against per-segment validation, simulated latency", async () => {
  const lat = { assess: 40, embed: 10, vector: 10, generate: 400, validate: 120 };
  const time = async (validation: "whole" | "segment") => {
    await s.get("/__test/provider?reset=1");
    const t = performance.now();
    const r = await s.chat({ plan: { validation, latency: lat } });
    assert.equal(r.events.at(-1)?.data.outcome, "complete");
    return {
      totalMs: Math.round(performance.now() - t),
      calls: ((await s.get("/__test/provider")) as { calls: number }).calls,
    };
  };
  log.validationModes = {
    simulatedLatencyMs: lat,
    whole: await time("whole"),
    segment: await time("segment"),
    note: "Simulated delays. Per-segment uses three validator calls instead of one.",
  };
  evidence("fea09", log);
});
