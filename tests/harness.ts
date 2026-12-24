/** Test support. Everything runs on this machine; any attempt to reach another one fails and is counted. */

import { readdirSync, readFileSync } from "node:fs";
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { publishSql, splitSql } from "../corpus/publish.ts";
import { syntheticCorpus } from "../corpus/synthetic.ts";
import type { StreamEvent } from "../src/contracts/api.ts";
import { type Ending, readStream } from "../src/web/stream.ts";
import { createFakeBotCheck, createFakes, type Observe, SYNTHETIC_PROFILES } from "../src/worker/adapters/fakes.ts";
import { syntheticScreen } from "../src/worker/adapters/synthetic-screen.ts";
import { type AppDeps, createApp } from "../src/worker/api/app.ts";
import { TIMING } from "../src/worker/chat/deadline.ts";
import { CORPUS } from "../src/worker/config.ts";
import { CAPS } from "../src/worker/guard/cost.ts";

// "localhost" has two addresses and Node gives each 250 ms, which is too short while several browsers start.
setDefaultAutoSelectFamilyAttemptTimeout(5000);

export const ROOT = new URL("..", import.meta.url).pathname;
export const read = (path: string) => readFileSync(ROOT + path, "utf8");
export const TEST_KEY = "local-test-key-not-a-secret";
export const HOUR = 3_600_000;
export const NOON = Date.parse("2026-12-24T12:00:00Z");

async function load(db: D1Database, sql: string) {
  const statements = splitSql(sql);
  for (let i = 0; i < statements.length; i += 60) await db.batch(statements.slice(i, i + 60).map((s) => db.prepare(s)));
}
/** splitSql drops nothing but comments, so this is the same SQL that `npm run dev` loads. */
export async function seed(mf: Miniflare, corpus = true) {
  const [c, o] = await Promise.all([mf.getD1Database("CORPUS"), mf.getD1Database("OPS")]);
  await Promise.all([
    corpus ? load(c as D1Database, publishSql(syntheticCorpus()).sql) : null,
    load(
      o as D1Database,
      readdirSync(`${ROOT}migrations/ops`)
        .sort()
        .map((f) => read(`migrations/ops/${f}`))
        .join("\n"),
    ),
  ]);
  return { corpus: c as D1Database, ops: o as D1Database };
}

/** Databases only. The application runs in this process, so tests can control its clock and providers. */
export async function databases(corpus = true) {
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: "export default { fetch: () => new Response() }",
      compatibilityDate: "2026-12-17",
      d1Databases: ["CORPUS", "OPS"],
      telemetry: { enabled: false },
      cf: false,
    }),
  );
  return { mf, ...(await seed(mf, corpus)) };
}

/** The local Worker bundle in workerd, with static assets, as a visitor would reach it. Needs `npm run build`. */
export async function worker(
  options: { https?: boolean; entry?: "local" | "release"; key?: string; persist?: string; seeded?: boolean } = {},
) {
  const logs: string[] = [];
  let outbound = 0;
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: [{ type: "ESModule", path: `${ROOT}dist/worker-${options.entry ?? "local"}/worker.js` }],
      modulesRoot: ROOT,
      host: "localhost",
      port: 0,
      https: options.https ?? false,
      compatibilityDate: "2026-12-17",
      d1Databases: ["CORPUS", "OPS"],
      bindings: options.key === "" ? {} : { SESSION_KEY: options.key ?? TEST_KEY },
      ratelimits: { ADDRESS_LIMIT: { namespace_id: "1", simple: { limit: 300, period: 60 } } },
      assets: {
        directory: `${ROOT}dist/web`,
        binding: "ASSETS",
        run_worker_first: ["/api/*"],
        routerConfig: { has_user_worker: true },
      },
      telemetry: { enabled: false },
      cf: false,
      ...(options.persist ? { resourcePersistencePath: options.persist } : {}),
      handleStructuredLogs: (l: unknown) => logs.push(JSON.stringify(l)),
      outboundService: () => {
        outbound++;
        return new Response("no network in tests", { status: 599 });
      },
    } as Parameters<typeof convertV4MiniflareOptions>[0]),
  );
  try {
    const url = (await mf.ready).origin;
    const dbs = options.seeded
      ? { corpus: (await mf.getD1Database("CORPUS")) as D1Database, ops: (await mf.getD1Database("OPS")) as D1Database }
      : await seed(mf);
    return { mf, url, logs, outbound: () => outbound, ...dbs };
  } catch (e) {
    await mf.dispose(); // otherwise the runtime keeps the test process alive for ever
    throw e;
  }
}

export interface Chat {
  status: number;
  headers: Headers;
  cookie: string;
  raw: string;
  events: StreamEvent[];
  names: string[];
  ending?: Ending;
  error?: { code: string; retry_after_s?: number; resets_at?: string };
  body?: { safety?: string; support?: { url: string } };
}
export const one = <N extends StreamEvent["name"]>(c: Chat, name: N) =>
  c.events.find((e) => e.name === name)?.data as Extract<StreamEvent, { name: N }>["data"] | undefined;
export const warnings = (c: Chat) => c.events.flatMap((e) => (e.name === "warning" ? [e.data.code] : []));

/** Checks a chat response against the shared contract while reading it, with the browser's own reader. */
export async function readChat(r: Response): Promise<Chat> {
  const base = {
    status: r.status,
    headers: r.headers,
    cookie: (r.headers.get("set-cookie") ?? "").split(";")[0] ?? "",
    events: [] as StreamEvent[],
    names: [] as string[],
  };
  if (!r.headers.get("content-type")?.startsWith("text/event-stream")) {
    const raw = await r.text();
    const body = JSON.parse(raw);
    return { ...base, raw, body, error: body.error };
  }
  const [a, b] = (r.body as ReadableStream<Uint8Array>).tee();
  const [ending, raw] = await Promise.all([
    readStream(a, (e) => {
      base.events.push(e);
      base.names.push(e.name);
    }),
    new Response(b).text(),
  ]);
  return { ...base, ending, raw };
}
let tokens = 0;
export const token = () => `local-${process.pid}-${String(++tokens).padStart(8, "0")}`;
export function chatRequest(url: string, message: string, o: ChatOptions = {}) {
  const t = o.token === undefined && !o.cookie ? token() : o.token;
  return new Request(`${url}/api/chat`, {
    method: "POST",
    headers: {
      origin: url,
      "content-type": "application/json",
      ...(o.cookie ? { cookie: o.cookie } : {}),
      ...o.headers,
    },
    body:
      o.body ??
      JSON.stringify({
        v: 1,
        message,
        lang: o.lang ?? "auto",
        ...(o.history ? { history: o.history } : {}),
        ...(t ? { turnstile_token: t } : {}),
      }),
    signal: o.signal ?? null,
  });
}
export interface ChatOptions {
  cookie?: string;
  token?: string | null;
  lang?: string;
  history?: { role: string; text: string }[];
  headers?: Record<string, string>;
  body?: string;
  signal?: AbortSignal;
}

/** The application with real local databases, mock providers and a clock the test can move. */
export function inProcess(dbs: { corpus: D1Database; ops: D1Database }, change: Partial<AppDeps> = {}) {
  const clock = { at: 0, now: () => Date.now() + clock.at };
  const calls: { stage: string; body: string }[] = [];
  const observe: Observe = (stage, body) => calls.push({ stage, body });
  const deps: AppDeps = {
    ...CORPUS,
    corpusDb: dbs.corpus,
    opsDb: dbs.ops,
    addressLimit: { limit: async () => ({ success: true }) },
    sessionKey: TEST_KEY,
    screen: syntheticScreen,
    providers: () => createFakes(observe),
    profiles: SYNTHETIC_PROFILES,
    botCheck: createFakeBotCheck(),
    allowSynthetic: true,
    caps: CAPS,
    timing: TIMING,
    clock,
    ...change,
  };
  const app = createApp(() => deps);
  const url = "http://localhost";
  const fetch = async (request: Request) => {
    const waiting: Promise<unknown>[] = [];
    const ctx = { waitUntil: (p: Promise<unknown>) => waiting.push(p), passThroughOnException() {}, props: {} };
    const response = await app.fetch(request, {}, ctx as unknown as ExecutionContext);
    return { response, settled: () => Promise.all(waiting) };
  };
  const chat = async (message: string, o: ChatOptions = {}) => {
    const { response, settled } = await fetch(chatRequest(url, message, o));
    const result = await readChat(response);
    await settled();
    return result;
  };
  const post = async (path: string, body: unknown, headers: Record<string, string> = {}) =>
    (
      await fetch(
        new Request(url + path, {
          method: "POST",
          headers: { origin: url, "content-type": "application/json", ...headers },
          body: JSON.stringify(body),
        }),
      )
    ).response;
  return { url, deps, clock, calls, stages: () => calls.map((c) => c.stage), fetch, chat, post };
}
export const reservations = async (ops: D1Database) =>
  (
    await ops
      .prepare("SELECT reserved, used, reported, state, discrepancy, pool FROM budget_reservations ORDER BY created_at")
      .all<{
        reserved: number;
        used: number;
        reported: number | null;
        state: string;
        discrepancy: number;
        pool: string;
      }>()
  ).results;
export const counters = async (ops: D1Database) =>
  (await ops.prepare("SELECT attempts, turns FROM session_counters").all<{ attempts: number; turns: number }>())
    .results;
export const wipe = (ops: D1Database) =>
  ops.batch(
    ["budget_reservations", "session_counters", "anonymous_feedback"].map((t) => ops.prepare(`DELETE FROM ${t}`)),
  );
