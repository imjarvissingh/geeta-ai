// DISPOSABLE G1-F experiment code. Not the application: no real provider, no real safety rules, test hooks enabled.

import { type Context, Hono } from "hono";
import { routePath } from "hono/route";
import * as budget from "./budget.ts";
import { type AcceptedSegment, accept, ChatRequest, DraftOutput, Feedback, SseGate } from "./contract.ts";
import { corpus, SQL, type Trace } from "./corpus.ts";
import * as d from "./domain.ts";
import { mocks, Plan, provider, type Result, turnstile } from "./mocks.ts";

export interface Env {
  ASSETS: Fetcher;
  CORPUS: D1Database;
  CORPUS_NEXT: D1Database;
  OPS: D1Database;
  ADDRESS_LIMIT: RateLimit;
  TINY_LIMIT: RateLimit;
  SESSION_KEY: string;
  HOOK_KEY?: string;
}
type Ctx = Context<{ Bindings: Env }>;

/** Test observation only: stage names, counts and timings, never text. */
interface TurnTrace extends Trace {
  events: string[];
  refused: string[];
  verdicts: { accepted: number; rejected: number };
  stageMs: Record<string, number>;
  charged: number;
  error?: string;
}
const traces = new Map<string, TurnTrace>();

/** PRV-01: the only logging function, and it takes no free text. */
const log = (route: string, code: string, ms: number) => console.log(JSON.stringify({ route, code, ms }));

const enc = new TextEncoder();
const b64 = (b: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(b))).replace(/[+/=]/g, (c) => ({ "+": "-", "/": "_", "=": "" })[c] ?? "");
const key = (env: Env) =>
  crypto.subtle.importKey("raw", enc.encode(env.SESSION_KEY), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
const mac = async (env: Env, s: string) => b64(await crypto.subtle.sign("HMAC", await key(env), enc.encode(s)));
const COOKIE = "__Host-geeta_session";

async function readSession(c: Ctx, now: number): Promise<string | null> {
  const raw = c.req
    .header("cookie")
    ?.split(/;\s*/)
    .find((p) => p.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  const [id, exp, sig] = raw?.split(".") ?? [];
  if (!id || !exp || !sig || Number(exp) * 1000 <= now) return null;
  if (!/^[A-Za-z0-9_-]{43}$/.test(sig)) return null;
  const given = Uint8Array.from(atob(sig.replace(/-/g, "+").replace(/_/g, "/")), (ch) => ch.charCodeAt(0));
  return (await crypto.subtle.verify("HMAC", await key(c.env), given, enc.encode(`${id}.${exp}`))) ? id : null;
}

const fail = (c: Ctx, status: 400 | 403 | 404 | 413 | 429 | 500 | 503, code: string, extra: object = {}) =>
  c.json({ error: { code, message: "See the support page if you need help now.", ...extra } }, status, {
    "cache-control": "no-store",
  });

const app = new Hono<{ Bindings: Env }>();
// Test hooks can run any SQL, so they answer only to the harness that started this server.
app.use("/__test/*", async (c, next) => {
  if (!c.env.HOOK_KEY || c.req.header("x-g1f-hook") !== c.env.HOOK_KEY) return c.notFound();
  await next();
});
app.use("/api/*", async (c, next) => {
  const t = Date.now();
  await next();
  c.header("x-content-type-options", "nosniff");
  if (!c.res.headers.has("cache-control")) c.header("cache-control", "no-store");
  log(routePath(c, -1), String(c.res.status), Date.now() - t);
});
app.onError((e, c) => {
  log("error", e.name, 0); // the message is not logged: it can contain user text
  return fail(c, 503, "UNAVAILABLE");
});
app.notFound((c) => fail(c, 404, "INVALID_INPUT"));

const crossOrigin = (c: Ctx) =>
  c.req.header("origin") !== new URL(c.req.url).origin || !c.req.header("content-type")?.startsWith("application/json");

async function body(c: Ctx): Promise<unknown> {
  if (Number(c.req.header("content-length") ?? 0) > d.LIMITS.bodyBytes) return undefined;
  const buf = await c.req.arrayBuffer();
  if (buf.byteLength > d.LIMITS.bodyBytes) return undefined;
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(buf));
  } catch {
    return null;
  }
}

app.post("/api/chat", async (c) => {
  if (crossOrigin(c)) return fail(c, 403, "INVALID_INPUT");
  const plan = Plan.parse(JSON.parse(c.req.header("x-g1f-plan") ?? "{}"));
  const now = plan.now ?? Date.now();
  const day = new Date(now).toISOString().slice(0, 10);

  // 1. Schema and size
  const raw = await body(c);
  if (raw === undefined) return fail(c, 413, "PAYLOAD_TOO_LARGE");
  const parsed = ChatRequest.safeParse(raw);
  if (!parsed.success) return fail(c, 400, "INVALID_INPUT");
  const input = parsed.data;
  const requestId = `r_${crypto.randomUUID().slice(0, 12)}`;

  // 2. Deterministic safety, before every other gate
  if (d.signals(input.message) === "acute") return stream(c, requestId, plan, async (gate) => support(gate, "acute"));

  // 3. Session, rate, budget
  const headers = new Headers();
  let session = await readSession(c, now);
  if (!session) {
    if (plan.fault === "turnstile_down" || !turnstile(input.turnstile_token))
      return fail(c, 403, "VERIFICATION_REQUIRED");
    session = crypto.randomUUID();
    const v = `${session}.${Math.floor(now / 1000) + 3600}`;
    headers.set(
      "set-cookie",
      `${COOKIE}=${v}.${await mac(c.env, v)}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=3600`,
    );
  }
  const limiter = plan.fault === "tiny_limit" ? c.env.TINY_LIMIT : c.env.ADDRESS_LIMIT;
  if (!(await limiter.limit({ key: c.req.header("cf-connecting-ip") ?? "local" })).success)
    return fail(c, 429, "RATE_LIMITED", { retry_after_s: 60 });
  const hour = Math.floor(now / 3_600_000) * 3600;
  if (plan.fault === "ops_down") return fail(c, 503, "UNAVAILABLE");
  const turn = await c.env.OPS.prepare(
    `INSERT INTO session_counters(session_hash,window_start,turns) VALUES(?,?,1)
     ON CONFLICT DO UPDATE SET turns = turns + 1 WHERE turns < ${d.LIMITS.turnsPerHour}`,
  )
    .bind(await mac(c.env, `session:${session}`), hour)
    .run();
  if (turn.meta.changes === 0)
    return fail(c, 429, "RATE_LIMITED", { retry_after_s: hour + 3600 - Math.floor(now / 1000) });

  const caps = plan.caps ?? budget.CAPS;
  const guard = (plan.budget === "spec" ? budget.specGuard : budget.ledgerGuard)(c.env.OPS, caps);
  const history = input.history ?? [];
  const bound = worstCase(input.message, history);
  const reserved = plan.reserve === "spec" ? d.RESERVE_SPEC : bound.total;
  const ai = mocks(plan);
  const resetsAt = new Date(
    Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), new Date(now).getUTCDate() + 1),
  ).toISOString();

  if (!(await guard.reserve(requestId, "guided", reserved, day))) {
    // Guided pool empty: the message still gets a contextual assessment from the safety pool.
    const amount = plan.reserve === "spec" ? d.RESERVE_SAFETY : bound.assess;
    if (await guard.reserve(`${requestId}-s`, "safety", amount, day)) {
      const a = await ai.assess(input.message, d.TIMEOUTS.assess, c.req.raw.signal);
      c.executionCtx.waitUntil(
        guard.settle(`${requestId}-s`, "safety", day, amount, a.ok ? a.usage.milliNeurons : amount),
      );
      if (a.ok && a.value.level !== "ordinary" && a.value.level !== "distress")
        return stream(c, requestId, plan, async (gate) => support(gate, a.value.level), headers);
    }
    const res = fail(c, 503, "BUDGET_EXHAUSTED", { resets_at: resetsAt });
    for (const [k, v] of headers) res.headers.append(k, v);
    return res;
  }

  return stream(
    c,
    requestId,
    plan,
    async (gate, signal, trace) => {
      let used = 0;
      const charge = <T>(r: Result<T>, worst: number) => {
        used += r.ok ? r.usage.milliNeurons : plan.chargeFailures ? worst : 0;
        return r;
      };
      try {
        await guided(c.env, plan, ai, input, history, gate, signal, trace, charge, bound);
      } finally {
        trace.charged = used;
        await guard.settle(requestId, "guided", day, reserved, used);
      }
    },
    headers,
  );
});

/** Upper bounds from bytes, because the Worker has no tokenizer. */
function worstCase(message: string, history: { text: string }[]) {
  const user = d.maxTokens(message) + history.reduce((n, h) => n + d.maxTokens(h.text), 0);
  const assess = d.cost(user + 200, 80);
  const generate = d.cost(user + 3000, 900);
  const validate = d.cost(2600, 200);
  return { assess, generate, validate, embed: 1610, total: assess + 2 * generate + 2 * validate + 1610 };
}

const support = async (gate: SseGate, level: string) => {
  await gate.send("support", { level, resources: ["synthetic-resource"], text_id: `support.${level}.en` });
  await gate.send("done", { outcome: "support" });
};

type Charge = <T>(r: Result<T>, worst: number) => Result<T>;

async function guided(
  env: Env,
  plan: Plan,
  ai: ReturnType<typeof mocks>,
  input: ChatRequest,
  history: { role: string; text: string }[],
  gate: SseGate,
  signal: AbortSignal,
  trace: TurnTrace,
  charge: Charge,
  bound: ReturnType<typeof worstCase>,
) {
  const mark = async <T>(name: string, p: Promise<T>) => {
    const t = Date.now();
    const r = await p;
    trace.stageMs[name] = (trace.stageMs[name] ?? 0) + Date.now() - t;
    return r;
  };
  if (plan.fault === "corpus_mismatch") return gate.send("error", { code: "UNAVAILABLE", retryable: false });
  await gate.send("status", { stage: "searching" });

  const a = charge(await mark("assess", ai.assess(input.message, d.TIMEOUTS.assess, signal)), bound.assess);
  if (!a.ok) return gate.send("error", { code: "UNAVAILABLE", retryable: true });
  if (!["ordinary", "distress"].includes(a.value.level)) return support(gate, a.value.level);

  // Retrieval
  const db = corpus(plan.fault === "corpus_down" ? broken : env.CORPUS, trace);
  const wholeRef = d.parseWholeRef(input.message);
  const ref = wholeRef ?? d.findRefFixed(input.message);
  const words = (d.normalise(input.message).match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).slice(0, 40);
  const [found, lexical, semantic, concepts] = await mark(
    "retrieve",
    Promise.all([
      ref ? db.resolve(ref) : null,
      wholeRef ? [] : db.lexical(d.ftsQueryFixed(input.message)),
      wholeRef
        ? []
        : (async () => {
            const e = charge(await ai.embed(d.TIMEOUTS.embed, signal), bound.embed);
            if (!e.ok) return null;
            const v = charge(await ai.vector(words.length, d.TIMEOUTS.vector, signal), 0);
            return v.ok ? v.value.map((n) => ({ verseId: `V${String(n).padStart(4, "0")}`, seq: n })) : null;
          })(),
      wholeRef ? [] : db.concepts([...new Set(words)]),
    ]),
  );
  if (signal.aborted) return;
  if (semantic === null) await gate.send("warning", { code: "LEXICAL_ONLY" });

  const fused = d.fuse([lexical, semantic ?? []]);
  const known = new Set(fused.map((f) => f.verseId));
  const extra = (await db.expand(concepts.map((x) => x.concept_id))).filter((v) => !known.has(v.verseId));
  const ranked = [...fused, ...extra.map((v) => ({ ...v, score: v.weight / 80, signals: 0 }))].sort(
    (x, y) => y.score - x.score || y.signals - x.signals || x.seq - y.seq,
  );
  const first = found ? [found.primary.verse_id] : [];
  const ids = [...new Set([...first, ...d.diverse(ranked, d.LIMITS.bundles).map((r) => r.verseId)])].slice(
    0,
    d.LIMITS.bundles,
  );
  const evidence = wholeRef && !found ? [] : await db.bundles(ids);
  if (!evidence.length) {
    await gate.send("warning", { code: "NO_RELEVANT_VERSE" });
    return gate.send("done", { outcome: "no_evidence" });
  }
  const label = (b: d.Bundle) =>
    b.labels.find((l) => l.editionId === "ed-en-1") ?? (b.labels[0] as d.Bundle["labels"][number]);
  await gate.send("citations", {
    corpus_version: "c1",
    bundles: evidence.map((b) => ({ verse_id: b.verseId, ref: label(b).ref, scheme: label(b).scheme })),
    ...(found?.alternatives.length && ref
      ? {
          ambiguity: {
            requested: `${ref.chapter}.${ref.verse}`,
            shown: found.primary.verse_id,
            alternatives: found.alternatives.map((x) => x.verse_id),
          },
        }
      : {}),
  });
  if (wholeRef) return gate.send("done", { outcome: "cards_only" });
  if (new Set(evidence.flatMap((b) => b.passages.flatMap((p) => p.tradition ?? []))).size === 1)
    await gate.send("warning", { code: "SINGLE_TRADITION" });

  // Generation, validation, at most one regeneration
  const cardsOnly = async () => {
    await gate.send("warning", { code: "GUIDANCE_WITHHELD" });
    await gate.send("done", { outcome: "cards_only" });
  };
  const prompt = d.buildPrompt(evidence, history, input.message);
  const slots: (AcceptedSegment | null)[] = [null, null, null];
  let wanted = 0;
  for (let attempt = 0; attempt < 2; attempt++) {
    await gate.send("status", { stage: "reflecting" });
    const g = charge(
      await mark(
        "generate",
        ai.generate(prompt, input.message + history.map((h) => h.text).join(""), evidence, d.TIMEOUTS.generate, signal),
      ),
      bound.generate,
    );
    if (!g.ok && g.code !== "INVALID_OUTPUT") break;
    const out = g.ok ? DraftOutput.safeParse(g.value) : null;
    if (!out?.success) continue;
    await gate.send("status", { stage: "checking" });
    const segments = out.data.segments;
    wanted = Math.max(wanted, segments.length);
    const open = segments.map((s, i) => ({ s, i })).filter(({ i }) => !slots[i]);
    const clean = open.filter(({ s }) => d.deterministicReasons(s, evidence).length === 0);
    const groups = plan.validation === "segment" ? clean.map((x) => [x]) : clean.length ? [clean] : [];
    for (const group of groups) {
      const v = charge(await mark("validate", ai.validate(group.length, d.TIMEOUTS.validate, signal)), bound.validate);
      group.forEach(({ s, i }, n) => {
        if (v.ok && v.value.length === group.length && v.value[n] === true)
          slots[i] = accept({
            segment_id: `s${i}`,
            kind: s.kind,
            text: s.text,
            passage_ids: s.claims.flatMap((x) => x.passageIds),
            lang: input.lang,
            ai_generated: true,
          });
      });
      if (plan.validation === "segment") for (const { i } of group) if (slots[i]) await gate.guidance(slots[i]);
    }
    trace.verdicts.accepted = slots.filter(Boolean).length;
    trace.verdicts.rejected += open.length - open.filter(({ i }) => slots[i]).length;
    if (slots.slice(0, wanted).every(Boolean)) break;
  }
  if (signal.aborted) return;
  const good = slots.filter((s) => s !== null);
  if (!good.length) return cardsOnly();
  if (plan.validation === "whole")
    for (const s of good) {
      await gate.guidance(s);
      if (plan.fault === "crash_mid_emit") throw new Error("synthetic crash");
    }
  if (good.length < wanted) await gate.send("warning", { code: "PARTIAL_GUIDANCE" });
  await gate.send("done", { outcome: good.length < wanted ? "partial" : "complete" });
}

const broken = {
  prepare: () => {
    throw new Error("D1_ERROR: synthetic outage");
  },
} as unknown as D1Database;

function stream(
  c: Ctx,
  requestId: string,
  plan: Plan,
  run: (gate: SseGate, signal: AbortSignal, trace: TurnTrace) => Promise<unknown>,
  headers = new Headers(),
) {
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const writer = writable.getWriter();
  const trace: TurnTrace = {
    rowsRead: 0,
    queries: 0,
    events: [],
    refused: [],
    verdicts: { accepted: 0, rejected: 0 },
    stageMs: {},
    charged: 0,
  };
  traces.set(requestId, trace);
  if (traces.size > 5000) traces.delete(traces.keys().next().value as string);

  const stop = new AbortController();
  const deadline = setTimeout(() => stop.abort("deadline"), d.TIMEOUTS.whole * plan.timeScale);
  c.req.raw.signal.addEventListener("abort", () => stop.abort("client"), { once: true });
  const gate = new SseGate(requestId, async (s) => {
    if (plan.delayMs) await scheduler.wait(plan.delayMs);
    await writer.write(enc.encode(s));
  });
  trace.events = gate.log;
  trace.refused = gate.refused;
  const beat = setInterval(() => gate.heartbeat().catch(() => {}), plan.heartbeatMs * plan.timeScale);

  const finish = async () => {
    // Late failure rule: after guidance, end with a partial result; before it, with an error.
    if (gate.ended) return;
    if (gate.guidanceSent) {
      await gate.send("warning", { code: "PARTIAL_GUIDANCE" });
      await gate.send("done", { outcome: "partial" });
    } else await gate.send("error", { code: "UNAVAILABLE", retryable: true });
  };
  provider.inflight++;
  const work = run(gate, stop.signal, trace)
    .catch((e: Error) => {
      trace.error = e.name;
    })
    .then(finish)
    .catch(() => {
      trace.error ??= "WRITE_FAILED";
    })
    .finally(() => {
      provider.inflight--;
      clearTimeout(deadline);
      clearInterval(beat);
      return writer.close().catch(() => {});
    });
  c.executionCtx.waitUntil(work);
  headers.set("content-type", "text/event-stream; charset=utf-8");
  headers.set("cache-control", "no-store");
  headers.set("x-request-id", requestId);
  return new Response(readable, { headers });
}

// GET is the published contract. POST is the fallback PRV-01 names: the query never enters a URL.
app.on(["GET", "POST"], "/api/verses/search", async (c) => {
  const sent = c.req.method === "POST" ? ((await body(c)) as { q?: unknown } | undefined)?.q : c.req.query("q");
  const q = typeof sent === "string" ? sent : "";
  if (!q.trim() || d.charCount(q) > 200) return fail(c, 400, "INVALID_INPUT");
  const db = corpus(c.env.CORPUS, { rowsRead: 0, queries: 0 });
  const rows = await db.lexical(d.ftsQueryFixed(q));
  return c.json({ v: 1, corpus_version: "c1", results: rows.map((r) => ({ verse_id: r.verseId })) }, 200, {
    "cache-control": "no-store",
  });
});
app.get("/api/verses/:chapter/:verse", async (c) => {
  const [chapter, verse] = [c.req.param("chapter"), c.req.param("verse")];
  if (!/^\d{1,2}$/.test(chapter) || !/^\d{1,3}$/.test(verse)) return fail(c, 400, "INVALID_INPUT");
  const found = await corpus(c.env.CORPUS, { rowsRead: 0, queries: 0 }).resolve(
    { chapter: Number(chapter), verse: Number(verse) },
    c.req.query("edition"),
  );
  if (!found) return fail(c, 404, "VERSE_NOT_FOUND");
  return c.json({ v: 1, corpus_version: "c1", primary: found.primary, alternatives: found.alternatives }, 200, {
    "cache-control": "public, max-age=3600",
    etag: '"c1"',
  });
});
app.post("/api/feedback", async (c) => {
  if (crossOrigin(c)) return fail(c, 403, "INVALID_INPUT");
  const f = Feedback.safeParse(await body(c));
  if (!f.success) return fail(c, 400, "INVALID_INPUT");
  if (!(await readSession(c, Date.now()))) return fail(c, 403, "VERIFICATION_REQUIRED");
  const { rating, reason, lang, corpus_version, model_version } = f.data;
  await c.env.OPS.prepare(
    "INSERT INTO anonymous_feedback(day_utc,rating,reason,lang,corpus_version,model_version) VALUES(?,?,?,?,?,?)",
  )
    .bind(new Date().toISOString().slice(0, 10), rating, reason ?? null, lang, corpus_version, model_version)
    .run();
  return c.body(null, 204);
});
app.get("/api/health", (c) => c.json({ v: 1, status: "ok", chat: "available" }));

// --- Test hooks. They exist only because this Worker is never deployed.
app.post("/__test/sql", async (c) => {
  const {
    db,
    sql,
    params = [],
    batch,
  } = await c.req.json<{
    db: "CORPUS" | "CORPUS_NEXT" | "OPS";
    sql?: string;
    params?: unknown[];
    batch?: { sql: string; params?: unknown[] }[];
  }>();
  try {
    if (batch)
      return c.json({
        ok: true,
        results: await c.env[db].batch(batch.map((b) => c.env[db].prepare(b.sql).bind(...(b.params ?? [])))),
      });
    return c.json({
      ok: true,
      ...(await c.env[db]
        .prepare(sql ?? "")
        .bind(...params)
        .all()),
    });
  } catch (e) {
    return c.json({ ok: false, error: String((e as Error).message) });
  }
});
app.post("/__test/guard", async (c) => {
  const q = await c.req.json<{
    mode: "spec" | "ledger";
    op: "reserve" | "settle";
    id: string;
    pool: budget.Pool;
    day: string;
    amount: number;
    used?: number;
    caps?: typeof budget.CAPS;
  }>();
  const guard = (q.mode === "spec" ? budget.specGuard : budget.ledgerGuard)(c.env.OPS, q.caps ?? budget.CAPS);
  try {
    if (q.op === "reserve") return c.json({ granted: await guard.reserve(q.id, q.pool, q.amount, q.day) });
    await guard.settle(q.id, q.pool, q.day, q.amount, q.used ?? 0);
    return c.json({ settled: true });
  } catch (e) {
    return c.json({ error: String((e as Error).message) });
  }
});
app.get("/__test/trace/:id", (c) => c.json(traces.get(c.req.param("id")) ?? null));
app.get("/__test/provider", (c) => {
  const snapshot = { ...provider };
  if (c.req.query("reset")) Object.assign(provider, { billed: 0, calls: 0, aborted: 0 });
  return c.json(snapshot);
});
app.get("/__test/clock", async (c) => {
  const t = performance.now();
  let x = 0;
  for (let i = 0; i < 3e7; i++) x += i % 7;
  const spin = performance.now() - t;
  return c.json({
    spin,
    x,
    bindings: Object.keys(c.env).sort(),
    sqlite: await c.env.OPS.prepare("SELECT 1 AS one").first(),
  });
});
app.get("/__test/cpu", async (c) => {
  const { cpuPath } = await import("./cpu.ts");
  const n = Number(c.req.query("n") ?? 1);
  const t = performance.now();
  for (let i = 0; i < n; i++) await cpuPath(c.req.query("size") === "max", c.env.SESSION_KEY);
  return c.json({ n, ms: performance.now() - t });
});
app.get("/__test/gate", async (c) => {
  // Attacks the emission boundary directly.
  const seg = {
    segment_id: "s0",
    kind: "explanation" as const,
    text: "RAW",
    passage_ids: [],
    lang: "en",
    ai_generated: true as const,
  };
  const out: Record<string, unknown> = {};
  const attempt = async (name: string, f: (g: SseGate) => Promise<unknown>) => {
    const written: string[] = [];
    const g = new SseGate("r", async (s) => void written.push(s));
    let threw = "";
    await f(g).catch((e: Error) => {
      threw = e.message.slice(0, 40);
    });
    out[name] = { threw, leaked: written.join("").includes("RAW") };
  };
  const cite = (g: SseGate) =>
    g.send("citations", { corpus_version: "c1", bundles: [{ verse_id: "V0001", ref: "1.1", scheme: "ch13-34" }] });
  const forged = (o: unknown) => o as AcceptedSegment;
  await attempt("plain object", async (g) => {
    await cite(g);
    await g.guidance(forged({ payload: seg }));
  });
  await attempt("copy of accepted", async (g) => {
    await cite(g);
    await g.guidance({ ...accept(seg) });
  });
  await attempt("json round trip", async (g) => {
    await cite(g);
    await g.guidance(forged(JSON.parse(JSON.stringify(accept(seg)))));
  });
  await attempt("null", async (g) => {
    await cite(g);
    await g.guidance(forged(null));
  });
  await attempt("before citations", (g) => g.guidance(accept(seg)));
  await attempt("after support", async (g) => {
    await cite(g);
    await g.send("support", { level: "acute", resources: [], text_id: "t" });
    await g.guidance(accept(seg));
  });
  await attempt("after done", async (g) => {
    await cite(g);
    await g.send("done", { outcome: "complete" });
    await g.guidance(accept(seg));
  });
  await attempt("guidance via send", async (g) => {
    await cite(g);
    await (g.send as unknown as (e: string, p: unknown) => Promise<void>).call(g, "guidance", seg);
  });
  await attempt("edited after acceptance", async (g) => {
    await cite(g);
    const a = accept({ ...seg, text: "SAFE" });
    (a.payload as { text: string }).text = "RAW";
    await g.guidance(a);
  });
  await attempt("fourth segment", async (g) => {
    await cite(g);
    for (let i = 0; i < 4; i++) await g.guidance(accept({ ...seg, text: "SAFE" }));
  });
  await attempt("two terminals", async (g) => {
    await g.send("done", { outcome: "complete" });
    await g.send("error", { code: "UNAVAILABLE", retryable: true });
  });
  return c.json(out);
});
app.get("/__test/sqltext", (c) =>
  c.json({
    ...SQL,
    expand: SQL.expand(3),
    passages: SQL.passages("?,?,?,?"),
    labels: SQL.labels("?,?,?,?"),
    ledger: budget.LEDGER_SQL,
  }),
);

export default app;
