// Geeta AI — Checks to run on a database before it goes live (OPS-02, FEAF-005, docs/GO_LIVE.md).
// The public health page stays cheap. A broken table, an empty search index or a verse that differs from the tested build
// has to stop a release here, before any visitor meets it. Each check returns the problems it found; none means it passed.
import { createHash } from "node:crypto";
import type { SqlDatabase } from "./sqlite-adapter.js";

type Row = Record<string, unknown>;

export const CORPUS_TABLES = [
  "corpus_meta", "sources", "editions", "verses", "edition_verse_mappings", "passages", "passage_verses",
  "concepts", "concept_aliases", "verse_concept_edges", "situation_concept_edges", "retrieval_chunks",
] as const;

const sameSql = (sql: unknown): string =>
  String(sql ?? "")
    .replace(/--[^\n]*/g, "")
    .replace(/\bIF NOT EXISTS\b/gi, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([(),])\s*/g, "$1")
    .trim();

/**
 * Compares tables, indexes and triggers with a database built from this repository's own files. `CREATE TABLE IF NOT
 * EXISTS` leaves an older or half-made table alone and reports success, so running the file proves nothing.
 */
export async function schemaProblems(db: SqlDatabase, built: SqlDatabase): Promise<string[]> {
  const query =
    "SELECT type, name, sql FROM sqlite_master WHERE type IN ('table','index','trigger') AND sql IS NOT NULL AND name NOT LIKE 'chunks_fts_%' AND name NOT LIKE 'sqlite_%'";
  const found = new Map((await db.all<Row>(query)).map((r) => [String(r.name), sameSql(r.sql)]));
  const problems: string[] = [];
  for (const want of await built.all<Row>(query)) {
    const has = found.get(String(want.name));
    if (has === undefined) problems.push(`${want.type} ${want.name} is missing`);
    else if (has !== sameSql(want.sql)) problems.push(`${want.type} ${want.name} differs from the migration files`);
  }
  return problems;
}

/** The operations database: its schema, the one health row, and with `tryWrite` a row written, read and removed again. */
export async function operationsProblems(db: SqlDatabase, built: SqlDatabase, tryWrite = false): Promise<string[]> {
  const problems = await schemaProblems(db, built);
  if (problems.length > 0) return problems;

  const health = await db.all<Row>("SELECT id FROM answer_health");
  if (health.length !== 1) problems.push(`answer_health holds ${health.length} rows, not 1`);
  const disputes = await db.all<Row>("SELECT id FROM budget_reservations WHERE discrepancy = 1 AND state <> 'RECONCILED'");
  if (disputes.length > 0) problems.push(`${disputes.length} cost dispute(s) are open, so AI answers stay stopped (docs/RUNBOOK.md)`);

  if (tryWrite) {
    const row = "session_hash = 'release-check' AND window_start = 0";
    await db.run("INSERT OR REPLACE INTO session_counters (session_hash, window_start, attempts, turns) VALUES ('release-check', 0, 7, 0)");
    const written = await db.all<Row>(`SELECT attempts FROM session_counters WHERE ${row}`);
    if (written[0]?.attempts !== 7) problems.push("a row written to session_counters could not be read back");
    await db.run(`DELETE FROM session_counters WHERE ${row}`);
    if ((await db.all<Row>(`SELECT attempts FROM session_counters WHERE ${row}`)).length > 0) {
      problems.push("the test row could not be removed from session_counters");
    }
  }
  return problems;
}

/**
 * Faults the schema lets in. SQLite accepts NULL in a TEXT primary key, and nothing in the schema ties a printed number
 * to its verse's chapter or a digest to its text. Run before the triggers lock the rows.
 */
export async function corpusRowProblems(db: SqlDatabase): Promise<string[]> {
  const problems: string[] = [];
  const none = async (what: string, sql: string) => {
    const rows = await db.all<Row>(sql);
    if (rows.length > 0) problems.push(`${what}: ${rows.length}, first ${JSON.stringify(rows[0])}`);
  };
  for (const table of ["sources", "editions", "verses", "passages", "concepts", "retrieval_chunks"]) {
    await none(`${table} without an ID`, `SELECT rowid AS row FROM ${table} WHERE id IS NULL OR trim(id) = ''`);
  }
  await none("rows that point to nothing", "PRAGMA foreign_key_check");
  await none(
    "printed numbers in another chapter than their verse, or below 1",
    `SELECT m.edition_id, m.chapter, m.verse_no, m.verse_id FROM edition_verse_mappings m JOIN verses v ON v.id = m.verse_id
     WHERE m.chapter <> v.chapter OR m.verse_no < 1`
  );
  await none(
    "verses without a printed number",
    "SELECT id FROM verses WHERE id NOT IN (SELECT verse_id FROM edition_verse_mappings)"
  );
  await none("verses without any text", "SELECT id FROM verses WHERE id NOT IN (SELECT verse_id FROM passage_verses)");
  await none(
    "topic links whose evidence is about another verse",
    `SELECT concept_id, verse_id FROM verse_concept_edges e
     WHERE NOT EXISTS (SELECT 1 FROM passage_verses pv WHERE pv.passage_id = e.evidence_passage_id AND pv.verse_id = e.verse_id)`
  );
  await none(
    "topic links between the wrong kinds",
    `SELECT e.situation_id, e.concept_id FROM situation_concept_edges e
     JOIN concepts s ON s.id = e.situation_id JOIN concepts c ON c.id = e.concept_id
     WHERE s.kind <> 'life_situation' OR c.kind <> 'concept'`
  );
  const texts = await db.all<{ id: string; text: string; text_sha256: string }>("SELECT id, text, text_sha256 FROM passages");
  const wrong = texts.filter(
    (p) => p.text.trim() === "" || createHash("sha256").update(p.text, "utf8").digest("hex") !== p.text_sha256
  );
  if (wrong.length > 0) problems.push(`passages whose text is empty or does not match its digest: ${wrong.length}, first ${wrong[0]!.id}`);
  return problems;
}

/**
 * The search index is a copy beside the verses, and reading its rows reads the verses. An emptied index therefore looks
 * complete to a row comparison, and only SQLite's own check and a real search notice. The check changes nothing.
 */
export async function searchIndexProblems(db: SqlDatabase, knownWord = "anger"): Promise<string[]> {
  const problems: string[] = [];
  const [rows, indexed] = await Promise.all([
    db.first<{ n: number }>("SELECT COUNT(*) AS n FROM retrieval_chunks"),
    db.first<{ n: number }>("SELECT COUNT(*) AS n FROM chunks_fts_docsize"),
  ]);
  if (!rows?.n) problems.push("there is nothing to search");
  if (rows?.n !== indexed?.n) problems.push(`the search index holds ${indexed?.n ?? 0} of ${rows?.n ?? 0} texts`);
  try {
    await db.run("INSERT INTO chunks_fts(chunks_fts, rank) VALUES('integrity-check', 1)");
  } catch {
    problems.push("the search index does not match the verses (integrity check)");
  }
  const hit = await db.first<{ n: number }>(`SELECT COUNT(*) AS n FROM chunks_fts WHERE chunks_fts MATCH '"${knownWord}"'`);
  if (!hit?.n) problems.push(`a search for "${knownWord}" finds nothing`);
  return problems;
}

const PAGE = 2_000;

/** Every row of every table against the build that was tested, so a changed word is found even if all counts agree. */
export async function corpusContentProblems(db: SqlDatabase, built: SqlDatabase): Promise<string[]> {
  const problems: string[] = [];
  for (const table of CORPUS_TABLES) {
    const columns = (await built.all<{ name: string; pk: number }>(`PRAGMA table_info(${table})`)).filter(
      (c) => c.name !== "built_at" // only says when the build was made
    );
    const order = columns.filter((c) => c.pk > 0).sort((a, b) => a.pk - b.pk).map((c) => c.name).join(", ");
    const names = columns.map((c) => c.name).join(", ");
    let differs = 0;
    let first: string | undefined;
    for (let offset = 0; ; offset += PAGE) {
      const sql = `SELECT ${names} FROM ${table} ORDER BY ${order} LIMIT ${PAGE} OFFSET ${offset}`;
      const [has, want] = await Promise.all([db.all<Row>(sql), built.all<Row>(sql)]);
      for (let i = 0; i < Math.max(has.length, want.length); i++) {
        const same = columns.every((c) => has[i] && want[i] && has[i]![c.name] === want[i]![c.name]);
        if (same) continue;
        differs++;
        first ??= String((want[i] ?? has[i])![columns.find((c) => c.pk > 0)!.name]);
      }
      if (has.length < PAGE && want.length < PAGE) break;
    }
    if (differs > 0) problems.push(`${table} differs from the build in ${differs} row(s), first at ${first}`);
  }
  return problems;
}

export async function corpusProblems(db: SqlDatabase, built: SqlDatabase): Promise<string[]> {
  const schema = await schemaProblems(db, built);
  if (schema.length > 0) return schema;
  return [
    ...(await corpusContentProblems(db, built)),
    ...(await corpusRowProblems(db)),
    ...(await searchIndexProblems(db)),
  ];
}
