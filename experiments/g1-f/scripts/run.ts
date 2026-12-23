// DISPOSABLE G1-F experiment code. Setup, tests in parallel files, then the CPU benchmark alone.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";

const root = new URL("..", import.meta.url).pathname;
const node = (...args: string[]) => {
  const r = spawnSync(process.execPath, args, { cwd: root, stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
node("scripts/setup.ts");
node(
  "--test",
  "--test-concurrency=3",
  ...readdirSync(`${root}tests`)
    .filter((f) => f.endsWith(".test.ts"))
    .map((f) => `tests/${f}`),
);
if (!process.argv.includes("--no-bench")) node("scripts/bench.ts");
