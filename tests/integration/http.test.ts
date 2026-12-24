/** The built Worker in workerd over HTTP: what Node cannot show, such as disconnects, asset routing and logs. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { after, before, test } from "node:test";
import { maintain } from "../../src/worker/adapters/d1-ops.ts";
import {
  type Chat,
  type ChatOptions,
  chatRequest,
  counters,
  one,
  ROOT,
  readChat,
  reservations,
  warnings,
  wipe,
  worker,
} from "../harness.ts";

type W = Awaited<ReturnType<typeof worker>>;
let w: W;
before(async () => {
  mkdirSync(`${ROOT}.tmp`, { recursive: true });
  w = await worker();
});
after(() => w.mf.dispose());
const ASK = "I feel anger about a quarrel at work";
const chat = async (message: string, o: ChatOptions = {}): Promise<Chat> =>
  readChat(await fetch(chatRequest(w.url, message, o)));
const post = (path: string, body: unknown) =>
  fetch(w.url + path, {
    method: "POST",
    headers: { origin: w.url, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const until = async (check: () => Promise<boolean>, ms = 6000) => {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 50)))
    if (await check()) return true;
  return false;
};
/** The reply can end a moment before its settlement is written. */
const settled = () =>
  until(async () => (await reservations(w.ops)).every((r) => !["RESERVED", "INVOKED"].includes(r.state)));

test("a full turn, then a second one on the same session cookie", async () => {
  const c = await chat(ASK);
  assert.deepEqual([c.ending, one(c, "done")?.outcome], ["done", "complete"]);
  assert.match(c.headers.get("set-cookie") ?? "", /^__Host-.*; Path=\/; Secure; HttpOnly; SameSite=Strict/);
  assert.equal(one(await chat(ASK, { cookie: c.cookie }), "done")?.outcome, "complete");
  assert.ok(await settled());
  assert.deepEqual(await counters(w.ops), [{ attempts: 2, turns: 2 }]);
});

test("text arrives in stages, with heartbeats, before the answer is complete", async () => {
  const r = await fetch(chatRequest(w.url, `${ASK} mock:generate=slow`));
  const seen: [number, string][] = [];
  const start = Date.now();
  for await (const chunk of r.body as unknown as AsyncIterable<Uint8Array>)
    seen.push([Date.now() - start, new TextDecoder().decode(chunk)]);
  const at = (text: string) => seen.find(([, s]) => s.includes(text))?.[0] ?? Number.NaN;
  assert.ok(
    at("event: citations") < 1500 && at("event: guidance") > 2900,
    JSON.stringify(seen.map(([t, s]) => [t, s.slice(0, 20)])),
  );
  assert.ok(at(": hb") >= 1500 && at(": hb") < 3000);
});

test("a disconnect stops later stages and settles at the reservation", async () => {
  await settled();
  await wipe(w.ops);
  const stop = new AbortController();
  const r = await fetch(chatRequest(w.url, `${ASK} mock:generate=slow`, { signal: stop.signal }));
  const reader = (r.body as ReadableStream<Uint8Array>).getReader();
  for (let text = ""; !text.includes("reflecting"); ) text += new TextDecoder().decode((await reader.read()).value);
  const left = Date.now();
  stop.abort();
  assert.ok(await settled());
  const ms = Date.now() - left;
  assert.ok(ms < 2800, `settled after ${ms} ms, before the 3 s generation could finish`);
  const [row] = await reservations(w.ops);
  assert.deepEqual([row?.state, row?.used], ["SETTLED_UNCONFIRMED", row?.reserved]);
});

test("clear after a disconnect: the running call still settles in full and nothing is refunded", async () => {
  await settled();
  await wipe(w.ops);
  const { cookie } = await chat("2.47");
  const stop = new AbortController();
  const r = await fetch(chatRequest(w.url, `${ASK} mock:generate=slow`, { cookie, signal: stop.signal }));
  const reader = (r.body as ReadableStream<Uint8Array>).getReader();
  for (let text = ""; !text.includes("reflecting"); ) text += new TextDecoder().decode((await reader.read()).value);
  stop.abort();
  const cleared = await fetch(`${w.url}/api/session/clear`, {
    method: "POST",
    headers: { origin: w.url, "content-type": "application/json", cookie },
    body: '{"v":1}',
  });
  assert.equal(cleared.status, 204);
  assert.ok(await settled());
  // Rows from the same second have no order, so the interrupted one is found by its state.
  const open = (await reservations(w.ops)).filter((r) => r.state === "SETTLED_UNCONFIRMED");
  assert.deepEqual([open.length, open[0]?.used], [1, open[0]?.reserved]);
  assert.deepEqual(await counters(w.ops), [{ attempts: 2, turns: 1 }]);
});

test("EVAL-183 killed during a call: the reservation survives a restart and is later settled in full", async () => {
  const dir = mkdtempSync(`${ROOT}.tmp/kill-`);
  try {
    const first = await worker({ persist: dir });
    const r = await fetch(chatRequest(first.url, `${ASK} mock:generate=slow`));
    const reader = (r.body as ReadableStream<Uint8Array>).getReader();
    for (let text = ""; !text.includes("reflecting"); ) text += new TextDecoder().decode((await reader.read()).value);
    await first.mf.dispose();
    await reader.cancel().catch(() => {});
    const second = await worker({ persist: dir, seeded: true });
    try {
      const [row] = await reservations(second.ops);
      assert.deepEqual([row?.state, row?.used], ["INVOKED", 0]);
      await maintain(second.ops, { now: () => Date.now() + 301_000 });
      const [swept] = await reservations(second.ops);
      assert.deepEqual([swept?.state, swept?.used], ["SETTLED_UNCONFIRMED", row?.reserved]);
    } finally {
      await second.mf.dispose();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("search: POST only, no-store, reference lookup, bounded, three languages", async () => {
  type R = { results: { ref: string; snippet: string }[] };
  const search = async (q: string, limit?: number) =>
    (await (await post("/api/verses/search", { v: 1, q, ...(limit ? { limit } : {}) })).json()) as R;
  const r = await post("/api/verses/search", { v: 1, q: "anger" });
  assert.deepEqual([r.status, r.headers.get("cache-control")], [200, "no-store"]);
  assert.equal((await search("anger", 3)).results.length, 3);
  assert.match((await search("नदी तक")).results[0]?.snippet ?? "", /कृत्रिम/);
  assert.deepEqual(
    (await search("2.47")).results.map((x) => x.ref),
    ["2.47"],
  );
  assert.deepEqual(
    (await search("13.5")).results.map((x) => x.ref),
    ["13.5", "13.5"],
  );
  assert.deepEqual((await search("zzqx")).results, []);
  for (const bad of [
    { v: 1, q: "" },
    { v: 1, q: "x".repeat(201) },
    { v: 1, q: "x", limit: 21 },
    { v: 1, q: "x", extra: 1 },
  ])
    assert.equal((await post("/api/verses/search", bad)).status, 400);
});

test("GET verse: cacheable, validated, edition filter; other methods and paths are 404", async () => {
  const get = (p: string, init?: RequestInit) => fetch(w.url + p, { redirect: "manual", ...init });
  const r = await get("/api/verses/13/5");
  assert.deepEqual(
    [r.status, r.headers.get("cache-control"), r.headers.get("etag")],
    [200, "public, max-age=3600", '"synthetic-1"'],
  );
  assert.equal(((await r.json()) as { alternatives: unknown[] }).alternatives.length, 1);
  const e = (await (await get("/api/verses/13/35?edition=syn-beta")).json()) as {
    primary: { ref: string; scheme: string };
  };
  assert.deepEqual([e.primary.ref, e.primary.scheme], ["13.35", "ch13-35"]);
  for (const [p, s] of [
    ["/api/verses/13/36", 404],
    ["/api/verses/a/1", 400],
    ["/api/verses/1/1?edition=%27", 400],
    ["/api/nothing", 404],
    ["/api/chat", 404],
    ["/api/verses/search?q=x", 404],
    ["/api/__test/sql", 404],
  ] as const) {
    const x = await get(p);
    assert.deepEqual([x.status, x.headers.get("location"), x.headers.get("cache-control")], [s, null, "no-store"], p);
  }
  assert.equal(r.headers.get("access-control-allow-origin"), null);
});

test("oversized bodies are cut off by actual size, not by the declared one", async () => {
  const chunk = new TextEncoder().encode("x".repeat(4096));
  let sent = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(c) {
      if (++sent > 40) c.close();
      else c.enqueue(chunk);
    },
  });
  const r = await fetch(`${w.url}/api/chat`, {
    method: "POST",
    headers: { origin: w.url, "content-type": "application/json" },
    body,
    duplex: "half",
  } as RequestInit);
  assert.equal(r.status, 413);
});

test("static pages: security headers, support page, no redirect loop", async () => {
  const page = await fetch(w.url);
  assert.match(page.headers.get("content-security-policy") ?? "", /default-src 'none'; script-src 'self'/);
  assert.equal(page.headers.get("x-content-type-options"), "nosniff");
  const support = await fetch(`${w.url}/support`, { redirect: "manual" });
  assert.deepEqual([support.status, (await support.text()).includes("Placeholder page")], [200, true]);
});

test("20 turns at once on a small budget: refusals are typed and nothing is left open", async () => {
  await settled();
  await wipe(w.ops);
  // Leaves room for a few turns only.
  await w.ops
    .prepare(
      "INSERT INTO budget_reservations (id, day_utc, pool, reserved, used, state, created_at) VALUES ('fill', ?1, 'guided', 7700000, 7700000, 'SETTLED_CONFIRMED', 1)",
    )
    .bind(new Date().toISOString().slice(0, 10))
    .run();
  const all = await Promise.all(Array.from({ length: 20 }, () => chat(ASK)));
  const outcomes = all.map((c) => one(c, "done")?.outcome ?? one(c, "error")?.code ?? c.error?.code);
  assert.ok(
    outcomes.every((o) => ["complete", "cards_only", "BUSY", "BUDGET_EXHAUSTED"].includes(String(o))),
    String(outcomes),
  );
  assert.ok(outcomes.includes("complete") && outcomes.some((o) => o !== "complete"), String(outcomes));
  assert.ok(await settled());
  const rows = await reservations(w.ops);
  assert.ok(rows.filter((r) => r.pool === "guided").reduce((n, r) => n + r.used, 0) <= 8_000_000);
  assert.ok(rows.every((r) => r.discrepancy === 0));
  await wipe(w.ops);
});

test("local timing and memory over repeated turns", async (t) => {
  const own = await worker();
  try {
    const rss = () =>
      execFileSync("ps", ["-A", "-o", "ppid=,rss=,comm="], { encoding: "utf8" })
        .split("\n")
        .map((l) => l.trim().split(/\s+/))
        .filter(([ppid, , comm]) => Number(ppid) === process.pid && comm?.includes("workerd"))
        .map(([, kb]) => Math.round(Number(kb) / 1024));
    const times: number[] = [];
    const run = async (n: number) => {
      for (let i = 0; i < n; i++) {
        if (i % 50 === 0) await wipe(own.ops); // about 150 turns use up the mock day's budget
        const start = performance.now();
        const c = await readChat(await fetch(chatRequest(own.url, ASK)));
        assert.equal(one(c, "done")?.outcome, "complete");
        times.push(performance.now() - start);
      }
    };
    await run(50);
    const early = rss();
    await run(150);
    times.sort((a, b) => a - b);
    const at = (p: number) => Math.round(times[Math.floor(times.length * p)] ?? 0);
    // Wall time on one machine with instant mock providers. It is not CPU time and says nothing about the platform.
    t.diagnostic(
      `200 turns: p50 ${at(0.5)} ms, p95 ${at(0.95)} ms; workerd MB after 50 turns ${early}, after 200 ${rss()}`,
    );
  } finally {
    await own.mf.dispose();
  }
});

/** Unusual enough that a match can only be a leak. */
const CANARY = "kanaripakshi93571";
test("PRV-01 canary: no user text in logs, databases, headers or errors", async () => {
  const from = w.logs.length;
  const history = [{ role: "user", text: `${CANARY} earlier` }];
  for (const m of [
    ASK,
    "synthetic-indirect",
    "synthetic-acute",
    "mock:generate=throw",
    "mock:validate=reject",
    "2.47",
    "Verse 13.36",
  ])
    await chat(`${CANARY} ${m}`, { history });
  await chat(`${CANARY} x`, { token: `${CANARY}-bad` });
  const echoes = await Promise.all([
    post("/api/chat", { v: 1, message: CANARY, lang: CANARY }),
    post("/api/verses/search", { v: 1, q: CANARY }),
    post("/api/feedback", { v: 1, rating: "helpful", receipt: CANARY }),
    post("/api/feedback", { v: 1, rating: "helpful", receipt: CANARY, comment: CANARY }),
    post("/api/session/clear", { v: 1, message: CANARY }),
    post("/api/verses/search", { v: 1, q: CANARY, limit: 99 }),
    fetch(`${w.url}/api/verses/search?q=${CANARY}`),
    fetch(`${w.url}/api/${CANARY}`),
    fetch(`${w.url}/api/verses/1/${CANARY}`),
    fetch(`${w.url}/api/chat`, {
      method: "POST",
      headers: { origin: w.url, "content-type": "application/json" },
      body: `{"${CANARY}`,
    }),
  ]);
  for (const r of echoes)
    assert.ok(!(await r.text()).includes(CANARY) && !JSON.stringify([...r.headers]).includes(CANARY), r.url);
  await settled();
  const lines = w.logs.slice(from);
  assert.ok(lines.length >= 10, "the log capture works");
  assert.ok(!lines.join("\n").includes(CANARY));
  for (const l of lines) {
    const entry = JSON.parse(JSON.parse(l).message);
    assert.deepEqual(Object.keys(entry), ["route", "status", "code", "ms"], l);
    assert.match(entry.route, /^(\/api\/(chat|health|feedback|session\/clear|verses|verses\/search)|other)$/);
  }
  for (const db of [w.ops, w.corpus]) {
    const { results } = await db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE '%fts%' AND name NOT LIKE '\\_cf%' ESCAPE '\\'",
      )
      .all<{ name: string }>();
    assert.ok(results.length >= 3);
    for (const { name } of results)
      assert.ok(!JSON.stringify((await db.prepare(`SELECT * FROM "${name}"`).all()).results).includes(CANARY), name);
  }
});

test("the release Worker answers no chat and serves no synthetic verse", async () => {
  const r = await worker({ entry: "release" });
  try {
    const c = await readChat(await fetch(chatRequest(r.url, ASK)));
    assert.deepEqual([c.status, c.error?.code, c.body?.safety], [503, "UNAVAILABLE", "SAFETY_UNAVAILABLE"]);
    // No reviewed screen exists, so the release cannot claim to have screened anything.
    const marker = await readChat(await fetch(chatRequest(r.url, "synthetic-acute")));
    assert.deepEqual([marker.status, marker.body?.safety], [503, "SAFETY_UNAVAILABLE"]);
    assert.deepEqual(await (await fetch(`${r.url}/api/health`)).json(), { v: 1, status: "degraded", chat: "paused" });
    assert.equal((await fetch(`${r.url}/api/verses/1/1`)).status, 503);
    assert.equal((await fetch(`${r.url}/support`)).status, 200);
    assert.equal(r.outbound(), 0);
  } finally {
    await r.mf.dispose();
  }
});

test("the local Worker answers only on this machine, and nothing tried to reach the network", async () => {
  const r = await w.mf.dispatchFetch("https://geeta.example/api/health");
  assert.equal(r.status, 421);
  assert.equal(w.outbound(), 0);
  assert.ok(warnings(await chat(ASK)).length > 0);
});
