// DISPOSABLE G1-F experiment code. Builds the seeded local databases once; each test copies them.
import { rmSync } from "node:fs";
import { evidence, wrangler } from "../tests/harness.ts";
import "./seed.ts";
import { execFileSync } from "node:child_process";

const root = new URL("..", import.meta.url).pathname;
rmSync(`${root}.tmp/seed`, { recursive: true, force: true });
const seed = JSON.parse(execFileSync(process.execPath, [`${root}scripts/seed.ts`], { encoding: "utf8" }));
const load: Record<string, number> = {};
for (const [db, file] of [
  ["corpus", "corpus"],
  ["corpus-next", "corpus-next"],
  ["ops", "ops"],
]) {
  const t = Date.now();
  wrangler([
    "d1",
    "execute",
    db as string,
    "--local",
    "--yes",
    "--persist-to",
    `${root}.tmp/seed`,
    "--file",
    `${root}.tmp/${file}.sql`,
  ]);
  load[db as string] = Date.now() - t;
}
evidence("setup", { seed, loadMsIncludingWranglerStart: load });
console.log(JSON.stringify({ seed, load }));
