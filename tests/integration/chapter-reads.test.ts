import { describe, expect, it } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { NodeSqlAdapter } from "../../src/data/sqlite-adapter.js";
import { buildCorpusDatabase } from "../../src/data/corpus-builder.js";
import { CorpusRepository } from "../../src/data/corpus-repo.js";
import { buildPublicCorpus } from "../helpers/public-corpus.js";

async function sameAsOneByOne(corpus: CorpusRepository): Promise<number> {
  let seen = 0;
  for (const { chapter } of await corpus.listChapters()) {
    for (const v of await corpus.listChapterVerses(chapter)) {
      expect(v).toEqual(await corpus.loadBundle(v.verse_id));
      seen++;
    }
  }
  return seen;
}

describe("a chapter is read in one go", () => {
  it("gives the same cards as reading each verse alone", async () => {
    expect(await sameAsOneByOne(await buildPublicCorpus())).toBe(701);
    const db = new NodeSqlAdapter(new DatabaseSync(":memory:"));
    await buildCorpusDatabase(db);
    expect(await sameAsOneByOne(new CorpusRepository(db))).toBeGreaterThan(0);
  });

  it("needs three reads, however long the chapter is", async () => {
    const db = new NodeSqlAdapter(new DatabaseSync(":memory:"));
    await buildCorpusDatabase(db);
    let reads = 0;
    const all = db.all.bind(db);
    db.all = ((...args: Parameters<typeof all>) => (reads++, all(...args))) as typeof db.all;
    db.first = () => { throw new Error("one read per verse is back"); };
    await new CorpusRepository(db).listChapterVerses(2);
    expect(reads).toBe(3);
  });
});
