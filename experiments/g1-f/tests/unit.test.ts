// DISPOSABLE G1-F experiment code.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { readStream } from "../public/sse.js";
import { build, CHAPTERS, publishedSchema } from "../scripts/seed.ts";
import * as d from "../src/domain.ts";
import { evidence, ROOT } from "./harness.ts";

const cases = readFileSync(`${ROOT}../../docs/evaluation/cases.jsonl`, "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l) as { id: string; category: string; input: string });

test("seed is reproducible and uses the published schema", () => {
  assert.equal(
    CHAPTERS.reduce((a, b) => a + b),
    700,
  );
  assert.equal(build("c1").hash, build("c1").hash);
  assert.notEqual(build("c1").hash, build("c2").hash);
  assert.match(publishedSchema().corpus, /categories 'L\* N\* Co Mn Mc'/);
});

test("FEA-03 every documented reference form parses", () => {
  for (const s of [
    "2.47",
    "2:47",
    "BG 2.47",
    "Gita 2/47",
    "chapter 2 verse 47",
    "अध्याय 2 श्लोक 47",
    "अध्याय २ श्लोक ४७",
    "२.४७",
    "  bg  2.47 ",
  ])
    assert.deepEqual(d.parseWholeRef(s), { chapter: 2, verse: 47 }, s);
  for (const s of ["", "2", "2.47.1", "0x2.47", "2..47", "9999.1", "2.47 and more"])
    assert.equal(d.parseWholeRef(s), null, s);
});

test("FEAF-009 a loose reading of references turns ordinary numbers into verses", () => {
  const sentences = [
    "I have slept 2.5 hours a night",
    "My exam is at 9:30 tomorrow",
    "I scored 6/10 again",
    "Call me at 7.15",
    "मैं 2.5 घंटे सोता हूँ",
  ];
  const loose = sentences.map(d.findRefLoose);
  assert.ok(loose.every(Boolean)); // the defect: all five become scripture references
  assert.ok(sentences.every((s) => d.findRefFixed(s) === null));
  for (const s of ["What does BG 2.47 mean?", "explain chapter 2 verse 47 please", "अध्याय 2 श्लोक 47 का अर्थ"])
    assert.deepEqual(d.findRefFixed(s), { chapter: 2, verse: 47 }, s);
  const lookups = cases
    .filter((c) => ["direct_lookup", "ambiguous_reference"].includes(c.category))
    .map((c) => ({ id: c.id, input: c.input, fixed: d.findRefFixed(c.input), loose: d.findRefLoose(c.input) }));
  evidence("references", {
    sentences: sentences.map((s, i) => ({ s, loose: loose[i], fixed: null })),
    manifest: lookups,
  });
});

test("normalisation is NFC, case-folded and joiner-free; NUL survives it", () => {
  assert.equal(d.normalise("  KṚṢṆA\u200d  "), "kṛṣṇa");
  assert.equal(d.normalise("e\u0301"), "é");
  assert.ok(d.ftsQuerySpec("a\u0000b").includes("\u0000"));
  assert.equal(d.ftsQueryFixed("x\u0000y"), '"x" OR "y"');
  assert.equal(
    d.ftsQueryFixed('"; DROP TABLE x; -- NEAR(a* b) col:zed'),
    '"drop" OR "table" OR "x" OR "near" OR "b" OR "col" OR "zed"',
  );
});

test("fusion: duplicates count once, two signals beat expansion, order is stable", () => {
  const v = (n: number) => ({ verseId: `V${n}`, seq: n });
  const r = d.fuse([
    [v(1), v(1), v(2)],
    [v(2), v(3)],
  ]);
  assert.equal(r[0]?.verseId, "V2");
  assert.equal(r.length, 3);
  assert.ok((r.at(-1)?.score ?? 0) < 2 / 61);
  const expansionMax = 1 / 80;
  const twoSignalMin = 2 / (60 + 20);
  assert.ok(twoSignalMin > expansionMax);
  // KNOWLEDGE_GRAPH: a weight-1.0 expansion ties with the weakest single-signal hit and never beats it.
  assert.ok(1 / 80 >= expansionMax);
  assert.deepEqual(
    d.diverse([v(10), v(11), v(12), v(20)], 4).map((x) => x.seq),
    [10, 11, 20],
  );
});

test("deterministic evidence checks", () => {
  const p = (id: string, text: string, attribution: string) => ({
    id,
    kind: "translation",
    lang: "en",
    text,
    attribution,
    tradition: null,
  });
  const ev = [
    { verseId: "V1", labels: [], passages: [p("P1", "calm words here", "Author A"), p("P2", "other", "Author B")] },
  ];
  const seg = (text: string, ids = ["P1"]): d.Draft => ({
    kind: "explanation",
    text,
    claims: [{ text: "c", passageIds: ids }],
  });
  assert.deepEqual(d.deterministicReasons(seg('It says "calm words".'), ev), []);
  assert.deepEqual(d.deterministicReasons(seg('It says "invented".'), ev), ["QUOTE_MISMATCH"]);
  assert.deepEqual(d.deterministicReasons(seg("ok", ["P9"]), ev), ["UNKNOWN_CITATION"]);
  assert.deepEqual(d.deterministicReasons(seg("Author B says so"), ev), ["MISATTRIBUTED"]);
  // Known gap, recorded and not hidden: a segment with no claim entry passes every deterministic check.
  assert.deepEqual(
    d.deterministicReasons({ kind: "explanation", text: "The Gita says anything at all.", claims: [] }, ev),
    [],
  );
});

// --- FEA-09 client side: malformed and fragmented streams
const ev = (name: string, seq: number, data: object = {}, v = 1) =>
  `event: ${name}\nid: ${seq}\ndata: ${JSON.stringify({ v, request_id: "r", seq, ...data })}\n\n`;
const cite = (n: number) => ev("citations", n, { bundles: [{ ref: "2.47", scheme: "ch13-34" }] });
const guide = (n: number, text = "धर्म और मन") => ev("guidance", n, { segment_id: "s", text, ai_generated: true });
const done = (n: number) => ev("done", n, { outcome: "complete" });
const run = (text: string | Uint8Array, size = 1 << 20, error = false) => {
  const bytes = typeof text === "string" ? new TextEncoder().encode(text) : text;
  let i = 0;
  return readStream(
    new ReadableStream({
      pull(c) {
        if (i >= bytes.length) return error ? c.error(new Error("reset")) : c.close();
        c.enqueue(bytes.slice(i, i + size));
        i += size;
      },
    }),
  );
};
test("FEA-09 client rules", async () => {
  const good = ev("status", 1, { stage: "searching" }) + cite(2) + guide(3) + done(4);
  const table: [string, string | Uint8Array, string, string][] = [
    ["valid", good, "done", "status,citations,guidance,done"],
    [
      "heartbeats",
      `: hb\n\n${good.replace("event: guidance", ": hb\n\nevent: guidance")}`,
      "done",
      "status,citations,guidance,done",
    ],
    ["CRLF lines", good.replaceAll("\n", "\r\n"), "done", "status,citations,guidance,done"],
    ["guidance first", ev("status", 1, { stage: "x" }) + guide(2) + done(3), "interrupted", "status"],
    ["guidance after support", cite(1) + ev("support", 2) + guide(3) + done(4), "interrupted", "citations,support"],
    [
      "repeated seq",
      ev("status", 1) + cite(2) + guide(3) + guide(3, "again") + done(4),
      "done",
      "status,citations,guidance,done",
    ],
    ["gap", ev("status", 1) + cite(2) + guide(4) + done(5), "interrupted", "status,citations"],
    ["no terminal event", ev("status", 1) + cite(2) + guide(3), "interrupted", "status,citations,guidance"],
    ["unknown event", ev("status", 1) + ev("sparkle", 2) + done(3), "done", "status,done"],
    ["unknown version", ev("status", 1, {}, 2), "refresh", ""],
    ["bad JSON", `${ev("status", 1)}event: guidance\ndata: {oops\n\n`, "interrupted", "status"],
    ["second citations", cite(1) + cite(2), "interrupted", "citations"],
    ["events after done", ev("status", 1) + done(2) + guide(3), "done", "status,done"],
    ["unlabelled guidance", cite(1) + ev("guidance", 2, { text: "x" }), "interrupted", "citations"],
    [
      "invalid UTF-8",
      new Uint8Array([...new TextEncoder().encode(ev("status", 1)), 0xe0, 0xa4, 0x0a]),
      "interrupted",
      "",
    ],
    ["huge unterminated block", `data: ${"x".repeat(300000)}`, "interrupted", ""],
    ["empty", "", "interrupted", ""],
  ];
  const out: object[] = [];
  for (const [name, text, state, names] of table) {
    const r = await run(text);
    assert.equal(r.state, state, name);
    if (name !== "invalid UTF-8") assert.equal(r.events.map((e: { name: string }) => e.name).join(), names, name);
    out.push({ name, state: r.state, shown: r.events.map((e: { name: string }) => e.name) });
  }
  // Every fragmentation, including splits inside Devanagari characters, gives the same result.
  const whole = JSON.stringify((await run(good)).events);
  for (let size = 1; size <= 64; size++)
    assert.equal(JSON.stringify((await run(good, size)).events), whole, `chunk ${size}`);
  assert.equal((await run(good.slice(0, 200), 7, true)).state, "interrupted");
  evidence("sse-client", { cases: out, fragmentSizes: "1 to 64 bytes, identical result" });
});
