/** Local development: builds, loads the synthetic databases once, and starts the Worker on this machine only. */
import { execFileSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { publishSql } from "../corpus/publish.ts";
import { syntheticCorpus } from "../corpus/synthetic.ts";
import { buildWeb } from "./build.ts";

const root = new URL("..", import.meta.url).pathname;
process.chdir(root);
mkdirSync(".tmp/home", { recursive: true });
/** An empty home, so a saved Cloudflare login cannot be found or used, and no telemetry. */
const env = {
  PATH: process.env.PATH ?? "",
  HOME: `${root}.tmp/home`,
  WRANGLER_SEND_METRICS: "false",
  CLOUDFLARE_CF_FETCH_ENABLED: "false",
  WRANGLER_LOG_PATH: `${root}.tmp/wrangler-logs`,
};
const wrangler = (...args: string[]) => ["node_modules/wrangler/bin/wrangler.js", ...args];

/** Ignores one expected error code and nothing else. */
const unless = <T>(code: string, action: () => T): T | undefined => {
  try {
    return action();
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== code) throw e;
  }
};
const key = `SESSION_KEY=${randomBytes(32).toString("base64url")}\n`;
unless("EEXIST", () => writeFileSync(".dev.vars", key, { flag: "wx", mode: 0o600 }));

const corpus = publishSql(syntheticCorpus());
const opsFiles = readdirSync("migrations/ops").sort();
const wanted = [corpus.manifest, ...opsFiles].join("\n");
const stamp = ".wrangler/seeded";
const current = unless("ENOENT", () => readFileSync(stamp, "utf8"));
if (current !== wanted) {
  // A corpus is never edited in place, and local operations data is disposable, so any change means a fresh start.
  if (current)
    throw new Error("The synthetic corpus or a migration changed. Delete the .wrangler folder and run this again.");
  writeFileSync(".tmp/corpus.sql", corpus.sql);
  const load = (db: string, file: string) =>
    execFileSync(process.execPath, wrangler("d1", "execute", db, "--local", "--yes", "--file", file), {
      env,
      stdio: ["ignore", "ignore", "inherit"],
    });
  load("corpus-synthetic-1", ".tmp/corpus.sql");
  for (const f of opsFiles) load("ops", `migrations/ops/${f}`);
  writeFileSync(stamp, wanted, { flag: "wx" });
}
await buildWeb();
const args = wrangler(
  "dev",
  "--local",
  "--ip",
  "localhost",
  "--show-interactive-dev-session=false",
  ...process.argv.slice(2),
);
const child = spawn(process.execPath, args, { env, stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code ?? 0));
if (!process.env.CI) await buildWeb(true); // rebuild the page when it changes; Wrangler reloads the Worker itself
