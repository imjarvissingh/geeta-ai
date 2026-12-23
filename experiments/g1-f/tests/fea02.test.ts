// DISPOSABLE G1-F experiment code. FEA-02: local runtime with no account and no outside network.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { cleanEnv, evidence, offline, ROOT, start } from "./harness.ts";

test("FEA-02 local runtime", async () => {
  // Prove the sandbox really blocks the outside before relying on it.
  const [cmd, args] = offline([]);
  if (process.platform === "darwin") {
    const probe = ["-e", "fetch('https://example.com').then(()=>console.log('open'),()=>console.log('blocked'))"];
    assert.equal(
      execFileSync(cmd, [...args.slice(0, 3), ...probe], { env: cleanEnv(), encoding: "utf8" }).trim(),
      "blocked",
    );
  }
  const t = Date.now();
  const s = await start();
  const startupMs = Date.now() - t;
  try {
    const clock = (await s.get("/__test/clock")) as { bindings: string[] };
    assert.deepEqual(clock.bindings, [
      "ADDRESS_LIMIT",
      "ASSETS",
      "CORPUS",
      "CORPUS_NEXT",
      "HOOK_KEY",
      "OPS",
      "SESSION_KEY",
      "TINY_LIMIT",
    ]);
    const c1 = await s.sql("CORPUS", "SELECT corpus_version v FROM corpus_meta");
    const c2 = await s.sql("CORPUS_NEXT", "SELECT corpus_version v FROM corpus_meta");
    assert.deepEqual([c1.results[0]?.v, c2.results[0]?.v], ["c1", "c2"]);
    // Assets are served without running the Worker: its own log line never appears for them.
    const before = s.output().split('{"route"').length;
    const support = await fetch(`${s.url}/support.html`);
    assert.equal(support.status, 200);
    assert.match(support.headers.get("content-security-policy") ?? "", /default-src 'none'/);
    assert.equal(s.output().split('{"route"').length, before);
    // Rate-limit binding is simulated.
    const statuses: number[] = [];
    for (let i = 0; i < 5; i++) statuses.push((await s.chat({ plan: { fault: "tiny_limit" } })).status);
    assert.deepEqual(statuses, [200, 200, 200, 429, 429]);
    const turn = await s.chat();
    assert.equal(turn.state, "done");
    const pid = s.proc.pid as number;
    await s.restart();
    assert.equal((await s.sql("OPS", "SELECT count(*) n FROM session_counters")).results[0]?.n, 4);
    const stopAt = Date.now();
    await s.stop();
    let alive = "";
    try {
      alive = execFileSync("pgrep", ["-g", String(pid)], { encoding: "utf8" });
    } catch {}
    assert.equal(alive, "");
    evidence("fea02", {
      startupMs,
      stopMs: Date.now() - stopAt,
      bindings: clock.bindings,
      d1ServedBy: c1.meta.served_by,
      trace: turn.names,
      rateLimit: statuses,
      network: "outbound denied except loopback",
      login: "none, empty HOME",
      node: process.version,
      wrangler: JSON.parse(execFileSync("npm", ["ls", "--json", "--depth=1"], { cwd: ROOT, encoding: "utf8" }))
        .dependencies.wrangler.version,
    });
  } finally {
    await s.stop();
  }
});
