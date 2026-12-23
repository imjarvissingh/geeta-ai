// DISPOSABLE G1-F experiment code. Starts an isolated local Worker and talks to it.
import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { readStream } from "../public/sse.js";
import type { Plan } from "../src/mocks.ts";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));
const TMP = `${ROOT}.tmp`;
const WRANGLER = `${ROOT}node_modules/wrangler/bin/wrangler.js`;

/** No account, no credentials, no telemetry, and an empty HOME so no saved login can be found. */
export const cleanEnv = () => {
  mkdirSync(`${TMP}/home`, { recursive: true });
  return {
    PATH: process.env.PATH ?? "",
    HOME: `${TMP}/home`,
    TMPDIR: process.env.TMPDIR ?? "/tmp",
    CI: "1",
    NO_COLOR: "1",
    WRANGLER_SEND_METRICS: "false",
    CLOUDFLARE_CF_FETCH_ENABLED: "false",
    CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: "false",
  };
};
/** macOS sandbox: everything allowed except network traffic that leaves this machine. */
const OFFLINE =
  '(version 1)(allow default)(deny network-outbound)(allow network-outbound (remote ip "localhost:*"))(allow network-outbound (remote unix-socket))';
export const offline = (args: string[]): [string, string[]] =>
  process.platform === "darwin"
    ? ["/usr/bin/sandbox-exec", ["-p", OFFLINE, process.execPath, WRANGLER, ...args]]
    : [process.execPath, [WRANGLER, ...args]];

export const wrangler = (args: string[]) => {
  const [cmd, a] = offline(args);
  return execFileSync(cmd, a, {
    cwd: ROOT,
    env: cleanEnv(),
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 1 << 26,
  });
};

const freePort = () =>
  new Promise<number>((ok) => {
    const s = createServer().listen(0, "127.0.0.1", () => {
      const { port } = s.address() as { port: number };
      s.close(() => ok(port));
    });
  });

export interface Server {
  url: string;
  state: string;
  proc: ChildProcess;
  output: () => string;
  stop: (signal?: NodeJS.Signals) => Promise<void>;
  restart: () => Promise<void>;
  sql: (db: string, sql: string, params?: unknown[]) => Promise<SqlResult>;
  get: (path: string) => Promise<unknown>;
  post: (path: string, body: unknown) => Promise<unknown>;
  chat: (o?: ChatOptions) => Promise<ChatResult>;
}
export interface SqlResult {
  ok: boolean;
  error?: string;
  results: Record<string, unknown>[];
  meta: {
    rows_read: number;
    rows_written: number;
    changes: number;
    duration: number;
    size_after: number;
    served_by?: string;
  };
}
export interface ChatOptions {
  message?: string;
  history?: { role: string; text: string }[];
  plan?: Partial<Plan>;
  cookie?: string;
  token?: string | null;
  headers?: Record<string, string>;
  body?: string;
  signal?: AbortSignal;
}
export interface ChatResult {
  status: number;
  cookie: string;
  headers: Headers;
  error?: { code: string; resets_at?: string };
  names: string[];
  state: string;
  events: { name: string; data: Record<string, unknown> }[];
  raw: string;
  id: string;
}

let n = 0;
export async function start(extra: string[] = []): Promise<Server> {
  const state = mkdtempSync(`${TMP}/state-`);
  if (existsSync(`${TMP}/seed`)) execFileSync("cp", ["-cR", `${TMP}/seed/.`, state]);
  const port = await freePort();
  const inspector = await freePort();
  const url = `http://localhost:${port}`;
  const hook = { "x-g1f-hook": crypto.randomUUID() };
  let log = "";
  let proc!: ChildProcess;
  const launch = async () => {
    const [cmd, args] = offline([
      "dev",
      "--local",
      "--ip",
      "localhost",
      "--port",
      String(port),
      "--inspector-port",
      String(inspector),
      "--persist-to",
      state,
      "--show-interactive-dev-session=false",
      "--var",
      `SESSION_KEY:${process.env.G1F_KEY ?? "local-test-key-not-a-secret"}`,
      "--var",
      `HOOK_KEY:${hook["x-g1f-hook"]}`,
      ...extra,
    ]);
    proc = spawn(cmd, args, { cwd: ROOT, env: cleanEnv(), stdio: ["ignore", "pipe", "pipe"], detached: true });
    proc.stdout?.on("data", (b) => {
      log += b;
    });
    proc.stderr?.on("data", (b) => {
      log += b;
    });
    for (let i = 0; ; i++) {
      if (proc.exitCode !== null || i > 300) throw new Error(`worker did not start: ${log.slice(-1500)}`);
      if (
        await fetch(`${url}/api/health`).then(
          (r) => r.ok,
          () => false,
        )
      )
        break;
      await new Promise((r) => setTimeout(r, 200));
    }
  };
  const kill = (signal: NodeJS.Signals = "SIGTERM") =>
    new Promise<void>((ok) => {
      if (proc.exitCode !== null || proc.signalCode !== null) return ok();
      const group = -(proc.pid as number); // the whole process group this helper started
      const force = setTimeout(() => {
        try {
          process.kill(group, "SIGKILL");
        } catch {}
      }, 4000);
      proc.once("exit", () => {
        clearTimeout(force);
        ok();
      });
      process.kill(group, signal);
    });
  await launch();
  const post = (path: string, body: unknown) =>
    fetch(url + path, {
      method: "POST",
      headers: { "content-type": "application/json", ...hook },
      body: JSON.stringify(body),
    }).then((r) => r.json());
  return {
    url,
    state,
    get proc() {
      return proc;
    },
    output: () => log,
    async stop(signal) {
      await kill(signal);
      rmSync(state, { recursive: true, force: true });
    },
    async restart() {
      await kill("SIGKILL");
      await launch();
    },
    sql: (db, sql, params = []) => post("/__test/sql", { db, sql, params }) as Promise<SqlResult>,
    get: (path) => fetch(url + path, { headers: hook }).then((r) => r.json()),
    post,
    async chat(o = {}) {
      const token = o.token === undefined ? `ok-${process.pid}-${n++}` : o.token;
      const body =
        o.body ??
        JSON.stringify({
          v: 1,
          message: o.message ?? "I feel anger at work",
          lang: "auto",
          ...(o.history ? { history: o.history } : {}),
          ...(token ? { turnstile_token: token } : {}),
        });
      const r = await fetch(`${url}/api/chat`, {
        method: "POST",
        body,
        signal: o.signal,
        headers: {
          origin: url,
          "content-type": "application/json",
          "x-g1f-plan": JSON.stringify(o.plan ?? {}),
          ...(o.cookie ? { cookie: o.cookie } : {}),
          ...o.headers,
        },
      });
      const base = {
        status: r.status,
        cookie: (r.headers.get("set-cookie") ?? "").split(";")[0] ?? "",
        headers: r.headers,
        id: r.headers.get("x-request-id") ?? "",
      };
      if (!r.headers.get("content-type")?.startsWith("text/event-stream")) {
        const raw = await r.text();
        return { ...base, error: JSON.parse(raw).error, names: [], state: "http", events: [], raw };
      }
      const [a, b] = (r.body as ReadableStream).tee();
      const [s, raw] = await Promise.all([readStream(a), new Response(b).text().catch(() => "")]);
      return { ...base, ...s, names: s.events.map((e: { name: string }) => e.name), raw };
    },
  };
}

export const pct = (xs: number[], p: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return Number((s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)] ?? 0).toFixed(3));
};
/** Writes one evidence file. Evidence holds counts and measurements, never local paths. */
export const evidence = (name: string, data: unknown) => {
  const text = `${JSON.stringify(data, null, 1)
    .replace(/[\u202a-\u202e\u2066-\u2069]/g, (c) => `\\u${c.charCodeAt(0).toString(16)}`)
    .replaceAll(ROOT, "<root>/")}\n`;
  writeFileSync(`${ROOT}evidence/${name}.json`, text);
};
