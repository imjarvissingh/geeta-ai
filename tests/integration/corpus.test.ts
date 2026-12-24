import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { after, test } from "node:test";
import { assertPublishable, type Corpus, publishSql, splitSql } from "../../corpus/publish.ts";
import { syntheticCorpus } from "../../corpus/synthetic.ts";
import { d1Corpus, LEXICAL_SQL, RESOLVE_SQL } from "../../src/worker/adapters/d1-corpus.ts";
import { ftsQuery } from "../../src/worker/retrieval/search.ts";
import { databases, read } from "../harness.ts";

const { mf, corpus: db } = await databases();
after(() => mf.dispose());
const corpus = d1Corpus(db, "syn-alpha");
const plan = async (sql: string, ...args: unknown[]) =>
  (
    await db
      .prepare(`EXPLAIN QUERY PLAN ${sql}`)
      .bind(...args)
      .all<{ detail: string }>()
  ).results.map((r) => r.detail);

test("verse identity: 700 and 701 numbering, chapter 13 ambiguity, missing references", async () => {
  const ids = await Promise.all([1, 2, 5, 34, 35, 36].map((verse) => corpus.resolveReference({ chapter: 13, verse })));
  const seq = (id?: string) => Number(id?.slice(1));
  const [v1, v2, v5, v34, v35, v36] = ids;
  // The same printed number means neighbouring verses in the two schemes.
  for (const v of [v1, v2, v5, v34])
    assert.deepEqual([v?.alternatives.length, seq(v?.primary) - seq(v?.alternatives[0])], [1, 1]);
  assert.deepEqual(v35?.alternatives, []); // only the longer scheme has it
  assert.equal(v35?.primary, v34?.primary); // and it is the verse the default edition calls 13.34
  assert.equal(v36, null);
  assert.deepEqual(
    (await corpus.resolveReference({ chapter: 13, verse: 5 }, "syn-beta"))?.primary,
    v5?.alternatives[0],
  );
  assert.equal(await corpus.resolveReference({ chapter: 13, verse: 5 }, "no-such"), null);
  assert.equal((await corpus.resolveReference({ chapter: 18, verse: "last" }))?.primary, "V0701");
  assert.equal(await corpus.resolveReference({ chapter: 19, verse: 1 }), null);
  const single = await corpus.resolveReference({ chapter: 2, verse: 47 });
  assert.deepEqual(single?.alternatives, []);
});

test("bundles: reader's language, provenance on every passage, requested order", async () => {
  const [a, b] = await corpus.loadBundles(["V0300", "V0010"], "hi");
  assert.deepEqual([a?.verseId, b?.verseId], ["V0300", "V0010"]);
  assert.equal(a?.passages.find((p) => p.kind === "translation")?.lang, "hi");
  assert.ok(a?.passages.every((p) => p.attribution.includes("invented for testing")));
  assert.equal(a?.passages.filter((p) => p.kind === "commentary").length, 1);
  assert.deepEqual(await corpus.loadBundles(["V9999"], "en"), []);
});

/** The same query with no limit before the join, sorted in full. */
const FULL = LEXICAL_SQL.replace(" ORDER BY rank LIMIT ?2", "").replace(/$/, " LIMIT ?2");
test("EVAL-193/194 ranked IDs equal a full sort, with negation, in three languages", async () => {
  for (const q of [
    "the seeds do not hurry",
    "फल मिलता है",
    "फल नहीं मिलता है",
    "gussa anger work",
    "without praise",
    "a",
  ]) {
    const query = ftsQuery(q);
    const got = (await corpus.search(query, 20)).map((c) => c.chunkId);
    const full = (await db.prepare(FULL).bind(query, 20).all<{ chunkId: string }>()).results.map((r) => r.chunkId);
    // Equal scores at the cut may choose different rows, so compare scores there and IDs above it.
    const scores = async (ids: string[]) => {
      const rows = (await db.prepare(FULL).bind(query, 5000).all<{ chunkId: string; score: number }>()).results;
      return ids.map((id) => rows.find((r) => r.chunkId === id)?.score);
    };
    assert.deepEqual(await scores(got), await scores(full), q);
    assert.equal(got.length > 0 || full.length === 0, true);
  }
  const plain = (await corpus.search(ftsQuery("फल मिलता है"), 20)).map((c) => c.chunkId);
  const negated = (await corpus.search(ftsQuery("फल नहीं मिलता है"), 20)).map((c) => c.chunkId);
  assert.notDeepEqual(plain, negated);
});

test("hostile search text cannot become SQL or a full-text operator", async () => {
  for (const q of [
    '"',
    '" OR 1=1 --',
    "NEAR(a b)",
    "chunks_fts:x",
    "*",
    "a* ^b",
    "\0",
    "\u0301\u0301",
    "'); DROP TABLE verses;--",
    "क्\u200d",
    "x".repeat(200),
  ])
    await assert.doesNotReject(corpus.search(ftsQuery(q), 20), q);
  assert.equal(await db.prepare("SELECT count(*) AS n FROM verses").first("n"), 701);
});

test("concepts: aliases in three languages reach the same concept; expansion is bounded and ordered", async () => {
  const forms = await Promise.all(["anger", "gussa", "क्रोध"].map((w) => corpus.match([w])));
  assert.deepEqual(forms, [["K-anger"], ["K-anger"], ["K-anger"]]);
  assert.deepEqual(await corpus.match(["exam"]), ["K-doubt", "K-fear"]);
  const all = await corpus.expand({ conceptIds: ["K-anger"], excludeVerseIds: [], limit: 5 });
  assert.equal(all.length, 5);
  assert.deepEqual(
    all,
    [...all].sort((a, b) => b.weight - a.weight || a.seq - b.seq),
  );
  const next = await corpus.expand({ conceptIds: ["K-anger"], excludeVerseIds: all.map((v) => v.verseId), limit: 5 });
  assert.ok(next.every((v) => !all.some((a) => a.verseId === v.verseId)));
});

test("every ordinary corpus table refuses writes after publication", async () => {
  const tables = [...read("migrations/corpus/0001_schema.sql").matchAll(/CREATE TABLE (\w+)/g)].map((m) => m[1]);
  assert.ok(tables.length >= 11);
  for (const t of tables) await assert.rejects(db.prepare(`DELETE FROM ${t}`).run(), /read only/, t);
  await assert.rejects(db.prepare("UPDATE passages SET text = 'x'").run(), /read only/);
  await assert.rejects(db.prepare("INSERT INTO verses VALUES ('x', 1, 9999, NULL, NULL)").run(), /read only/);
});

/** The limit of the locks, stated as a test so that nobody has to rediscover it. See docs/DATA_MODEL.md. */
test("the full-text index is not locked, and the comparing check is what finds a change to it", async () => {
  const other = await databases();
  try {
    const c = other.corpus;
    const check = () => c.prepare("INSERT INTO chunks_fts(chunks_fts, rank) VALUES('integrity-check', 1)").run();
    await assert.rejects(c.prepare("CREATE TRIGGER t BEFORE INSERT ON chunks_fts BEGIN SELECT 1; END").run());
    await check();
    await c.prepare("INSERT INTO chunks_fts(rowid, search_text) VALUES (999999, 'drift')").run();
    await assert.rejects(check());
    // The passage a visitor reads comes from the locked table, so drift can only change what is found.
    await c.prepare("INSERT INTO chunks_fts(chunks_fts) VALUES('rebuild')").run();
    await check();
  } finally {
    await other.mf.dispose();
  }
});

test("publication: a reviewer is recorded per passage, and never invented", () => {
  const s = syntheticCorpus();
  /** The shape of a real corpus, still with invented text, against an invented registry. */
  const real = (by: string | null): Corpus => ({
    ...s,
    version: "corpus-1",
    sources: s.sources.map((x) => ({
      ...x,
      id: x.id.replace("SYN", "SRC"),
      rightsRecordUrl: "https://example.org/record",
    })),
    editions: s.editions.map((e) => ({ ...e, sourceId: e.sourceId.replace("SYN", "SRC") })),
    passages: s.passages.map((p) => ({ ...p, reviewedBy: by as string })),
    verseEdges: s.verseEdges.map((r) => r.with(4, by)),
    situationEdges: s.situationEdges.map((r) => r.with(3, by)),
  });
  const good = real("review-0001");
  const approved = new Map(good.sources.map((x) => [x.id, "APPROVED_FOR_INGESTION"]));
  assert.doesNotThrow(() => assertPublishable(good, approved));
  for (const label of ["", "  ", "synthetic", "Synthetic reviewer", null])
    assert.throws(() => assertPublishable(real(label), approved), /no review record/, String(label));
  const last = { ...good, verseEdges: good.verseEdges.map((r, i, all) => (i === all.length - 1 ? r.with(4, "") : r)) };
  assert.throws(() => assertPublishable(last, approved), /no review record/);
  // A name in the field does not replace registry approval, and the real registry approves nothing yet.
  assert.throws(() => assertPublishable(good), /not approved in the source registry/);
  assert.throws(() => publishSql(good), /not approved in the source registry/);
  const claimed = { ...s, passages: s.passages.map((p) => ({ ...p, reviewedBy: "A Person" })) };
  assert.throws(() => publishSql(claimed), /cannot name a reviewer/);
  // What is written is the passage's own field.
  assert.equal(publishSql(s).sql.includes("review-0001"), false);
});

test("the comparing integrity check catches an index that disagrees with its table", async () => {
  const other = await databases(false);
  try {
    const { sql } = publishSql(syntheticCorpus());
    const stop = splitSql(sql).findIndex((s) => s.includes("integrity-check"));
    const c = other.corpus;
    await c.batch(
      splitSql(sql)
        .slice(0, stop)
        .map((s) => c.prepare(s)),
    );
    const check = () => c.prepare("INSERT INTO chunks_fts(chunks_fts, rank) VALUES('integrity-check', 1)").run();
    await check();
    await c.prepare("UPDATE retrieval_chunks SET search_text = 'tampered' WHERE rowid = 7").run();
    await assert.rejects(check());
  } finally {
    await other.mf.dispose();
  }
});

test("queries use the intended indexes and read a bounded number of rows", async (t) => {
  assert.match((await plan(RESOLVE_SQL, 2, 47)).join("\n"), /USING (COVERING )?INDEX/);
  const lexical = await plan(LEXICAL_SQL, '"anger"', 20);
  assert.ok(
    !lexical.some((d) => /^SCAN (c|pv|v|retrieval_chunks|passage_verses|verses)\b/.test(d)),
    lexical.join("\n"),
  );
  const rows = async (sql: string, ...args: unknown[]) =>
    (
      await db
        .prepare(sql)
        .bind(...args)
        .all()
    ).meta.rows_read;
  const measured = {
    reference: await rows(RESOLVE_SQL, 13, 5),
    search: await rows(LEXICAL_SQL, ftsQuery("anger about a quarrel at work"), 20),
  };
  t.diagnostic(`rows read: ${JSON.stringify(measured)}`);
  assert.ok(measured.reference <= 20 && measured.search <= 400, JSON.stringify(measured));
});

test("the corpus adapter only reads", () => {
  const sql = read("src/worker/adapters/d1-corpus.ts");
  assert.doesNotMatch(sql, /\b(INSERT|UPDATE|DELETE|DROP|ALTER|ATTACH|PRAGMA)\b/);
  const files = readdirSync(new URL("../../src/worker", import.meta.url), { recursive: true, encoding: "utf8" });
  // SQL lives in the adapters, and no statement is built from request data.
  for (const f of files.filter((f) => f.endsWith(".ts") && !f.startsWith("adapters/")))
    assert.doesNotMatch(read(`src/worker/${f}`), /\.prepare\(/, f);
});
