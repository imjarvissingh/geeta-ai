// DISPOSABLE G1-F experiment code. FEA-01: CPU of one guided turn, three ways. Run alone, on an idle machine.
import { execFileSync } from "node:child_process";
import { cpus, loadavg } from "node:os";
import { cpuPath } from "../src/cpu.ts";
import { evidence, pct, start } from "../tests/harness.ts";

const N = 1000;
const secret = "bench";
const summary = (xs: number[]) => ({
  n: xs.length,
  p50: pct(xs, 50),
  p95: pct(xs, 95),
  p99: pct(xs, 99),
  max: pct(xs, 100),
});
const load = loadavg()[0];

// 1. Node, per iteration, CPU time of this process. Same V8 family, not the same build.
const node: Record<string, unknown> = {};
for (const max of [true, false]) {
  const cold = performance.now();
  await cpuPath(max, secret);
  const first = performance.now() - cold;
  for (let i = 0; i < 200; i++) await cpuPath(max, secret);
  const wall: number[] = [];
  const cpu0 = process.cpuUsage();
  for (let i = 0; i < N; i++) {
    const t = performance.now();
    await cpuPath(max, secret);
    wall.push(performance.now() - t);
  }
  const c = process.cpuUsage(cpu0);
  node[max ? "maximum" : "typical"] = {
    firstCallMs: Number(first.toFixed(2)),
    warmMs: summary(wall),
    meanCpuMs: Number(((c.user + c.system) / 1000 / N).toFixed(3)),
  };
}

// 2. workerd, the same code. Its clock ticks in whole milliseconds, so warm calls are timed in groups of 20.
const s = await start();
const cpu = (q: string) => s.get(`/__test/cpu?${q}`) as Promise<{ n: number; ms: number }>;
const cold: number[] = [];
for (let i = 0; i < 5; i++) {
  if (i) await s.restart();
  cold.push((await cpu("n=1&size=max")).ms);
}
await cpu("n=200&size=max");
const groups: Record<string, number[]> = { max: [], typical: [] };
for (const size of ["max", "typical"])
  for (let i = 0; i < 50; i++) groups[size]?.push((await cpu(`n=20&size=${size}`)).ms / 20);

// 3. Whole requests through HTTP, Hono, local D1 and streaming: CPU of the workerd process divided by requests.
// This is an upper bound: it includes SQLite, HTTP parsing and Wrangler's own proxy Worker, which production does not bill as Worker CPU.
const pids = execFileSync("ps", ["-axo", "pid=,pgid=,comm="], { encoding: "utf8" })
  .split("\n")
  .map((l) => l.trim().split(/\s+/))
  .filter((p) => p[1] === String(s.proc.pid) && p[2]?.endsWith("workerd"))
  .map((p) => p[0] as string);
const used = () =>
  pids.reduce((n, p) => {
    const [m, sec] = execFileSync("ps", ["-o", "time=", "-p", p], { encoding: "utf8" }).trim().split(":");
    return n + Number(m) * 60000 + Number(sec) * 1000;
  }, 0);
const rss = () =>
  pids.reduce((n, p) => n + Number(execFileSync("ps", ["-o", "rss=", "-p", p], { encoding: "utf8" })), 0) / 1024;
const D = "मन अशांत है और काम में क्रोध आता है ";
const message = D.repeat(60).slice(0, 1500);
const history = Array.from({ length: 4 }, (_, i) => ({
  role: i % 2 ? "assistant" : "user",
  text: D.repeat(20).slice(0, 500),
}));
const plan = { validate: ["reject:1", "ok"], caps: { guided: 1e12, safety: 0 } };
for (let i = 0; i < 100; i++) await s.chat({ message, history, plan });
const wall: number[] = [];
let errors = 0;
const [c0, m0] = [used(), rss()];
for (let i = 0; i < 600; i++) {
  const t = performance.now();
  const r = await s.chat({ message, history, plan });
  wall.push(performance.now() - t);
  if (r.events.at(-1)?.data.outcome !== "complete") errors++;
}
const c1 = used();
// Baseline: the same HTTP path with almost no application work.
for (let i = 0; i < 600; i++) await (await fetch(`${s.url}/api/health`)).text();
const c2 = used();
const memory = [m0, rss()];
for (let k = 0; k < 5; k++) {
  for (let i = 0; i < 400; i++) await s.chat({ message, history, plan });
  memory.push(rss());
}
await s.stop();
const out = {
  machine: {
    cpu: cpus()[0]?.model,
    cores: cpus().length,
    node: process.version,
    v8Node: process.versions.v8,
    loadBefore: load,
  },
  node,
  workerd: {
    clockResolutionMs: 1,
    firstCallAfterRestartMs: cold,
    warmMeanOf20: { maximum: summary(groups.max as number[]), typical: summary(groups.typical as number[]) },
  },
  wholeRequests: {
    n: wall.length,
    errors,
    wallMs: summary(wall),
    workerdProcesses: pids.length,
    processCpuMsPerRequestUpperBound: Number(((c1 - c0) / wall.length).toFixed(2)),
    healthRequestProcessCpuMs: Number(((c2 - c1) / 600).toFixed(2)),
    rssMbSeries: memory.map(Math.round),
    rssNote: "Two workerd processes, sampled after 0, 600, 1000, 1400, 1800, 2200 and 2600 requests",
  },
};
evidence("fea01", out);
console.log(JSON.stringify(out, null, 1));
