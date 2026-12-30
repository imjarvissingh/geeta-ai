// Geeta AI — Reproducible Public-Domain Bhagavad Gita Corpus Builder
// Source: SRC-15 — Bhagavad-Gita (Besant 4th, 1922), https://en.wikisource.org/wiki/Bhagavad-Gita_(Besant_4th)
// Usage: tsx scripts/ingest-public-domain.ts             from a fresh fetch-public-domain.ts run, corrections applied
//        tsx scripts/ingest-public-domain.ts --from-app  from the verses already in web/public/data/chapters.json
// Builds .local-data/corpus-prod.sqlite, exports D1 SQL statements (.local-data/d1-prod-seed.json and corpus-prod.sql),
// Vectorize chunk payload (.local-data/vectorize-chunks.json), and offline PWA chapters.json.

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { NodeSqlAdapter } from "../src/data/sqlite-adapter.js";
import { CorpusRepository } from "../src/data/corpus-repo.js";
import { corpusRowProblems, searchIndexProblems } from "../src/data/release-check.js";
import { normalizeForSearch } from "../src/shared/language.js";
import { SYNTHETIC_CORPUS } from "../src/data/synthetic-corpus.js";
import type { VerseBundle } from "../src/shared/types.js";
import { correctVerses } from "./corpus-corrections.js";
import type { ParsedPdVerse } from "./fetch-public-domain.js";

function sha256(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function sqlEsc(v: unknown): string {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "number") return String(v);
  return "'" + String(v).replace(/'/g, "''") + "'";
}

/** The verses the app already ships, so the database can be rebuilt without fetching anything. */
function versesInTheApp(root: string): ParsedPdVerse[] {
  const file = JSON.parse(readFileSync(resolve(root, "web/public/data/chapters.json"), "utf8")) as { verses: VerseBundle[] };
  return file.verses.map((v) => ({
    chapter: v.chapter,
    verseNo: Number(v.verse_id.split("-")[2]),
    speaker: v.speaker,
    sanskrit: v.sanskrit!.text,
    english: v.translations[0]!.text,
  }));
}

async function main(): Promise<void> {
  const root = process.cwd();
  const dataDir = resolve(root, ".local-data");
  mkdirSync(dataDir, { recursive: true });

  const rawPath = resolve(dataDir, "public-domain-gita.json");
  const verses = process.argv.includes("--from-app")
    ? versesInTheApp(root)
    : correctVerses(JSON.parse(readFileSync(rawPath, "utf8")) as ParsedPdVerse[]);
  if (verses.length !== 701) {
    throw new Error("Expected 701 parsed verses, got " + verses.length);
  }

  const dbPath = resolve(dataDir, "corpus-prod.sqlite");
  rmSync(dbPath, { force: true });
  const db = new NodeSqlAdapter(new DatabaseSync(dbPath));

  const schemaSql = readFileSync(resolve(root, "migrations/corpus/0001_corpus_schema.sql"), "utf8");
  await db.exec(schemaSql);

  const corpusVersion = "pd-besant-1922-v1";
  const embeddingVersion = "cf-bge-m3-1024-v1";

  const sourceRecord = {
    id: "SRC-15",
    work_title: "The Bhagavad-Gita (Devanagari Sanskrit & English Translation, 4th ed., 1922)",
    rights_status: "APPROVED_FOR_INGESTION",
    rights_record_url: "https://en.wikisource.org/wiki/Bhagavad-Gita_(Besant_4th)",
    attribution: "Ancient Sanskrit & Trans. Annie Wood Besant, 4th ed., 1922 (Public Domain)",
  };
  await db.run(
    "INSERT INTO sources (id, work_title, rights_status, rights_record_url, attribution, sha256) VALUES (?, ?, ?, ?, ?, ?)",
    [
      sourceRecord.id,
      sourceRecord.work_title,
      sourceRecord.rights_status,
      sourceRecord.rights_record_url,
      sourceRecord.attribution,
      sha256(JSON.stringify(sourceRecord)),
    ]
  );

  // Two numbering-scheme mappings over the same verified 1922 text (ch13-34 = 700 verses; ch13-35 = 701 verses)
  await db.run(
    "INSERT INTO editions (id, source_id, title, author, translator, tradition, published_year, numbering_scheme) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    ["besant-1922-ch13-34", "SRC-15", "The Bhagavad-Gita (Besant 4th ed., 1922 — 700-verse scheme)", "Vyasa", "Annie Wood Besant", null, 1922, "ch13-34"]
  );
  await db.run(
    "INSERT INTO editions (id, source_id, title, author, translator, tradition, published_year, numbering_scheme) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    ["besant-1922-ch13-35", "SRC-15", "The Bhagavad-Gita (Besant 4th ed., 1922 — 701-verse scheme)", "Vyasa", "Annie Wood Besant", null, 1922, "ch13-35"]
  );

  const verseIdByCh34 = new Map<string, string>();
  const vectorChunks: { id: string; passage_id: string; text: string; kind: string; lang: string }[] = [];

  let seq = 1;
  let rowid = 1;
  let passagesCount = 0;

  for (const v of verses) {
    const vid = "BG-" + String(v.chapter).padStart(2, "0") + "-" + String(v.verseNo).padStart(2, "0");
    let variantNote: string | null = null;
    if (v.chapter === 13 && v.verseNo === 1) {
      variantNote = "Present as 13.1 in ch13-35 (701-verse) editions such as Besant 1922; omitted in ch13-34 (700-verse) editions.";
    } else if (v.chapter === 13 && v.verseNo > 1) {
      variantNote = "Numbered 13." + (v.verseNo - 1) + " in ch13-34 (700-verse) editions and 13." + v.verseNo + " in ch13-35 (701-verse) editions.";
    }

    await db.run(
      "INSERT INTO verses (id, chapter, seq, speaker, variant_note) VALUES (?, ?, ?, ?, ?)",
      [vid, v.chapter, seq++, v.speaker, variantNote]
    );

    // ch13-35 mapping (exact Besant 1922 printed number)
    await db.run(
      "INSERT INTO edition_verse_mappings (edition_id, chapter, verse_no, part, verse_id, relation, is_editorial) VALUES (?, ?, ?, '', ?, 'exact', 0)",
      ["besant-1922-ch13-35", v.chapter, v.verseNo, vid]
    );

    // ch13-34 mapping (standard 700-verse scheme)
    if (v.chapter !== 13) {
      await db.run(
        "INSERT INTO edition_verse_mappings (edition_id, chapter, verse_no, part, verse_id, relation, is_editorial) VALUES (?, ?, ?, '', ?, 'exact', 0)",
        ["besant-1922-ch13-34", v.chapter, v.verseNo, vid]
      );
      verseIdByCh34.set(v.chapter + "." + v.verseNo, vid);
    } else if (v.verseNo >= 2) {
      const ch34No = v.verseNo - 1;
      await db.run(
        "INSERT INTO edition_verse_mappings (edition_id, chapter, verse_no, part, verse_id, relation, is_editorial) VALUES (?, ?, ?, '', ?, 'exact', 1)",
        ["besant-1922-ch13-34", 13, ch34No, vid]
      );
      verseIdByCh34.set("13." + ch34No, vid);
    }

    // Sanskrit passage
    const saId = "P-" + vid + "-sa";
    const primaryEdition = v.chapter === 13 && v.verseNo === 1 ? "besant-1922-ch13-35" : "besant-1922-ch13-34";
    await db.run(
      "INSERT INTO passages (id, edition_id, kind, lang, text, text_sha256, reviewed_by) VALUES (?, ?, 'sanskrit', 'sa-Deva', ?, ?, 'wikisource-pd-1922')",
      [saId, primaryEdition, v.sanskrit, sha256(v.sanskrit)]
    );
    await db.run("INSERT INTO passage_verses (passage_id, verse_id) VALUES (?, ?)", [saId, vid]);
    passagesCount++;

    // English translation passage
    const enId = "P-" + vid + "-en";
    await db.run(
      "INSERT INTO passages (id, edition_id, kind, lang, text, text_sha256, reviewed_by) VALUES (?, ?, 'translation', 'en', ?, ?, 'wikisource-pd-1922')",
      [enId, primaryEdition, v.english, sha256(v.english)]
    );
    await db.run("INSERT INTO passage_verses (passage_id, verse_id) VALUES (?, ?)", [enId, vid]);
    passagesCount++;

    // Retrieval chunk (normalised English + chapter.verse ref)
    const chunkId = "chk-" + vid;
    const searchText = normalizeForSearch(v.english + " " + v.sanskrit);
    await db.run(
      "INSERT INTO retrieval_chunks (rowid, id, passage_id, search_text) VALUES (?, ?, ?, ?)",
      [rowid, chunkId, enId, searchText]
    );
    vectorChunks.push({
      id: chunkId,
      passage_id: enId,
      text: "Bhagavad Gita " + v.chapter + "." + v.verseNo + ": " + v.english,
      kind: "translation",
      lang: "en",
    });
    rowid++;
  }

  // Rebuild FTS5 index
  await db.run("INSERT INTO chunks_fts(chunks_fts) VALUES('rebuild')");

  // Load curated EN/HI/Hinglish Knowledge Graph concepts & aliases mapped to real verse IDs
  for (const c of SYNTHETIC_CORPUS.concepts) {
    await db.run(
      "INSERT INTO concepts (id, kind, label_en, label_hi) VALUES (?, ?, ?, ?)",
      [c.id, c.kind, c.label_en, c.label_hi]
    );
    for (const alias of c.aliases) {
      const norm = normalizeForSearch(alias);
      if (norm) {
        await db.run("INSERT OR IGNORE INTO concept_aliases (alias_norm, concept_id) VALUES (?, ?)", [norm, c.id]);
      }
    }
  }

  const conceptVerseRefs: [string, string, number][] = [
    ["concept:karma_yoga", "2.47", 1.0],
    ["concept:karma_yoga", "2.48", 0.9],
    ["concept:karma_yoga", "3.19", 0.9],
    ["concept:karma_yoga", "3.27", 0.85],
    ["concept:karma_yoga", "18.78", 0.75],
    ["concept:krodha", "2.62", 1.0],
    ["concept:krodha", "2.63", 0.95],
    ["concept:krodha", "16.21", 0.85],
    ["concept:self_upliftment", "6.5", 1.0],
    ["concept:self_upliftment", "6.6", 0.95],
    ["concept:self_upliftment", "6.35", 0.85],
    ["concept:bhakti", "12.13", 1.0],
    ["concept:bhakti", "12.14", 0.9],
    ["concept:bhakti", "9.22", 0.85],
    ["concept:bhakti", "18.66", 0.85],
    ["concept:atma", "2.20", 1.0],
    ["concept:atma", "2.16", 0.9],
    ["concept:atma", "15.7", 0.85],
    ["concept:dharma_ethics", "4.7", 0.95],
    ["concept:dharma_ethics", "4.8", 0.9],
    ["concept:dharma_ethics", "4.13", 0.8],
    ["concept:dharma_ethics", "18.47", 0.85],
    ["concept:sanyasa", "18.66", 1.0],
    ["concept:sanyasa", "5.2", 0.9],
    ["concept:sanyasa", "18.2", 0.85],
  ];

  for (const [conceptId, ref, weight] of conceptVerseRefs) {
    const vid = verseIdByCh34.get(ref);
    if (!vid) continue;
    await db.run(
      "INSERT OR IGNORE INTO verse_concept_edges (concept_id, verse_id, weight, evidence_passage_id, reviewed_by) VALUES (?, ?, ?, ?, 'geeta-ai-curated-v1')",
      [conceptId, vid, weight, "P-" + vid + "-en"]
    );
  }

  for (const e of SYNTHETIC_CORPUS.situation_concept_edges) {
    await db.run(
      "INSERT INTO situation_concept_edges (situation_id, concept_id, weight, reviewed_by) VALUES (?, ?, ?, 'geeta-ai-curated-v1')",
      [e.situation_id, e.concept_id, e.weight]
    );
  }

  // Over the texts themselves and not only their number, so a corrected word changes it too.
  const textDigest = sha256(verses.map((v) => [v.chapter, v.verseNo, v.sanskrit, v.english].join("\u0000")).join("\u0001"));
  const manifestSha = sha256(
    JSON.stringify({ corpusVersion, embeddingVersion, versesCount: verses.length, passagesCount, chunksCount: vectorChunks.length, textDigest })
  );

  await db.run(
    "INSERT INTO corpus_meta (id, corpus_version, schema_version, embedding_version, manifest_sha256, built_at) VALUES (1, ?, 1, ?, ?, ?)",
    [corpusVersion, embeddingVersion, manifestSha, new Date().toISOString()]
  );

  // Verify integrity locally
  const repo = new CorpusRepository(db);
  const integrity = await repo.verifyIntegrity();
  if (!integrity.ok) throw new Error("Integrity check failed: " + integrity.reason);
  const problems = [...(await corpusRowProblems(db)), ...(await searchIndexProblems(db))];
  if (problems.length > 0) throw new Error("The built corpus has faults:\n" + problems.join("\n"));

  // Export clean D1 SQL seed statements
  const tables = [
    "corpus_meta", "sources", "editions", "verses", "edition_verse_mappings",
    "passages", "passage_verses", "concepts", "concept_aliases",
    "verse_concept_edges", "situation_concept_edges", "retrieval_chunks",
  ];
  const rawDb = new DatabaseSync(dbPath);
  const sqlStmts: string[] = [];
  for (const t of tables) {
    const rows = rawDb.prepare("SELECT * FROM " + t).all() as Record<string, unknown>[];
    for (const r of rows) {
      const cols = Object.keys(r);
      sqlStmts.push(
        "INSERT OR REPLACE INTO " + t + " (" + cols.join(",") + ") VALUES (" + cols.map((c) => sqlEsc(r[c])).join(",") + ");"
      );
    }
  }
  sqlStmts.push("INSERT INTO chunks_fts(chunks_fts) VALUES('rebuild');");
  rawDb.close();

  writeFileSync(resolve(dataDir, "d1-prod-seed.json"), JSON.stringify(sqlStmts), "utf8");
  // One file for `wrangler d1 execute --file`: tables, rows, then the triggers that refuse any later change.
  const triggers = readFileSync(resolve(root, "migrations/corpus/0002_corpus_readonly_triggers.sql"), "utf8");
  writeFileSync(resolve(dataDir, "corpus-prod.sql"), [schemaSql, ...sqlStmts, triggers].join("\n"), "utf8");
  writeFileSync(resolve(dataDir, "vectorize-chunks.json"), JSON.stringify(vectorChunks), "utf8");

  // Export compact offline PWA browse chapters.json (all 18 chapters, key metadata + Sanskrit + translation)
  const offlineChapters = await repo.listChapters();
  const sampleBrowse = [];
  for (const ch of offlineChapters) {
    const chVerses = await repo.listChapterVerses(ch.chapter);
    // Keep compact offline bundle (~220 KB) with every chapter's verses
    sampleBrowse.push(...chVerses);
  }
  const publicDataDir = resolve(root, "web/public/data");
  mkdirSync(publicDataDir, { recursive: true });
  writeFileSync(
    resolve(publicDataDir, "chapters.json"),
    JSON.stringify({ corpus_version: corpusVersion, verses: sampleBrowse }),
    "utf8"
  );

  db.close();
  console.log(
    JSON.stringify(
      {
        status: "ok",
        corpusVersion,
        embeddingVersion,
        manifestSha,
        versesCount: verses.length,
        passagesCount,
        chunksCount: vectorChunks.length,
        sqlStatements: sqlStmts.length,
        offlineVerses: sampleBrowse.length,
        integrity,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
