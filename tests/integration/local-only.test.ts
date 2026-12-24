/** Nothing in the repository can deploy, reach an account, or ship mock code. */
import assert from "node:assert/strict";
import { type ChildProcess, spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync } from "node:fs";
import { createServer } from "node:net";
import { test } from "node:test";
import { ROOT, read } from "../harness.ts";

const config = JSON.parse(read("wrangler.jsonc").replace(/^\s*\/\/.*$/gm, ""));

test("ADR-019 settings are explicit, and no binding is remote or paid", () => {
  assert.deepEqual(config.observability, {
    redact_query_string: true,
    logs: { enabled: true, invocation_logs: false },
    traces: { enabled: false },
    issues: { enabled: false },
  });
  assert.deepEqual([config.workers_dev, config.preview_urls, config.send_metrics], [false, false, false]);
  for (const key of ["account_id", "route", "routes", "ai", "vectorize", "kv_namespaces", "r2_buckets", "env", "vars"])
    assert.ok(!(key in config), key);
  assert.doesNotMatch(read("wrangler.jsonc"), /"remote"/);
  for (const d of config.d1_databases) assert.match(d.database_id, /^local-only-/);
});

test("no script or workflow deploys or uses a remote resource", () => {
  const files = [
    "package.json",
    ...["scripts", ".github/workflows"].flatMap((d) =>
      readdirSync(ROOT + d)
        .filter((f) => /\.(ts|ya?ml)$/.test(f))
        .map((f) => `${d}/${f}`),
    ),
  ];
  for (const f of files)
    assert.doesNotMatch(
      read(f),
      /wrangler"?,? *"?(deploy|publish|login|secret|versions)|--remote|CLOUDFLARE_API|secrets\./,
      f,
    );
});

test("the release bundle has no mock, synthetic or test code, and names no model", () => {
  const release = read("dist/worker-release/worker.js");
  assert.doesNotMatch(
    release,
    /mock|createFakes|syntheticScreen|synthetic-(indirect|acute|distress)|invented for testing|local-\[|@cf\//i,
  );
  assert.match(read("dist/worker-local/worker.js"), /mock-model-1/, "the check can find mock code where it exists");
  for (const f of readdirSync(`${ROOT}src/worker`, { recursive: true, encoding: "utf8" }).filter((f) =>
    f.endsWith(".ts"),
  ))
    if (!["local.ts", "adapters/fakes.ts"].includes(f))
      assert.doesNotMatch(read(`src/worker/${f}`), /from ".*(fakes|synthetic-screen)/, f);
});

const freePort = () =>
  new Promise<number>((ok) => {
    const s = createServer().listen(0, "127.0.0.1", () => {
      const { port } = s.address() as { port: number };
      s.close(() => ok(port));
    });
  });
/** macOS only: refuses every connection that leaves this machine. Elsewhere the empty home still hides any login. */
const OFFLINE =
  '(version 1)(allow default)(deny network-outbound)(allow network-outbound (remote ip "localhost:*"))(allow network-outbound (remote unix-socket))';

test("`npm run dev` starts from nothing, with no account and no network", { timeout: 60_000 }, async () => {
  mkdirSync(`${ROOT}.tmp`, { recursive: true });
  const copy = mkdtempSync(`${ROOT}.tmp/dev-`); // a separate folder, so a developer's local data is untouched
  let child: ChildProcess | undefined;
  let output = "";
  try {
    for (const f of [
      "src",
      "corpus",
      "migrations",
      "public",
      "scripts",
      "docs",
      "package.json",
      "vite.config.ts",
      "tsconfig.json",
      "wrangler.jsonc",
    ])
      cpSync(ROOT + f, `${copy}/${f}`, { recursive: true });
    symlinkSync(`${ROOT}node_modules`, `${copy}/node_modules`);
    const [port, inspector] = await Promise.all([freePort(), freePort()]);
    const args = [`${copy}/scripts/dev.ts`, "--port", String(port), "--inspector-port", String(inspector)];
    const [cmd, full] =
      process.platform === "darwin"
        ? ["/usr/bin/sandbox-exec", ["-p", OFFLINE, process.execPath, ...args]]
        : [process.execPath, args];
    child = spawn(cmd, full, {
      cwd: copy,
      detached: true,
      stdio: ["ignore", "pipe", "pipe"],
      env: { PATH: process.env.PATH ?? "", HOME: `${copy}/no-home`, CI: "1" },
    });
    child.stdout?.on("data", (b) => {
      output += b;
    });
    child.stderr?.on("data", (b) => {
      output += b;
    });
    let health: unknown;
    for (let i = 0; i < 250 && !health && child.exitCode === null; i++) {
      await new Promise((r) => setTimeout(r, 200));
      health = await fetch(`http://localhost:${port}/api/health`).then(
        (r) => r.json(),
        () => null,
      );
    }
    assert.deepEqual(health, { v: 1, status: "ok", chat: "available" }, output.slice(-2000));
    assert.equal((await fetch(`http://localhost:${port}/`)).status, 200);
    assert.ok(existsSync(`${copy}/.dev.vars`));
  } finally {
    if (child?.pid && child.exitCode === null) {
      const gone = new Promise((r) => child?.once("exit", r));
      process.kill(-child.pid, "SIGTERM"); // the group this test started
      await gone;
    }
    rmSync(copy, { recursive: true, force: true });
  }
});
