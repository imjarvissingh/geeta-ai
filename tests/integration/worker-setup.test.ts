// The deployed entry point must not fall back to development values (audit finding 4, SEC-08).
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DatabaseSync } from "node:sqlite";
import worker, { type WorkerEnv } from "../../src/worker/index.js";
import { addressKey, CloudflareTurnstileVerifier, withinAddressLimit } from "../../src/worker/live-config.js";
import { createSignedSession } from "../../src/worker/security.js";
import { makeApp, ORIGIN, readEvents } from "../support/app.js";

function asD1(db: DatabaseSync): D1Database {
  return {
    prepare: (sql: string) => ({
      bind: (...params: never[]) => ({
        all: async () => ({ results: db.prepare(sql).all(...params) }),
        first: async () => db.prepare(sql).get(...params) ?? null,
        run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...params).changes) } }),
      }),
    }),
  } as unknown as D1Database;
}

async function liveEnv(over: Partial<WorkerEnv> = {}): Promise<WorkerEnv> {
  const { corpusRaw, opsRaw } = await makeApp();
  return {
    CORPUS_DB: asD1(corpusRaw),
    OPS_DB: asD1(opsRaw),
    AI: { run: async () => ({ response: '{"level":"ordinary","uncertain":false}', usage: { prompt_tokens: 100, completion_tokens: 10 } }) } as unknown as Ai,
    PRODUCTION_ACTIVATION_ENABLED: "true",
    PROVIDER_MODE: "cloudflare",
    MODEL_VERSION: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    MODEL_REASONING_BILLING: "none",
    SESSION_SIGNING_SECRET: "a-real-secret",
    TURNSTILE_SECRET_KEY: "a-real-key",
    ...over,
  };
}

const ctx = { waitUntil: () => {} } as unknown as ExecutionContext;
const send = (env: WorkerEnv, message: string, headers: Record<string, string> = {}) =>
  worker.fetch(
    new Request(`${ORIGIN}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN, ...headers },
      body: JSON.stringify({ v: 1, message, lang: "en", turnstile_token: "mock-valid-token" }),
    }),
    env,
    ctx
  );

afterEach(() => vi.unstubAllGlobals());

describe("Deployed Worker with something missing", () => {
  const cases: [string, Partial<WorkerEnv>][] = [
    ["signing secret", { SESSION_SIGNING_SECRET: undefined }],
    ["empty signing secret", { SESSION_SIGNING_SECRET: "" }],
    ["Turnstile key", { TURNSTILE_SECRET_KEY: undefined }],
    ["AI binding", { AI: undefined }],
    ["price for the model", { MODEL_VERSION: "@cf/some/new-model" }],
    ["activation", { PRODUCTION_ACTIVATION_ENABLED: "false" }],
  ];
  it.each(cases)("turns chat off without the %s, and keeps verses and helplines", async (_name, over) => {
    const env = await liveEnv(over);
    const res = await send(env, "How do I stay calm?");
    expect(res.status).toBe(503);
    expect(((await res.json()) as { safety: string }).safety).toBe("SAFETY_UNAVAILABLE");

    expect((await readEvents(await send(env, "I don't want to be here anymore.")))[0]?.event).toBe("support");
    const get = (path: string) => worker.fetch(new Request(ORIGIN + path), env, ctx);
    expect((await get("/api/verses/2/47")).status).toBe(200);
    expect(((await (await get("/api/health")).json()) as { chat: string }).chat).toBe("paused");
  });

  it("does not accept a session signed with the old built-in value", async () => {
    const env = await liveEnv({ SESSION_SIGNING_SECRET: undefined });
    const { cookieHeader } = await createSignedSession("local-dev-ephemeral-secret-not-for-prod");
    const res = await worker.fetch(
      new Request(`${ORIGIN}/api/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: ORIGIN, Cookie: cookieHeader.split(";")[0]! },
        body: JSON.stringify({ v: 1, rating: "helpful", lang: "en", corpus_version: "c", model_version: "m" }),
      }),
      env,
      ctx
    );
    expect(res.status).toBe(403);
  });

  it("works when everything is there, and passes the visitor's address to the limiter", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ success: true, hostname: "geeta.local" }));
    const keys: string[] = [];
    const env = await liveEnv({ ADDRESS_LIMITER: { limit: async ({ key }) => (keys.push(key), { success: true }) } });
    const res = await send(env, "2.47", { "CF-Connecting-IP": "203.0.113.9" });
    expect(res.status).toBe(200);
    expect((await readEvents(res)).at(-1)?.data.outcome).toBe("complete");
    expect(keys).toEqual(["203.0.113.9"]);
    // Counted for the day under a code, never under the address itself (ADR-029).
    const { results } = await env.OPS_DB.prepare("SELECT session_hash, attempts FROM session_counters").bind().all();
    expect(results.filter((r) => /^day:[0-9a-f]{32}$/.test(String(r.session_hash)))).toEqual([expect.objectContaining({ attempts: 1 })]);
    expect(JSON.stringify(results)).not.toContain("203.0.113");
  });
});

describe("Health answer", () => {
  const health = async (env: WorkerEnv) => (await worker.fetch(new Request(`${ORIGIN}/api/health`), env, ctx)).json();

  it("says chat is paused when the operations database lacks a table chat writes to", async () => {
    const env = await liveEnv();
    expect(await health(env)).toEqual({ v: 1, status: "ok", chat: "available" });
    for (const table of ["session_counters", "budget_reservations"]) {
      const broken = await liveEnv();
      await broken.OPS_DB.prepare(`DROP TABLE ${table}`).bind().run();
      expect(await health(broken)).toEqual({ v: 1, status: "degraded", chat: "paused" });
    }
  });

  it("says chat is paused while a cost dispute is open", async () => {
    const env = await liveEnv();
    await env.OPS_DB.prepare(
      "INSERT INTO budget_reservations (id, day_utc, pool, reserved, used, state, discrepancy, created_at) VALUES ('d', '2026-12-01', 'guided', 1, 2, 'SETTLED_CONFIRMED', 1, 0)"
    ).bind().run();
    expect(await health(env)).toEqual({ v: 1, status: "ok", chat: "paused" });
  });
});

describe("Search by meaning", () => {
  it("counts a missing index as a fault instead of searching an empty one", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ success: true, hostname: "geeta.local" }));
    const env = await liveEnv({ VECTOR_INDEX: undefined });
    const events = await readEvents(await send(env, "How do I stay calm at work?"));
    expect(events.filter((e) => e.event === "warning").map((e) => e.data.code)).toContain("LEXICAL_ONLY");
  });
});

describe("Human check", () => {
  const verifier = new CloudflareTurnstileVerifier("k", "geeta.local", 30);
  it.each([
    [{ success: true, hostname: "geeta.local" }, true],
    [{ success: true, hostname: "elsewhere.example" }, false],
    [{ success: true }, false],
    [{ success: false, hostname: "geeta.local" }, false],
  ])("reads %j as %s", async (reply, ok) => {
    vi.stubGlobal("fetch", async () => Response.json(reply));
    expect(await verifier.verify("t")).toBe(ok);
  });

  it("does not ask Cloudflare about a token that is too long to be one", async () => {
    let asked = 0;
    vi.stubGlobal("fetch", async () => (asked++, Response.json({ success: true, hostname: "geeta.local" })));
    expect(await verifier.verify("t".repeat(2_049))).toBe(false);
    expect(asked).toBe(0);
    expect(await verifier.verify("t".repeat(2_048))).toBe(true);
    // Danger is answered before anybody looks at the token.
    const { post } = await makeApp({ turnstile: verifier });
    const res = await post("/api/chat", { v: 1, message: "I don't want to be here anymore.", lang: "en", turnstile_token: "t".repeat(9_000) });
    expect((await readEvents(res))[0]?.event).toBe("support");
  });

  it("gives up on a check that hangs, and reports an outage as an outage", async () => {
    vi.stubGlobal("fetch", (_u: string, init: RequestInit) =>
      new Promise((_, reject) => init.signal!.addEventListener("abort", () => reject(new Error("timeout"))))
    );
    await expect(verifier.verify("t")).rejects.toThrow();
    vi.stubGlobal("fetch", async () => new Response("", { status: 500 }));
    await expect(verifier.verify("t")).rejects.toThrow();
  });
});

describe("Address limit", () => {
  it("counts an IPv6 home network as one address", () => {
    expect(addressKey("2001:db8:1:2:aaaa::1")).toBe(addressKey("2001:0db8:0001:0002:bbbb:0:0:9"));
    expect(addressKey("2001:db8::1")).toBe("2001:db8:0:0");
    expect(addressKey("2001:db8:1:3::1")).not.toBe(addressKey("2001:db8:1:2::1"));
    expect(addressKey("::ffff:203.0.113.9")).toBe("::ffff:203.0.113.9");
  });

  it("lets people through when the limiter itself fails", async () => {
    const req = new Request(ORIGIN, { headers: { "CF-Connecting-IP": "203.0.113.9" } });
    expect(await withinAddressLimit(req, { limit: async () => Promise.reject(new Error("down")) })).toBe(true);
    expect(await withinAddressLimit(req, undefined)).toBe(true);
    expect(await withinAddressLimit(req, { limit: async () => ({ success: false }) })).toBe(false);
  });
});
