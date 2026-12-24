/** Turns a corpus into SQL for one new database: gate, schema, data, index, integrity check, write locks. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { normalise } from "../src/worker/language.ts";

export type Row = (string | number | null)[];
export interface Corpus {
  version: string;
  embeddingVersion: string;
  builtAt: string;
  sources: { id: string; title: string; attribution: string; rightsRecordUrl: string; status: string }[];
  editions: {
    id: string;
    sourceId: string;
    title: string;
    author: string;
    tradition: string | null;
    year: number;
    scheme: string;
  }[];
  verses: Row[];
  mappings: Row[];
  passages: {
    id: string;
    chunkId: string;
    editionId: string;
    kind: string;
    lang: string;
    text: string;
    verseId: string;
    /** "synthetic" for invented text. For a real source, the reference of the review record. */
    reviewedBy: string;
  }[];
  concepts: Row[];
  aliases: Row[];
  verseEdges: Row[];
  situationEdges: Row[];
}

export const SYNTHETIC_REVIEWER = "synthetic";
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export const splitSql = (sql: string) =>
  sql
    .replace(/--.*$/gm, "")
    .split(/;\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);

/** Status of each source in the reviewed registry, which this code only reads. */
export function registry(text = read("docs/CORPUS_SOURCE_REGISTRY.md")): Map<string, string> {
  return new Map(
    [...text.matchAll(/^\| (SRC-\d{2}) \|[^|]*\|[^|]*\| `(\w+)` \|/gm)].map((m) => [m[1] ?? "", m[2] ?? ""]),
  );
}

/**
 * Rights gate. Real sources need approval in the registry; synthetic ones may never mix with them. The reviewer field
 * is checked for contradictions only: a name there is no evidence of a review, and never replaces registry approval.
 */
export function assertPublishable(corpus: Corpus, approved = registry()) {
  const synthetic = corpus.version.startsWith("synthetic-");
  for (const s of corpus.sources) {
    if (s.status !== "APPROVED_FOR_INGESTION") throw new Error(`${s.id} is not approved for ingestion`);
    if (synthetic) {
      if (!s.id.startsWith("SYN-") || s.rightsRecordUrl !== "about:synthetic")
        throw new Error(`${s.id} is not synthetic, so it cannot be in ${corpus.version}`);
    } else if (approved.get(s.id) !== "APPROVED_FOR_INGESTION" || !s.rightsRecordUrl.startsWith("https://"))
      throw new Error(`${s.id} is not approved in the source registry`);
  }
  const known = new Set(corpus.sources.map((s) => s.id));
  const editions = new Set(corpus.editions.map((e) => e.id));
  if (corpus.editions.some((e) => !known.has(e.sourceId)) || corpus.passages.some((p) => !editions.has(p.editionId)))
    throw new Error("a passage has no listed source");
  const reviewers = [
    ...corpus.passages.map((p) => p.reviewedBy),
    ...corpus.verseEdges.map((r) => r[4]),
    ...corpus.situationEdges.map((r) => r[3]),
  ].map((r) => String(r ?? "").trim());
  if (synthetic && reviewers.some((r) => r !== SYNTHETIC_REVIEWER))
    throw new Error("synthetic text cannot name a reviewer");
  if (!synthetic && reviewers.some((r) => !r || r.toLowerCase().startsWith(SYNTHETIC_REVIEWER)))
    throw new Error("a passage or edge has no review record");
}

const literal = (v: string | number | null) =>
  v === null ? "NULL" : typeof v === "number" ? String(v) : `'${v.replaceAll("'", "''")}'`;
function insert(table: string, rows: Row[]) {
  const out: string[] = [];
  for (let i = 0; i < rows.length; i += 50)
    out.push(
      `INSERT INTO ${table} VALUES ${rows
        .slice(i, i + 50)
        .map((r) => `(${r.map(literal).join()})`)
        .join()};`,
    );
  return out;
}

export function publishSql(corpus: Corpus): { sql: string; manifest: string } {
  assertPublishable(corpus);
  const seq = new Map(corpus.verses.map((v) => [v[0], Number(v[2])]));
  // Row IDs in reading order make equal search scores come out in reading order.
  const chunks = [...corpus.passages].sort(
    (a, b) => (seq.get(a.verseId) ?? 0) - (seq.get(b.verseId) ?? 0) || (a.chunkId < b.chunkId ? -1 : 1),
  );
  const data = [
    ...insert(
      "sources",
      corpus.sources.map((s) => [s.id, s.title, s.status, s.rightsRecordUrl, s.attribution, sha(s.id)]),
    ),
    ...insert(
      "editions",
      corpus.editions.map((e) => [e.id, e.sourceId, e.title, e.author, null, e.tradition, e.year, e.scheme]),
    ),
    ...insert("verses", corpus.verses),
    ...insert("edition_verse_mappings", corpus.mappings),
    ...insert(
      "passages",
      corpus.passages.map((p) => [p.id, p.editionId, p.kind, p.lang, p.text, sha(p.text), p.reviewedBy]),
    ),
    ...insert(
      "passage_verses",
      corpus.passages.map((p) => [p.id, p.verseId]),
    ),
    ...insert("concepts", corpus.concepts),
    ...insert("concept_aliases", corpus.aliases),
    ...insert("verse_concept_edges", corpus.verseEdges),
    ...insert("situation_concept_edges", corpus.situationEdges),
    ...insert(
      "retrieval_chunks",
      chunks.map((p, i) => [i + 1, p.chunkId, p.id, normalise(p.text)]),
    ),
  ];
  const manifest = sha(data.join("\n"));
  const sql = [
    read("migrations/corpus/0001_schema.sql"),
    ...data,
    ...insert("corpus_meta", [[1, corpus.version, 1, corpus.embeddingVersion, manifest, corpus.builtAt]]),
    "INSERT INTO chunks_fts(chunks_fts) VALUES('rebuild');",
    // Rank 1 compares the index with its content table; without it a tampered row passes.
    "INSERT INTO chunks_fts(chunks_fts, rank) VALUES('integrity-check', 1);",
    read("migrations/corpus/0002_lock.sql"),
  ].join("\n");
  return { sql, manifest };
}
