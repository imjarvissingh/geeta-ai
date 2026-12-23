// DISPOSABLE G1-F experiment code. FEA-03 schema and search, FEA-04 plans and rows read.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { verses } from "../scripts/seed.ts";
import { SQL } from "../src/corpus.ts";
import { ftsQueryFixed, ftsQuerySpec } from "../src/domain.ts";
import { evidence, pct, type Server, start } from "./harness.ts";

let s: Server;
before(async () => {
  s = await start();
});
after(() => s.stop());
const ids = (r: { results: Record<string, unknown>[] }) => r.results.map((x) => x.verseId);
const log: Record<string, unknown> = {};

test("FEA-03 constraints hold on local D1", async () => {
  const bad: [string, string][] = [
    ["uncleared source", "INSERT INTO sources VALUES('X','t','PENDING','u','a',printf('%064d',0))"],
    ["missing foreign key", "INSERT INTO passage_verses VALUES('nope','V0001')"],
    ["duplicate reading order", "INSERT INTO verses VALUES('VX',1,1,NULL,NULL)"],
    ["chapter 19", "INSERT INTO verses VALUES('VX',19,9999,NULL,NULL)"],
    ["long chunk id", "INSERT INTO retrieval_chunks VALUES(99999,printf('%065d',0),'P-ed-en-1-1','x')"],
    ["second meta row", "INSERT INTO corpus_meta VALUES(2,'x',1,'x',printf('%064d',0),'x')"],
    ["duplicate mapping", "INSERT INTO edition_verse_mappings VALUES('ed-en-1',1,1,'','V0001','exact',0)"],
  ];
  const seen: Record<string, string> = {};
  for (const [name, sql] of bad) {
    const r = await s.sql("CORPUS", sql);
    assert.equal(r.ok, false, name);
    seen[name] = r.error ?? "";
  }
  assert.equal((await s.sql("CORPUS", "PRAGMA foreign_keys")).results[0]?.foreign_keys, 1);
  assert.deepEqual((await s.sql("CORPUS", "PRAGMA foreign_key_check")).results, []);
  assert.equal((await s.sql("CORPUS", "INSERT INTO chunks_fts(chunks_fts) VALUES('integrity-check')")).ok, true);
  log.constraints = seen;
});

test("FEA-03 the index check notices drift from its content table", async () => {
  await s.sql("CORPUS_NEXT", "UPDATE retrieval_chunks SET search_text='tampered' WHERE rowid=5");
  const plain = await s.sql("CORPUS_NEXT", "INSERT INTO chunks_fts(chunks_fts) VALUES('integrity-check')");
  const ranked = await s.sql("CORPUS_NEXT", "INSERT INTO chunks_fts(chunks_fts, rank) VALUES('integrity-check', 1)");
  log.integrity = { plain: plain.ok, withRank1: ranked.ok, error: ranked.error };
  assert.equal(ranked.ok, false);
  // The form named in DATA_MODEL does not compare against the content table.
  assert.equal(plain.ok, true);
  await s.sql("CORPUS_NEXT", "INSERT INTO chunks_fts(chunks_fts) VALUES('rebuild')");
  assert.equal(
    (await s.sql("CORPUS_NEXT", "INSERT INTO chunks_fts(chunks_fts, rank) VALUES('integrity-check', 1)")).ok,
    true,
  );
});

test("FEA-03 Devanagari and transliteration matching", async () => {
  const find = async (w: string) => ids(await s.sql("CORPUS", SQL.lexicalFixed, [ftsQueryFixed(w)]));
  assert.deepEqual(await find("कुरु"), ["V0010"]);
  assert.deepEqual(await find("करु"), ["V0011"]);
  for (const w of ["karmany", "karmaṇy", "KARMAṆY", "karman\u0323y"]) assert.deepEqual(await find(w), ["V0012"], w);
  assert.deepEqual(await find("ज़मीन"), ["V0013"]);
  assert.deepEqual(await find("ज़मीन".normalize("NFD")), ["V0013"]);
  assert.deepEqual(await find("कु\u200dरु।"), ["V0010"]); // joiner and danda
  assert.deepEqual(await find("mujhe कुरु samjhao"), ["V0010"]);
  // Common Hindi spelling variants that the specified normalisation does not unify.
  const misses = {
    "nukta omitted (जमीन)": await find("जमीन"),
    "anusvara (हिंदी for हिन्दी)": await find("हिंदी"),
    "krishna for kṛṣṇa style": await find("karmani"),
  };
  assert.deepEqual(Object.values(misses), [[], [], []]);
  // Default tokenizer categories reproduce the bug the custom categories fix.
  await s.sql("CORPUS_NEXT", "CREATE VIRTUAL TABLE t_default USING fts5(x, tokenize='unicode61 remove_diacritics 2')");
  await s.sql("CORPUS_NEXT", "INSERT INTO t_default VALUES('कुरु'),('करु')");
  const loose = await s.sql("CORPUS_NEXT", "SELECT x FROM t_default WHERE t_default MATCH ?", ['"कुरु"']);
  log.devanagari = { misses, defaultTokenizerMatches: loose.results };
});

test("FEAF-003 hostile search text: literal rule fails on NUL, corrected rule never errors", async () => {
  const hostile = [
    "a\u0000b",
    "\u0000",
    '"',
    '""',
    "'; DROP TABLE verses;--",
    "NEAR(a b, 2)",
    "a* OR b",
    "col:x",
    "^anger",
    "{a b}:c",
    "-anger",
    "a AND NOT b",
    "\ud800",
    "\u0301\u0301",
    "।।",
    "()",
    "\\",
    "%_",
    "x".repeat(5000),
    "अ".repeat(1500),
    "\u202egnp",
    "🙏🙏",
    "",
    "   ",
    "a\nb\tc",
  ];
  const rows: object[] = [];
  let specErrors = 0;
  for (const h of hostile) {
    const spec = ftsQuerySpec(h) ? await s.sql("CORPUS", SQL.lexicalFixed, [ftsQuerySpec(h)]) : null;
    const fixed = ftsQueryFixed(h) ? await s.sql("CORPUS", SQL.lexicalFixed, [ftsQueryFixed(h)]) : null;
    if (spec && !spec.ok) specErrors++;
    assert.ok(!fixed || fixed.ok, JSON.stringify(h.slice(0, 20)));
    rows.push({
      input: h.slice(0, 24),
      spec: spec ? (spec.ok ? spec.results.length : spec.error) : "not run",
      fixed: fixed ? fixed.results.length : "not run",
    });
  }
  assert.equal(specErrors, 2);
  assert.equal((await s.sql("CORPUS", "SELECT count(*) n FROM verses")).results[0]?.n, 701);
  // An operator is live syntax only when quoting is skipped; the error text then contains user input.
  const raw = await s.sql("CORPUS", SQL.lexicalFixed, ["CANARYWORD:x"]);
  assert.match(raw.error ?? "", /CANARYWORD/);
  log.hostile = { rows, unquotedError: raw.error };
});

test("FEA-04 every reference resolves in both schemes", async () => {
  const vs = verses();
  let checked = 0;
  const wrong: string[] = [];
  const jobs = vs
    .flatMap((v) => [
      { c: v.chapter, n: v.n34, ed: "ed-en-1", id: v.id },
      { c: v.chapter, n: v.n35, ed: "ed-en-2", id: v.id },
    ])
    .filter((j) => j.n !== null);
  for (let i = 0; i < jobs.length; i += 50)
    await Promise.all(
      jobs.slice(i, i + 50).map(async (j) => {
        const r = (await (await fetch(`${s.url}/api/verses/${j.c}/${j.n}?edition=${j.ed}`)).json()) as {
          primary?: { verse_id: string };
        };
        checked++;
        if (r.primary?.verse_id !== j.id) wrong.push(`${j.ed} ${j.c}.${j.n}`);
      }),
    );
  assert.deepEqual(wrong, []);
  assert.equal(checked, 1401);
  const get = async (p: string) => {
    const r = await fetch(`${s.url}/api/verses/${p}`);
    return { status: r.status, body: (await r.json()) as { primary: { verse_id: string }; alternatives: unknown[] } };
  };
  const c13 = vs.filter((v) => v.chapter === 13);
  for (let n = 1; n <= 34; n++) {
    const { body } = await get(`13/${n}`);
    assert.equal(body.primary.verse_id, c13.find((v) => v.n34 === n)?.id);
    assert.equal(body.alternatives.length, 1);
  }
  const only35 = await get("13/35");
  assert.equal(only35.body.primary.verse_id, c13.at(-1)?.id);
  assert.equal(only35.body.alternatives.length, 0);
  for (const v of vs.filter((x) => x.chapter !== 13).slice(0, 700)) if (v.n34 !== v.n35) assert.fail(v.id);
  assert.equal((await get("2/47")).body.alternatives.length, 0);
  for (const p of ["13/36", "1/48", "18/79", "19/1", "2/0"]) assert.equal((await get(p)).status, 404, p);
  for (const p of ["a/1", "1/%27", "1/1234", "-1/2"]) assert.equal((await get(p)).status, 400, p);
  log.references = { checked, wrong: 0, chapter13Ambiguous: 34 };
});

const Q = [
  "I keep comparing myself to my friends and it makes me angry at work and I want peace",
  "which of the two should I choose when it is not in my hands",
  "मेरा मन अशांत है और काम में क्रोध आता है",
  "gussa bahut aata hai, anger ko kaise control karun",
  "duty",
];

test("FEAF-001 and FEAF-002 query plans and rows read", async () => {
  const cost = async (sql: string, params: unknown[]) => {
    const r = await s.sql("CORPUS", sql, params);
    const plan = await s.sql("CORPUS", `EXPLAIN QUERY PLAN ${sql}`, params);
    return { rowsRead: r.meta.rows_read, rows: r.results.length, plan: plan.results.map((x) => x.detail as string) };
  };
  const published = await cost(SQL.resolve, [2, 47]);
  assert.ok(published.plan.some((p) => p.startsWith("SCAN m")));
  assert.ok(published.rowsRead > 3500);
  const lexical = [];
  for (const q of Q)
    lexical.push({
      q,
      literal: (await cost(SQL.lexicalSpec, [ftsQuerySpec(q)])).rowsRead,
      limitFirst: (await cost(SQL.lexicalFixed, [ftsQuerySpec(q)])).rowsRead,
      corrected: (await cost(SQL.lexicalFixed, [ftsQueryFixed(q)])).rowsRead,
    });
  assert.ok(lexical.some((l) => l.literal > 1000));
  assert.ok(lexical.every((l) => l.corrected <= 200));
  // Proposed index
  await s.sql("CORPUS", "CREATE INDEX idx_mapping_label ON edition_verse_mappings(chapter, verse_no)");
  const indexed = await cost(SQL.resolve, [2, 47]);
  assert.ok(indexed.plan.every((p) => !p.startsWith("SCAN")));
  assert.ok(indexed.rowsRead < 30);
  const others: Record<string, unknown> = {
    passages: await cost(SQL.passages("?,?,?,?"), ["V0001", "V0100", "V0200", "V0400"]),
    labels: await cost(SQL.labels("?,?,?,?"), ["V0001", "V0100", "V0200", "V0400"]),
    aliases: await cost("SELECT DISTINCT concept_id FROM concept_aliases WHERE alias_norm IN (?,?,?)", [
      "anger",
      "work",
      "duty",
    ]),
    expand: await cost(SQL.expand(3), ["K0", "K1", "K2"]),
  };
  for (const [k, v] of Object.entries(others))
    assert.ok(
      (v as { plan: string[] }).plan.every((p) => !/^SCAN (?!.*VIRTUAL)/.test(p)),
      k,
    );
  // Ranking parity: limiting first may only differ on exact score ties at the cut-off.
  const a = await s.sql("CORPUS", SQL.lexicalSpec, [ftsQueryFixed(Q[0] as string)]);
  const b = await s.sql("CORPUS", SQL.lexicalFixed, [ftsQueryFixed(Q[0] as string)]);
  const same = ids(a).filter((x) => ids(b).includes(x)).length;
  log.plans = { resolvePublished: published, resolveIndexed: indexed, lexical, others, top20Overlap: same };
});

test("FEA-04 rows read per whole turn, latency and size", async () => {
  const rows: number[] = [];
  const ms: number[] = [];
  for (let i = 0; i < 100; i++) {
    const t = performance.now();
    const r = await s.chat({ message: i % 5 === 4 ? "What does BG 13.5 mean?" : (Q[i % 5] as string) });
    ms.push(performance.now() - t);
    assert.equal(r.state, "done");
    rows.push(((await s.get(`/__test/trace/${r.id}`)) as { rowsRead: number }).rowsRead);
  }
  const db = await s.sql("CORPUS", "SELECT 1");
  assert.ok(Math.max(...rows) <= 1000);
  log.turn = {
    turns: rows.length,
    corpusRowsRead: { p50: pct(rows, 50), max: Math.max(...rows) },
    localLatencyMs: { p50: pct(ms, 50), p95: pct(ms, 95), p99: pct(ms, 99) },
    corpusBytes: db.meta.size_after,
  };
});

test("FEAF-005 the corpus binding accepts writes; triggers can refuse them", async () => {
  const w = await s.sql("CORPUS", "UPDATE passages SET text = text || ' altered' WHERE id = 'P-ed-en-1-1'");
  assert.equal(w.meta.changes, 1); // invariant 8 is not enforced by the platform or by the published schema
  for (const op of ["INSERT", "UPDATE", "DELETE"])
    await s.sql(
      "CORPUS",
      `CREATE TRIGGER ro_passages_${op} BEFORE ${op} ON passages BEGIN SELECT RAISE(ABORT, 'corpus is read only'); END`,
    );
  const refused = await s.sql("CORPUS", "UPDATE passages SET text = 'x' WHERE id = 'P-ed-en-1-2'");
  assert.match(refused.error ?? "", /corpus is read only/);
  log.readOnly = { publishedSchemaAllowsUpdate: true, withTriggers: refused.error };
});

test("corpus versions do not mix", async () => {
  const other = async (db: string, word: string) =>
    (await s.sql(db, "SELECT count(*) n FROM chunks_fts WHERE chunks_fts MATCH ?", [`"${word}"`])).results[0]?.n;
  assert.deepEqual([await other("CORPUS", "c2marker"), await other("CORPUS_NEXT", "c1marker")], [0, 0]);
  assert.ok(Number(await other("CORPUS", "c1marker")) > 3500);
  evidence("fea03-04", log);
});
