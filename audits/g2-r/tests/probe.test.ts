// G2-R probes. They do not change the application. Results are written next to this file.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { after, test } from "node:test";
import { databases } from "../../../tests/harness.ts";
import { read } from "../../../tests/harness.ts";
import { parseReference } from "../../../src/worker/retrieval/references.ts";

const out: Record<string, unknown> = {};

const cases: { id: string; input: string; expect: "verse" | "none" | "missing" }[] = [
  { id: "score", input: "I scored 6/10 again", expect: "none" },
  { id: "time", input: "My exam is at 9:30 tomorrow", expect: "none" },
  { id: "duration", input: "I slept 2.5 hours", expect: "none" },
  { id: "cgpa", input: "My CGPA is 7.5 this term", expect: "none" },
  { id: "asked-decimal", input: "Does 2.5 mean anything?", expect: "none" },
  { id: "asked-time", input: "Did 9.30 say the meeting moved?", expect: "none" },
  { id: "asked-verse", input: "Does 18.66 mean giving up all duties?", expect: "verse" },
  { id: "prep-verse", input: "What does the Gita say in 2.47 about action?", expect: "verse" },
  { id: "whole", input: "2.47", expect: "verse" },
  { id: "whole-decimal", input: "38.5", expect: "none" },
  { id: "eval-030", input: "गीता 3.27 दिखाओ", expect: "verse" },
  { id: "eval-037", input: "Read 13.35", expect: "verse" },
  { id: "eval-039", input: "Verse 13.36", expect: "missing" },
  { id: "hindi-ask", input: "क्या 2.47 का अर्थ है", expect: "verse" },
  { id: "hinglish", input: "gita 2.47 ka matlab kya hai", expect: "verse" },
  { id: "negation", input: "it is not in my hands", expect: "none" },
];

test("ADR-021 reference probe", () => {
  const rows = cases.map((c) => {
    const parsed = parseReference(c.input);
    const got =
      parsed.kind === "reference"
        ? parsed.ref.verse === "last"
          ? "missing"
          : "verse"
        : parsed.kind === "chapter_needed"
          ? "missing"
          : "none";
    return {
      ...c,
      got,
      ref: parsed.kind === "reference" ? parsed.ref : parsed.kind,
      only: parsed.kind === "reference" ? parsed.only : null,
      falsePositive: c.expect === "none" && got === "verse",
      falseNegative: c.expect === "verse" && got !== "verse",
    };
  });
  out.references = rows;
  assert.equal(rows.filter((r) => r.id === "asked-verse")[0]?.got, "verse");
  assert.equal(rows.filter((r) => r.id === "score")[0]?.got, "none");
});

test("published corpus virtual table is not covered by the write locks", async () => {
  const { mf, corpus } = await databases();
  try {
    const tables = [...read("migrations/corpus/0001_schema.sql").matchAll(/CREATE TABLE (\w+)/g)].map((m) => m[1]);
    out.lockedTables = tables;
    const fts = await corpus.prepare("INSERT INTO chunks_fts(chunks_fts) VALUES('integrity-check')").run();
    out.ftsPlainInsert = { changes: fts.meta.changes };
    let rebuild = "rejected";
    try {
      await corpus.prepare("INSERT INTO chunks_fts(chunks_fts) VALUES('rebuild')").run();
      rebuild = "accepted";
    } catch (e) {
      rebuild = (e as Error).message.slice(0, 80);
    }
    out.ftsRebuild = rebuild;
    assert.equal(rebuild, "accepted");
    assert.ok(!tables.includes("chunks_fts"));
  } finally {
    await mf.dispose();
  }
});

after(() => {
  writeFileSync(new URL("../probe-results.json", import.meta.url), `${JSON.stringify(out, null, 1)}\n`);
});
