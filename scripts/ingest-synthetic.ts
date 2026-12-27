// Geeta AI — Synthetic Corpus Ingestion & Offline Static Export Script
// Builds local SQLite corpus DB, enforces license/rights_status checks, verifies FTS5 integrity,
// adds read-only triggers, and exports static offline chapter JSON for the PWA.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { NodeSqlAdapter } from "../src/data/sqlite-adapter.js";
import { buildCorpusDatabase, initOperationsDatabase } from "../src/data/corpus-builder.js";
import { CorpusRepository } from "../src/data/corpus-repo.js";

async function main(): Promise<void> {
  const root = process.cwd();
  const dataDir = resolve(root, ".local-data");
  mkdirSync(dataDir, { recursive: true });

  const corpusPath = resolve(dataDir, "corpus.sqlite");
  const opsPath = resolve(dataDir, "ops.sqlite");

  // Rebuild corpus cleanly (immutable per version per DATA_MODEL.md)
  rmSync(corpusPath, { force: true });
  const corpusDb = new NodeSqlAdapter(new DatabaseSync(corpusPath));
  const summary = await buildCorpusDatabase(corpusDb, undefined, {
    applyReadOnlyTriggers: true,
    migrationsRoot: root,
  });

  const repo = new CorpusRepository(corpusDb);
  const integrity = await repo.verifyIntegrity();
  if (!integrity.ok) {
    throw new Error(`Corpus integrity check failed: ${integrity.reason}`);
  }

  // Export static offline browse JSON for the PWA service worker
  const publicDataDir = resolve(root, "web/public/data");
  mkdirSync(publicDataDir, { recursive: true });
  const chapters = await repo.listChapters();
  const allVerses = [];
  for (const ch of chapters) {
    const vs = await repo.listChapterVerses(ch.chapter);
    allVerses.push(...vs);
  }
  writeFileSync(
    resolve(publicDataDir, "chapters.json"),
    JSON.stringify({ corpus_version: summary.corpus_version, verses: allVerses }, null, 2) + "\n",
    "utf8"
  );
  corpusDb.close();

  // Ensure ops DB exists with schema
  const opsDb = new NodeSqlAdapter(new DatabaseSync(opsPath));
  await initOperationsDatabase(opsDb, root);
  opsDb.close();

  console.log(
    JSON.stringify(
      {
        status: "ok",
        corpusPath,
        opsPath,
        ...summary,
        integrity,
        offlineBrowseVerses: allVerses.length,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error("Ingestion failed:", err);
  process.exit(1);
});
