/** Transport: routes, limits, headers and error mapping. The only module that joins adapters to the domain. */
import { type Context, Hono } from "hono";
import {
  API_VERSION,
  ChatRequest,
  ClearRequest,
  ERROR_STATUS,
  type ErrorBody,
  type ErrorCode,
  FeedbackRequest,
  Lang,
  SearchRequest,
  type SearchResponse,
} from "../../contracts/api.ts";
import { LIMITS } from "../../contracts/limits.ts";
import { d1Corpus } from "../adapters/d1-corpus.ts";
import { d1Budget, d1Counters, saveFeedback } from "../adapters/d1-ops.ts";
import { Deadline, type Timing } from "../chat/deadline.ts";
import { SseGate } from "../chat/stream.ts";
import { notAssessed, refusalFields, sendSupport, Turn, type TurnDeps } from "../chat/turn.ts";
import { verifyProfiles } from "../guard/cost.ts";
import { createSession, issueReceipt, readReceipt, readSession, sessionHash } from "../guard/session.ts";
import { detectLang } from "../language.ts";
import type { BotCheck, Clock, CostProfiles, Pool, Providers, SafetyScreen } from "../ports.ts";
import { parseReference } from "../retrieval/references.ts";
import { toVerse } from "../retrieval/retrieve.ts";
import { ftsQuery } from "../retrieval/search.ts";

export interface AppDeps {
  corpusDb: D1Database;
  opsDb: D1Database;
  addressLimit: Pick<RateLimit, "limit">;
  sessionKey: string | undefined;
  /** null until a reviewed screen exists. Independent of the providers, and null keeps chat paused too. */
  screen: SafetyScreen | null;
  /** null until a provider, its cost profile and its bot check are approved. Any null keeps chat paused. */
  providers: (() => Providers) | null;
  profiles: CostProfiles | null;
  botCheck: BotCheck | null;
  allowSynthetic: boolean;
  corpusVersion: string;
  defaultEdition: string;
  caps: Record<Pool, number>;
  timing: Timing;
  clock: Clock;
}
type Env = { Bindings: object; Variables: { deps: AppDeps; code: string } };
type Ctx = Context<Env>;

/** PRV-01: the only logging function. Every field is a fixed name, a number or a route pattern. */
const log = (entry: { route: string; status: number; code: string; ms: number }) => console.log(JSON.stringify(entry));

const MESSAGES: Record<ErrorCode, string> = {
  INVALID_INPUT: "The request was not in the expected form.",
  VERIFICATION_REQUIRED: "Please complete the check and try again.",
  VERSE_NOT_FOUND: "There is no such verse in the available editions.",
  PAYLOAD_TOO_LARGE: "The request is too large.",
  RATE_LIMITED: "Too many requests. Please wait before trying again.",
  SAFETY_UNAVAILABLE: "The message could not be checked.",
  BUSY: "Many people are asking right now. Please try again shortly.",
  BUDGET_EXHAUSTED: "AI guidance is paused until the daily limit resets.",
  UNAVAILABLE: "This is temporarily unavailable.",
};

class Refused extends Error {
  readonly code: ErrorCode;
  readonly extra: { retry_after_s?: number; resets_at?: string };
  constructor(code: ErrorCode, extra: { retry_after_s?: number; resets_at?: string } = {}) {
    super(code);
    this.code = code;
    this.extra = extra;
  }
}

/** Reads at most the limit from the wire, whatever Content-Length claims. */
async function readJson(req: Request): Promise<unknown> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of req.body ?? []) {
    size += chunk.byteLength;
    if (size > LIMITS.bodyBytes) throw new Refused("PAYLOAD_TOO_LARGE");
    chunks.push(chunk);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    bytes.set(c, at);
    at += c.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new Refused("INVALID_INPUT");
  }
}
async function body<T>(
  c: Ctx,
  schema: { safeParse(v: unknown): { success: true; data: T } | { success: false } },
): Promise<T> {
  const type = c.req.header("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (c.req.header("origin") !== new URL(c.req.url).origin || type !== "application/json")
    throw new Refused("INVALID_INPUT");
  const parsed = schema.safeParse(await readJson(c.req.raw));
  if (!parsed.success) throw new Refused("INVALID_INPUT");
  return parsed.data;
}
async function limitAddress(c: Ctx) {
  const { success } = await c.var.deps.addressLimit.limit({ key: c.req.header("cf-connecting-ip") ?? "unknown" });
  if (!success) throw new Refused("RATE_LIMITED", { retry_after_s: 60 });
}

/** Startup check: any missing or mismatched part disables chat rather than running with less protection. */
async function chatDeps(d: AppDeps, providers: Providers | null): Promise<TurnDeps | null> {
  const profiles = verifyProfiles(d.profiles);
  const key = d.sessionKey;
  if (!d.screen || !providers || !profiles || !d.botCheck || !key) return null;
  const corpus = d1Corpus(d.corpusDb, d.defaultEdition);
  const meta = await corpus.meta();
  if (!servable(d, meta?.corpusVersion) || meta?.embeddingVersion !== providers.embedding.embeddingVersion) return null;
  return {
    providers,
    profiles,
    corpus,
    guard: d1Budget(d.opsDb, d.caps, d.clock),
    counters: d1Counters(d.opsDb, d.clock),
    corpusVersion: d.corpusVersion,
    defaultEdition: d.defaultEdition,
    timing: d.timing,
    receipt: (session, lang) =>
      issueReceipt(key, session, { model: providers.llm.modelVersion, corpus: d.corpusVersion, lang }, d.clock.now()),
  };
}
/** The hash of a valid session cookie, or a refusal. */
async function requireSession(c: Ctx): Promise<{ key: string; hash: string }> {
  const { sessionKey: key, clock } = c.var.deps;
  const id = key ? await readSession(key, c.req.header("cookie"), clock.now()) : null;
  if (!key || !id) throw new Refused("VERIFICATION_REQUIRED");
  return { key, hash: await sessionHash(key, id) };
}
const servable = (d: AppDeps, version: string | undefined) =>
  version === d.corpusVersion && (d.allowSynthetic || !version.startsWith("synthetic"));
async function openCorpus(d: AppDeps) {
  const corpus = d1Corpus(d.corpusDb, d.defaultEdition);
  if (!servable(d, (await corpus.meta())?.corpusVersion)) throw new Refused("UNAVAILABLE");
  return corpus;
}

export function createApp<B extends object>(wire: (env: B) => AppDeps) {
  const app = new Hono<Env>();

  app.use(async (c, next) => {
    const start = Date.now();
    c.set("deps", wire(c.env as B));
    await next();
    c.header("x-content-type-options", "nosniff");
    c.header("referrer-policy", "no-referrer");
    if (!c.res.headers.has("cache-control")) c.header("cache-control", "no-store");
    if (!c.res.headers.has("x-request-id")) c.header("x-request-id", crypto.randomUUID());
    // The matched pattern, never the path: an unknown path could contain anything.
    const route = ROUTES.has(c.req.path) ? c.req.path : c.req.path.startsWith("/api/verses/") ? "/api/verses" : "other";
    log({ route, status: c.res.status, code: c.get("code") ?? "OK", ms: Date.now() - start });
  });

  const refuse = (c: Ctx, e: Refused) => {
    c.set("code", e.code);
    const body: ErrorBody = { error: { code: e.code, message: MESSAGES[e.code], ...e.extra } };
    if (c.req.path === "/api/chat") {
      // Nothing was streamed, so nothing was assessed.
      body.safety = "SAFETY_UNAVAILABLE";
      body.support = notAssessed("en");
    }
    return c.json(body, ERROR_STATUS[e.code], { "cache-control": "no-store" });
  };
  // Other errors can carry database text or user input, so they are replaced by a fixed code.
  app.onError((e, c) => refuse(c, e instanceof Refused ? e : new Refused("UNAVAILABLE")));
  app.notFound((c) => {
    c.set("code", "NOT_FOUND");
    const error: ErrorBody["error"] = { code: "INVALID_INPUT", message: MESSAGES.INVALID_INPUT };
    return c.json({ error }, 404, { "cache-control": "no-store" });
  });

  app.post("/api/chat", async (c) => {
    const d = c.var.deps;
    const input = await body(c, ChatRequest); // step 1
    const providers = d.providers?.() ?? null;
    const requestId = crypto.randomUUID();
    const screen = d.screen?.signals(input.message).level ?? "none"; // step 2; without a screen, step 3 refuses
    if (screen !== "none") {
      const lang = input.lang === "auto" ? detectLang(input.message) : input.lang;
      return stream(c, requestId, (gate) => sendSupport(gate, "SCREEN_MATCHED", screen, lang));
    }

    await limitAddress(c); // step 3
    const deps = await chatDeps(d, providers);
    if (!deps || !d.botCheck || !d.sessionKey) throw new Refused("UNAVAILABLE");
    let session = await readSession(d.sessionKey, c.req.header("cookie"), d.clock.now());
    if (!session) {
      const token = input.turnstile_token;
      if (!token || !(await d.botCheck.verify(token).catch(() => false))) throw new Refused("VERIFICATION_REQUIRED");
      const created = await createSession(d.sessionKey, d.clock.now());
      session = created.id;
      c.header("set-cookie", created.cookie);
    }
    const hash = await sessionHash(d.sessionKey, session);
    const attempt = await deps.counters.attempt(hash);
    if (!attempt.allowed) throw new Refused("RATE_LIMITED", { retry_after_s: attempt.retryAfterS });

    const turn = new Turn(deps, input, requestId, hash);
    const refusal = await turn.admit(); // step 4
    if (refusal) {
      const { code, ...extra } = refusalFields(refusal);
      throw new Refused(code, extra);
    }
    return stream(c, requestId, (gate, deadline) => turn.run(gate, deadline), turn);
  });

  app.post("/api/verses/search", async (c) => {
    const { q, limit } = await body(c, SearchRequest);
    await limitAddress(c);
    const d = c.var.deps;
    const corpus = await openCorpus(d);
    const parsed = parseReference(q);
    const direct = parsed.kind === "reference" ? await corpus.resolveReference(parsed.ref) : null;
    const exact = direct ? [direct.primary, ...direct.alternatives] : [];
    const found =
      parsed.kind === "reference" && parsed.only ? [] : await corpus.search(ftsQuery(q), LIMITS.searchResults);
    const ids = [...new Set([...exact, ...found.map((f) => f.verseId)])].slice(0, limit ?? LIMITS.searchResults);
    const bundles = await corpus.loadBundles(ids, detectLang(q));
    const asked = parsed.kind === "reference" ? `${parsed.ref.chapter}.${parsed.ref.verse}` : undefined;
    const results = bundles.flatMap((b): SearchResponse["results"] => {
      const p = b.passages.find((x) => x.kind === "translation");
      if (!p) return [];
      const { verse_id, ref, scheme } = toVerse(b, d.defaultEdition, asked);
      const text = [...p.text];
      const snippet = text.length > 160 ? `${text.slice(0, 160).join("")}…` : p.text;
      return [{ verse_id, ref, scheme, snippet, attribution: p.attribution }];
    });
    return c.json({ v: API_VERSION, corpus_version: d.corpusVersion, results } satisfies SearchResponse);
  });

  app.get("/api/verses/:chapter/:verse", async (c) => {
    const { chapter, verse } = c.req.param();
    const edition = c.req.query("edition");
    const lang = Lang.safeParse(c.req.query("lang") ?? "en");
    if (!/^\d{1,2}$/.test(chapter) || !/^\d{1,3}$/.test(verse) || (edition && !/^[a-z0-9-]{1,40}$/.test(edition)))
      throw new Refused("INVALID_INPUT");
    if (!lang.success) throw new Refused("INVALID_INPUT");
    await limitAddress(c);
    const d = c.var.deps;
    const corpus = await openCorpus(d);
    const found = await corpus.resolveReference({ chapter: Number(chapter), verse: Number(verse) }, edition);
    if (!found) throw new Refused("VERSE_NOT_FOUND");
    const bundles = await corpus.loadBundles([found.primary, ...found.alternatives], lang.data);
    const asked = `${Number(chapter)}.${Number(verse)}`;
    const [primary, ...alternatives] = bundles.map((b) => toVerse(b, edition ?? d.defaultEdition, asked));
    if (primary?.verse_id !== found.primary) throw new Refused("VERSE_NOT_FOUND");
    return c.json({ v: API_VERSION, corpus_version: d.corpusVersion, primary, alternatives }, 200, {
      "cache-control": "public, max-age=3600",
      etag: `"${d.corpusVersion}"`,
    });
  });

  app.post("/api/feedback", async (c) => {
    const d = c.var.deps;
    const input = await body(c, FeedbackRequest);
    await limitAddress(c);
    const { key, hash } = await requireSession(c);
    const receipt = await readReceipt(key, hash, input.receipt, d.clock.now());
    if (!receipt) throw new Refused("INVALID_INPUT");
    // Sending the same receipt again is a retry after a lost reply: it succeeds and the first rating stands.
    await saveFeedback(d.opsDb, d.clock, { rating: input.rating, reason: input.reason ?? null, receipt });
    return c.body(null, 204);
  });

  /**
   * Confirms a clear for a valid session. There is no stored conversation to delete. The session, its counters and
   * the budget stay as they are, because a clear that reset them would hand out a new allowance (ADR-023).
   */
  app.post("/api/session/clear", async (c) => {
    await body(c, ClearRequest);
    await limitAddress(c);
    await requireSession(c);
    return c.body(null, 204);
  });

  app.get("/api/health", async (c) => {
    await limitAddress(c);
    const d = c.var.deps;
    const [corpus, chat] = await Promise.all([
      openCorpus(d).catch(() => null),
      chatDeps(d, d.providers?.() ?? null).catch(() => null),
    ]);
    return c.json({ v: API_VERSION, status: corpus ? "ok" : "degraded", chat: chat ? "available" : "paused" });
  });

  return app;
}
const ROUTES = new Set(["/api/chat", "/api/verses/search", "/api/feedback", "/api/session/clear", "/api/health"]);

const encoder = new TextEncoder();
function stream(
  c: Ctx,
  requestId: string,
  run: (gate: SseGate, deadline: Deadline) => Promise<unknown>,
  turn?: Turn,
): Response {
  const { timing, clock } = c.var.deps;
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const writer = writable.getWriter();
  const deadline = new Deadline(clock, timing);
  const gone = Promise.withResolvers<never>(); // the reader left, or stopped reading until time ran out
  gone.promise.catch(() => {});
  const leave = () => {
    deadline.abort();
    gone.reject(new Error("CLIENT_GONE"));
  };
  let pending = 0;
  const gate = new SseGate(requestId, async (chunk) => {
    pending++;
    try {
      await Promise.race([writer.write(encoder.encode(chunk)), gone.promise]);
    } catch (e) {
      leave();
      throw e;
    } finally {
      pending--;
    }
  });
  const hardStop = setTimeout(leave, timing.whole);
  // One heartbeat at a time, so a slow reader does not build a queue.
  const beat = setInterval(() => pending || gate.heartbeat().catch(() => {}), timing.heartbeat);
  c.req.raw.signal.addEventListener("abort", leave, { once: true });

  const work = run(gate, deadline)
    .catch(() => {})
    .then(() => turn?.finishAfterFailure(gate))
    .catch(() => {})
    .then(() => turn?.settle())
    .catch(() => log({ route: "/api/chat", status: 200, code: "SETTLE_FAILED", ms: 0 }))
    .finally(async () => {
      clearTimeout(hardStop);
      clearInterval(beat);
      deadline.dispose();
      c.req.raw.signal.removeEventListener("abort", leave);
      await Promise.race([writer.close(), gone.promise]).catch(() => writer.abort().catch(() => {}));
    });
  c.executionCtx.waitUntil(work);
  return c.body(readable, 200, {
    "content-type": "text/event-stream; charset=utf-8",
    "cache-control": "no-store",
    "x-request-id": requestId,
  });
}
