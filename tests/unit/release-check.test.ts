// The checks that stop a release (backend review of December 2026, findings 3, 4, 13 and 14).
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { buildCorpusDatabase, initOperationsDatabase } from "../../src/data/corpus-builder.js";
import { CorpusRepository } from "../../src/data/corpus-repo.js";
import {
  corpusProblems,
  corpusRowProblems,
  operationsProblems,
  searchIndexProblems,
} from "../../src/data/release-check.js";
import { NodeSqlAdapter } from "../../src/data/sqlite-adapter.js";

const empty = () => new NodeSqlAdapter(new DatabaseSync(":memory:"));
async function ops() {
  const db = empty();
  await initOperationsDatabase(db);
  return db;
}
async function corpus(locked = true) {
  const db = empty();
  await buildCorpusDatabase(db, undefined, { applyReadOnlyTriggers: locked });
  return db;
}

describe("Operations database before a release", () => {
  it("passes when it matches the migration files, and leaves nothing behind", async () => {
    const db = await ops();
    expect(await operationsProblems(db, await ops(), true)).toEqual([]);
    expect(await db.all("SELECT * FROM session_counters")).toEqual([]);
  });

  it("does not mind comments, spacing or a run twice", async () => {
    const db = await ops();
    await initOperationsDatabase(db);
    await db.exec("DROP TABLE hindi_reports");
    await db.exec(`CREATE TABLE hindi_reports (day_utc TEXT NOT NULL -- the day
      CHECK (day_utc GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
      verse_id TEXT NOT NULL CHECK (length(verse_id) BETWEEN 1 AND 16 AND verse_id NOT GLOB '*[^A-Z0-9-]*'), lang TEXT NOT NULL CHECK (lang = 'hi'),
      n INTEGER NOT NULL DEFAULT 1 CHECK (n > 0), PRIMARY KEY (day_utc, verse_id, lang)) WITHOUT ROWID`);
    expect(await operationsProblems(db, await ops())).toEqual([]);
  });

  it("finds a missing table, a missing index and a table that lacks a column", async () => {
    const db = await ops();
    await db.exec("DROP TABLE session_counters; DROP INDEX idx_reservations_day; DROP TABLE daily_counts; CREATE TABLE daily_counts (day_utc TEXT)");
    expect((await operationsProblems(db, await ops())).sort()).toEqual([
      "index idx_reservations_day is missing",
      "table daily_counts differs from the migration files",
      "table session_counters is missing",
    ]);
    // Applying the files again adds what is missing and says nothing about the half-made table.
    await initOperationsDatabase(db);
    expect(await operationsProblems(db, await ops())).toEqual(["table daily_counts differs from the migration files"]);
  });

  it("finds a missing health row and an open cost dispute", async () => {
    const db = await ops();
    await db.exec("DELETE FROM answer_health");
    await db.exec("INSERT INTO budget_reservations (id, day_utc, pool, reserved, used, state, discrepancy, created_at) VALUES ('d', '2026-12-01', 'guided', 1, 2, 'SETTLED_CONFIRMED', 1, 0)");
    const problems = await operationsProblems(db, await ops());
    expect(problems).toHaveLength(2);
    expect(problems[0]).toContain("answer_health holds 0 rows");
    expect(problems[1]).toContain("cost dispute");
  });
});

describe("Verse database before a release", () => {
  it("passes when it equals the build", async () => {
    expect(await corpusProblems(await corpus(), await corpus())).toEqual([]);
  });

  it("finds an emptied search index, which a row comparison calls complete", async () => {
    const db = await corpus();
    await db.run("INSERT INTO chunks_fts(chunks_fts) VALUES('delete-all')");
    const same = "SELECT COUNT(*) AS n FROM retrieval_chunks rc LEFT JOIN chunks_fts f ON f.rowid = rc.rowid WHERE f.rowid IS NULL OR f.search_text <> rc.search_text";
    expect(await db.first(same)).toEqual({ n: 0 });

    expect((await new CorpusRepository(db).verifyIntegrity()).ok).toBe(false);
    const problems = await searchIndexProblems(db);
    expect(problems).toContain('a search for "anger" finds nothing');
    expect(problems.some((p) => p.includes("integrity check"))).toBe(true);
  });

  it("finds an index built from other words, though every count agrees", async () => {
    const db = await corpus(false);
    await db.exec("UPDATE retrieval_chunks SET search_text = 'anger and something else' WHERE rowid = 1");
    expect(await searchIndexProblems(db)).toEqual(["the search index does not match the verses (integrity check)"]);
  });

  it("finds one changed word and a missing trigger", async () => {
    const db = await corpus(false);
    await db.exec("UPDATE passages SET text = text || ' ' WHERE id = (SELECT id FROM passages ORDER BY id LIMIT 1)");
    const built = await corpus(false);
    const problems = await corpusProblems(db, built);
    expect(problems[0]).toMatch(/^passages differs from the build in 1 row\(s\), first at /);
    expect(problems[1]).toContain("does not match its digest");
    expect(await corpusProblems(await corpus(false), await corpus())).toContain("trigger ro_verses_del is missing");
  });

  it("finds rows that the schema lets in and the lock would freeze", async () => {
    const faults: [string, string][] = [
      ["INSERT INTO verses (id, chapter, seq) VALUES (NULL, 1, 9001)", "verses without an ID"],
      ["INSERT INTO verses (id, chapter, seq) VALUES ('BG-X', 1, 9001)", "verses without any text"],
      ["UPDATE edition_verse_mappings SET chapter = 17 WHERE verse_id = (SELECT id FROM verses WHERE chapter = 2 LIMIT 1)", "another chapter than their verse"],
      ["UPDATE passages SET text_sha256 = printf('%064d', 0) WHERE id = (SELECT id FROM passages LIMIT 1)", "does not match its digest"],
      ["UPDATE verse_concept_edges SET evidence_passage_id = (SELECT passage_id FROM passage_verses pv WHERE pv.verse_id <> verse_concept_edges.verse_id LIMIT 1)", "evidence is about another verse"],
      ["UPDATE concepts SET kind = 'concept'", "between the wrong kinds"],
    ];
    expect(await corpusRowProblems(await corpus(false))).toEqual([]);
    for (const [sql, says] of faults) {
      const db = await corpus(false);
      await db.exec(sql);
      expect((await corpusRowProblems(db)).join("\n"), sql).toContain(says);
    }
  });
});
