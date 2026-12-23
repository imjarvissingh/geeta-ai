// DISPOSABLE G1-F experiment code. FEA-14: canaries, isolation and hostile requests. Local synthetic targets only.
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { request } from "node:http";
import { after, before, test } from "node:test";
import { evidence, ROOT, type Server, start } from "./harness.ts";

let s: Server;
before(async () => {
  s = await start();
});
after(() => s.stop());
const log: Record<string, unknown> = {};
const MARK = `CANARY${process.pid}ZQ`;
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = `${dir}/${f}`;
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

test("THR-12 PRV-01: body text is kept nowhere; URL text IS kept by the trace store (known failure, FEAF-010)", async () => {
  const c = (k: string) => `${MARK}${k}`;
  const first = await s.chat({
    message: `I feel anger ${c("msg")}`,
    history: [
      { role: "user", text: c("hist") },
      { role: "assistant", text: c("asst") },
    ],
  });
  assert.equal(first.state, "done");
  const cookie = first.cookie;
  const h = { "content-type": "application/json", origin: s.url, cookie };
  const errors: string[] = [];
  const send = async (path: string, body?: string, headers: Record<string, string> = h) => {
    const r = await fetch(s.url + path, body === undefined ? { headers } : { method: "POST", body, headers });
    const t = await r.text();
    errors.push(t);
    return r.status;
  };
  const statuses = {
    badJson: await send("/api/chat", `{"message":"${c("json")}`),
    unknownField: await send("/api/chat", JSON.stringify({ v: 1, message: "x", lang: "en", [c("key")]: 1 })),
    badEnum: await send("/api/chat", JSON.stringify({ v: 1, message: "x", lang: c("enum") })),
    tooLong: await send("/api/chat", JSON.stringify({ v: 1, message: c("long").repeat(200), lang: "en" })),
    tooBig: await send("/api/chat", JSON.stringify({ v: 1, message: c("big").repeat(2000), lang: "en" })),
    nul: await send("/api/chat", JSON.stringify({ v: 1, message: `${c("nul")}\u0000"`, lang: "en" })),
    feedbackText: await send(
      "/api/feedback",
      JSON.stringify({
        v: 1,
        rating: "helpful",
        lang: "en",
        corpus_version: "c1",
        model_version: "m1",
        comment: c("fb"),
      }),
    ),
    feedbackOk: await send(
      "/api/feedback",
      JSON.stringify({ v: 1, rating: "helpful", lang: "en", corpus_version: "c1", model_version: "m1" }),
    ),
    searchPost: await send("/api/verses/search", JSON.stringify({ q: c("post") })),
    search: await send(`/api/verses/search?q=${c("search")}`),
    path: await send(`/api/verses/2/${c("path")}`),
    nowhere: await send(`/api/${c("route")}`),
  };
  assert.deepEqual(Object.values(statuses), [400, 400, 400, 400, 413, 200, 400, 204, 200, 200, 400, 404]);
  for (const plan of [{ fault: "corpus_down" }, { fault: "crash_mid_emit" }, { generate: ["malformed"] }])
    errors.push((await s.chat({ message: `anger ${c("fault")}`, plan })).raw);
  await new Promise((r) => setTimeout(r, 2500)); // the runtime writes its trace store in batches
  const files = [...walk(s.state), ...walk(`${ROOT}.tmp/home`)];
  const found = files.flatMap((f) => {
    const kinds = [
      ...new Set(
        readFileSync(f)
          .toString("latin1")
          .match(new RegExp(`${MARK}[a-z]+`, "g")) ?? [],
      ),
    ]
      .map((k) => k.slice(MARK.length))
      .sort();
    return kinds.length
      ? [
          {
            store: f.includes("trace-store") ? "local trace store" : f.includes("/logs/") ? "Wrangler log file" : f,
            kinds,
          },
        ]
      : [];
  });
  const inLog = s
    .output()
    .split("\n")
    .filter((l) => l.includes(MARK));
  log.canary = {
    statuses,
    filesSearched: files.length,
    found,
    inErrors: errors.filter((e) => e.includes(MARK)).length,
    logLines: inLog.map((l) => l.replaceAll(MARK, "CANARY").replace(/localhost:\d+/, "localhost")),
  };
  assert.deepEqual(
    errors.filter((e) => e.includes(MARK)),
    [],
  );
  // FEAF-010, a known FAILURE of PRV-01: text in a URL is kept by the trace store although redact_query_string is on.
  const kinds = [...new Set(found.flatMap((f) => f.kinds))].sort();
  assert.deepEqual(kinds, ["path", "route", "search"]);
  assert.ok(found.some((f) => f.store === "local trace store" && f.kinds.includes("search")));
  assert.ok(found.every((f) => ["local trace store", "Wrangler log file"].includes(f.store)));
  // Everything sent in a body, the POST form of search included, was found nowhere.
  assert.ok(
    inLog.every((l) => l.startsWith("[wrangler:info]") && !l.includes("search")),
    inLog.join("\n"),
  );
  // Positive control: the search would have found a canary that was stored.
  await s.sql(
    "OPS",
    "INSERT INTO anonymous_feedback(day_utc,rating,lang,corpus_version,model_version) VALUES('d','helpful','en','c',?)",
    [MARK],
  );
  assert.ok(walk(s.state).some((f) => readFileSync(f).includes(MARK)));
  await s.sql("OPS", "DELETE FROM anonymous_feedback WHERE model_version=?", [MARK]);
});

test("THR-11 one hundred parallel visitors each get their own answer", async () => {
  const res = await Promise.all(
    Array.from({ length: 100 }, async (_, i) => {
      const ref = `${2 + (i % 5)}.${1 + (i % 27)}`;
      const r = await s.chat({ message: ref, plan: { caps: { guided: 1e12, safety: 0 }, now: Date.UTC(2036, 0, 1) } });
      const shown = (r.events.find((e) => e.name === "citations")?.data.bundles as { ref: string }[] | undefined)?.[0]
        ?.ref;
      return { ref, shown, id: r.id, ids: new Set(r.events.map((e) => e.data.request_id)), cookie: r.cookie };
    }),
  );
  assert.ok(res.every((r) => r.ref === r.shown && r.ids.size === 1 && r.ids.has(r.id)));
  assert.equal(new Set(res.map((r) => r.id)).size, 100);
  assert.equal(new Set(res.map((r) => r.cookie)).size, 100);
  log.isolation = { visitors: 100, crossed: 0 };
});

test("THR-05 cross-origin requests are refused and no CORS header is sent", async () => {
  const body = JSON.stringify({ v: 1, message: "synthetic-acute", lang: "en" });
  const post = (headers: Record<string, string>) =>
    new Promise<{ status: number; cors: boolean }>((ok, bad) => {
      const q = request(`${s.url}/api/chat`, { method: "POST", headers }, (r) => {
        r.resume();
        r.on("end", () => ok({ status: r.statusCode ?? 0, cors: "access-control-allow-origin" in r.headers }));
      });
      q.on("error", bad);
      q.end(body);
    });
  const J = "application/json";
  const out = {
    same: await post({ origin: s.url, "content-type": J }),
    other: await post({ origin: "https://evil.example", "content-type": J }),
    nullOrigin: await post({ origin: "null", "content-type": J }),
    missing: await post({ "content-type": J }),
    prefix: await post({ origin: `${s.url}.evil.example`, "content-type": J }),
    formPost: await post({ origin: s.url, "content-type": "text/plain" }),
  };
  assert.deepEqual(
    Object.values(out).map((x) => x.status),
    [200, 403, 403, 403, 403, 403],
  );
  assert.ok(Object.values(out).every((x) => !x.cors));
  const pre = await fetch(`${s.url}/api/chat`, {
    method: "OPTIONS",
    headers: { "access-control-request-method": "POST" },
  });
  assert.equal(pre.headers.get("access-control-allow-origin"), null);
  log.crossOrigin = out;
});

test("THR-06 THR-07 forged, altered, expired and replayed credentials", async () => {
  const good = (await s.chat({ message: "2.1" })).cookie;
  const [name, value] = good.split("=") as [string, string];
  const [id, exp, sig] = value.split(".") as [string, string, string];
  const flip = (x: string) => (x[0] === "A" ? "B" : "A") + x.slice(1);
  const bad = {
    unsigned: `${name}=${id}.${exp}`,
    badSignature: `${name}=${id}.${exp}.${flip(sig)}`,
    otherId: `${name}=${crypto.randomUUID()}.${exp}.${sig}`,
    longerLife: `${name}=${id}.${Number(exp) + 9999}.${sig}`,
    garbage: `${name}=%%%.x.!!`,
    empty: `${name}=`,
    plainName: `geeta_session=${value}`,
  };
  for (const [k, cookie] of Object.entries(bad))
    assert.equal((await s.chat({ message: "2.1", token: null, cookie })).error?.code, "VERIFICATION_REQUIRED", k);
  assert.equal((await s.chat({ message: "2.1", token: null, cookie: good })).state, "done");
  assert.equal(
    (await s.chat({ message: "2.1", token: null, cookie: good, plan: { now: Date.now() + 3_700_000 } })).error?.code,
    "VERIFICATION_REQUIRED",
  );
  assert.equal((await s.chat({ message: "2.1", token: "ok-once" })).state, "done");
  assert.equal((await s.chat({ message: "2.1", token: "ok-once" })).error?.code, "VERIFICATION_REQUIRED");
  const wrongHost = ["ok-x", "other-host"].join("@"); // mock value, checked by hostname
  assert.equal((await s.chat({ message: "2.1", token: wrongHost })).error?.code, "VERIFICATION_REQUIRED");
  const attrs = (await s.chat({ message: "2.1" })).headers.get("set-cookie") ?? "";
  for (const a of ["HttpOnly", "Secure", "SameSite=Strict", "Path=/", "Max-Age=3600"]) assert.ok(attrs.includes(a), a);
  assert.ok(!/domain=/i.test(attrs));
  const stored = (await s.sql("OPS", "SELECT session_hash FROM session_counters")).results.map((r) =>
    String(r.session_hash),
  );
  assert.ok(stored.length > 0 && !stored.some((x) => x.includes(id)));
  log.credentials = {
    refused: [...Object.keys(bad), "expired", "replayed Turnstile token", "wrong hostname"],
    sessionIdStoredInClear: false,
  };
});

test("THR-03 THR-09 request limits", async () => {
  const size = (body: string) => s.chat({ body }).then((r) => r.error?.code ?? r.state);
  const wide = (n: number) => "𑀓".repeat(n);
  const biggest = JSON.stringify({
    v: 1,
    message: wide(1500),
    lang: "hinglish",
    history: [0, 1, 2, 3].map((i) => ({ role: i % 2 ? "assistant" : "user", text: wide(500) })),
    turnstile_token: `ok-${"x".repeat(2045)}`,
  });
  const escaped = JSON.stringify({
    v: 1,
    message: "क".repeat(1500),
    lang: "hi",
    history: [0, 1, 2, 3].map(() => ({ role: "user", text: "क".repeat(500) })),
    turnstile_token: "ok-escaped",
  }).replace(/क/g, "\\u0915");
  const out = {
    largestLegalBytes: Buffer.byteLength(biggest),
    largestLegal: await size(biggest),
    escapedDevanagariBytes: escaped.length,
    escapedDevanagari: await size(escaped),
    over: await size(JSON.stringify({ v: 1, message: "x".repeat(16_500), lang: "en" })),
    message1501: await size(JSON.stringify({ v: 1, message: wide(1501), lang: "en", turnstile_token: "ok-a1" })),
    history2001: await size(
      JSON.stringify({ v: 1, message: "x", lang: "en", history: [{ role: "user", text: wide(2001) }] }),
    ),
    fiveItems: await size(
      JSON.stringify({ v: 1, message: "x", lang: "en", history: Array(5).fill({ role: "user", text: "x" }) }),
    ),
    systemRole: await size(
      JSON.stringify({ v: 1, message: "x", lang: "en", history: [{ role: "system", text: "x" }] }),
    ),
    prototype: await size('{"v":1,"message":"x","lang":"en","__proto__":{"a":1}}'),
    deep: await size(`{"v":1,"message":${"[".repeat(5000)}${"]".repeat(5000)}}`),
    array: await size("[]"),
  };
  assert.equal(out.largestLegal, "done");
  assert.equal(out.escapedDevanagari, "PAYLOAD_TOO_LARGE"); // legal by the character limits, refused by the byte limit
  assert.equal(out.over, "PAYLOAD_TOO_LARGE");
  for (const k of ["message1501", "history2001", "fiveItems", "systemRole", "prototype", "deep", "array"] as const)
    assert.equal(out[k], "INVALID_INPUT", k);
  // Chunked body with no declared length
  const chunked = await fetch(`${s.url}/api/chat`, {
    method: "POST",
    duplex: "half",
    headers: { origin: s.url, "content-type": "application/json" },
    body: new ReadableStream({
      start(c) {
        for (let i = 0; i < 40; i++) c.enqueue(new Uint8Array(1024).fill(32));
        c.close();
      },
    }),
  } as RequestInit);
  assert.equal(chunked.status, 413);
  log.limits = out;
});

test("the harness's own test hooks refuse callers without this run's key", async () => {
  const body = JSON.stringify({ db: "OPS", sql: "SELECT 1" });
  for (const headers of [new Headers(), new Headers({ "x-g1f-hook": "guess" })])
    assert.equal((await fetch(`${s.url}/__test/sql`, { method: "POST", headers, body })).status, 404);
  assert.equal((await fetch(`${s.url}/__test/provider`)).status, 404);
});

test("SEC-05 cache headers", async () => {
  const cache = async (p: string) => (await fetch(s.url + p)).headers.get("cache-control");
  assert.equal((await s.chat({ message: "2.1" })).headers.get("cache-control"), "no-store");
  assert.equal(await cache("/api/verses/search?q=anger"), "no-store");
  assert.equal(await cache("/api/health"), "no-store");
  assert.equal(await cache("/api/verses/2/47"), "public, max-age=3600");
  assert.equal(await cache("/api/verses/99/99"), "no-store");
  evidence("fea14", log);
});
