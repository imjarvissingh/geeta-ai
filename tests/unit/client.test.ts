/** EVAL-171 to EVAL-176: the browser's stream reader against damaged streams. */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { StreamEvent } from "../../src/contracts/api.ts";
import { apply, historyOf, type TurnView } from "../../src/web/chat.ts";
import { readStream } from "../../src/web/stream.ts";

const passage = { id: "P", kind: "translation", lang: "hi", text: "क्रोध", attribution: "a", tradition: null };
const cite = {
  corpus_version: "c",
  bundles: [{ verse_id: "V", ref: "1.1", scheme: "ch13-34", also: [], passages: [passage] }],
};
const guide = {
  segment_id: "s0",
  kind: "reflection",
  basis: "none",
  text: "कदम",
  passage_ids: [],
  lang: "hi",
  ai_generated: true,
};
const done = { safety: "ASSESSED", outcome: "complete" };
const support = { safety: "ASSESSED", level: "acute", resources: [], text_id: "t" };
const ev = (name: string, seq: number, data: object, v = 1) =>
  `event: ${name}\nid: ${seq}\ndata: ${JSON.stringify({ v, request_id: "r", seq, ...data })}\n\n`;

async function run(text: string, cut = 0) {
  const bytes = new TextEncoder().encode(text);
  const size = cut || bytes.length || 1;
  const events: StreamEvent[] = [];
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      for (let i = 0; i < bytes.length; i += size) c.enqueue(bytes.slice(i, i + size));
      c.close();
    },
  });
  const ending = await readStream(body, (e) => events.push(e));
  return { ending, names: events.map((e) => e.name), events };
}
const good =
  ev("status", 1, { stage: "searching" }) + ev("citations", 2, cite) + ev("guidance", 3, guide) + ev("done", 4, done);

test("EVAL-171/172 any chunk boundary, including inside a Devanagari character", async () => {
  for (const cut of [1, 2, 3, 7, 64]) {
    const r = await run(good, cut);
    assert.equal(r.ending, "done");
    assert.equal(r.events[2]?.name === "guidance" && r.events[2].data.text, "कदम");
  }
});
test("EVAL-173 repeated seq is ignored; a gap interrupts", async () => {
  const twice = ev("citations", 1, cite) + ev("guidance", 2, guide) + ev("guidance", 2, guide) + ev("done", 3, done);
  assert.deepEqual((await run(twice)).names, ["citations", "guidance", "done"]);
  assert.equal((await run(ev("citations", 1, cite) + ev("done", 3, done))).ending, "interrupted");
});
test("EVAL-174 no terminal event keeps what arrived", async () => {
  const r = await run(ev("citations", 1, cite) + ev("guidance", 2, guide));
  assert.deepEqual([r.ending, r.names.length], ["interrupted", 2]);
});
test("EVAL-175 heartbeats, unknown events and unknown warnings are ignored; unknown version asks to refresh", async () => {
  const r = await run(`: hb\n\n${ev("sparkle", 1, {})}${ev("warning", 2, { code: "NEW" })}${ev("done", 3, done)}`);
  assert.deepEqual([r.ending, r.names], ["done", ["done"]]);
  assert.equal((await run(ev("done", 1, done, 2))).ending, "refresh");
});
test("EVAL-176 guidance after support, or before citations, is discarded", async () => {
  assert.deepEqual((await run(ev("citations", 1, cite) + ev("support", 2, support) + ev("guidance", 3, guide))).names, [
    "citations",
    "support",
  ]);
  assert.deepEqual((await run(ev("guidance", 1, guide))).names, []);
});
test("malformed bytes, JSON or fields interrupt", async () => {
  for (const bad of [
    "data: {\n\n",
    ev("guidance", 1, { ...guide, ai_generated: false }),
    `event: done\ndata: ${"x".repeat(300_000)}`,
  ])
    assert.equal((await run(bad)).ending, "interrupted");
});
test("history sent back is bounded and only holds answered turns", () => {
  const view = (n: number, text: string): TurnView => ({
    id: n,
    message: `m${n}`,
    stage: "searching",
    warnings: [],
    guidance: text ? [{ ...guide, text } as TurnView["guidance"][number]] : [],
  });
  const h = historyOf([view(1, "a"), view(2, ""), view(3, "b"), view(4, "c")]);
  assert.deepEqual(
    h.map((x) => x.text),
    ["m3", "b", "m4", "c"],
  );
  assert.deepEqual(historyOf([view(1, "x".repeat(2001))]), []);
  assert.equal(
    apply(view(1, ""), { name: "done", data: { safety: "ASSESSED", outcome: "partial" } }).outcome,
    "partial",
  );
});
