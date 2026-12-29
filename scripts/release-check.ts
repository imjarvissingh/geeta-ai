// Geeta AI — Checks a Cloudflare database before a release (docs/GO_LIVE.md).
//   npm run check:release -- ops geeta-ai-ops [--try-write]
//   npm run check:release -- corpus geeta-ai-corpus-2       after `ingest-public-domain.ts --from-app`
// Reads only, apart from --try-write, which adds one row to session_counters and removes it again, and the search index's
// own check, which SQLite writes as an INSERT but which stores nothing. --local reads Wrangler's local copy instead.
// Exit code 1 on any problem.
import { execFile } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { promisify } from "node:util";
import { initOperationsDatabase } from "../src/data/corpus-builder.js";
import { corpusProblems, operationsProblems } from "../src/data/release-check.js";
import { NodeSqlAdapter, type SqlDatabase, type SqlRunResult } from "../src/data/sqlite-adapter.js";

const CORPUS_BUILD = ".local-data/corpus-prod.sql";
const run = promisify(execFile);

/** Runs each statement through `wrangler d1 execute`, signed in as whoever runs this. */
class WranglerDatabase implements SqlDatabase {
  constructor(private readonly name: string, private readonly where: "--remote" | "--local") {}

  async all<T = Record<string, unknown>>(sql: string): Promise<T[]> {
    const args = ["--yes", "wrangler@4", "d1", "execute", this.name, this.where, "--json", "--command", sql];
    const { stdout } = await run("npx", args, { maxBuffer: 64 * 1024 * 1024 }).catch((err: { stdout?: string; stderr?: string }) => {
      throw new Error(`wrangler refused a statement on ${this.name}:\n${[err.stdout, err.stderr].filter(Boolean).join("\n").trim() || "no message"}`);
    });
    const reply = JSON.parse(stdout.slice(stdout.indexOf("[\n"))) as { success: boolean; results: T[] }[];
    if (!reply[0]?.success) throw new Error(`${this.name} did not answer`);
    return reply[0].results;
  }
  async first<T = Record<string, unknown>>(sql: string): Promise<T | null> {
    return (await this.all<T>(sql))[0] ?? null;
  }
  async run(sql: string): Promise<SqlRunResult> {
    await this.all(sql);
    return { changes: 0 };
  }
  async exec(sql: string): Promise<void> {
    await this.all(sql);
  }
}

async function main(): Promise<void> {
  const [kind, name, ...flags] = process.argv.slice(2);
  if ((kind !== "ops" && kind !== "corpus") || !name || flags.some((f) => f !== "--local" && f !== "--try-write")) {
    throw new Error("Usage: npm run check:release -- ops|corpus <database name> [--try-write] [--local]");
  }
  const target = new WranglerDatabase(name, flags.includes("--local") ? "--local" : "--remote");
  const built = new NodeSqlAdapter(new DatabaseSync(":memory:"));

  let problems: string[];
  if (kind === "ops") {
    await initOperationsDatabase(built);
    problems = await operationsProblems(target, built, flags.includes("--try-write"));
  } else {
    if (!existsSync(CORPUS_BUILD)) throw new Error(`${CORPUS_BUILD} is missing. Run: npx tsx scripts/ingest-public-domain.ts --from-app`);
    await built.exec(readFileSync(CORPUS_BUILD, "utf8"));
    problems = await corpusProblems(target, built);
  }

  if (problems.length > 0) {
    console.error(`STOP: ${name} is not ready.\n${problems.map((p) => `- ${p}`).join("\n")}`);
    process.exitCode = 1;
  } else {
    console.log(`OK: ${name} matches this repository.`);
  }
}

main().catch((err: unknown) => {
  console.error(`STOP: the check could not finish. ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
