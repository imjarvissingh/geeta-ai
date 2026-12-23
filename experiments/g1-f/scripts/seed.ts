// DISPOSABLE G1-F experiment code. Deterministic synthetic corpus. Contains no scripture, translation or commentary.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { LEDGER_SQL } from "../src/budget.ts";

export const SEED = 20261224;
export const CHAPTERS = [47, 72, 43, 42, 29, 47, 30, 28, 34, 42, 55, 20, 34, 27, 20, 24, 28, 78]; // ch13-34 lengths, 700 in total
const ROOT = new URL("..", import.meta.url);
export const TMP = new URL(".tmp/", ROOT);

/** The published contract, read from the G1 document so the test cannot drift from it. */
export function publishedSchema() {
  const doc = readFileSync(new URL("../../docs/DATA_MODEL.md", ROOT), "utf8");
  const blocks = [...doc.matchAll(/```sql\n([\s\S]*?)```/g)].map((m) => m[1] as string);
  const corpus = blocks.find((b) => b.includes("CREATE TABLE corpus_meta"));
  const ops = blocks.find((b) => b.includes("CREATE TABLE budget_counters"));
  if (!corpus || !ops) throw new Error("schema blocks not found");
  return { corpus, ops };
}

const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const q = (v: string | number | null) =>
  v === null ? "NULL" : typeof v === "number" ? String(v) : `'${v.replaceAll("'", "''")}'`;

const FUNCTION =
  "the of and to a in is that he be not who with his it by one this all him for are but from no or as which when".split(
    " ",
  );
export const CONTENT = (
  "anger work fear duty mind peace friend family action result desire grief courage doubt attachment calm effort " +
  "teacher student path knowledge sorrow joy choice habit envy pride patience honesty failure success rest hope loss parents exam " +
  "career money health body breath silence speech food sleep home city river tree lamp wind field seed boat road bridge"
).split(" ");
const SA = "क ख ग घ च ज त द न प ब म य र ल व स ह".split(" ");
const VOWEL = ["", "ा", "ि", "ी", "ु", "े", "ो", "ं", "्य"];

export interface Row {
  id: string;
  seq: number;
  chapter: number;
  n34: number | null;
  n35: number;
}
export function verses(): Row[] {
  const out: Row[] = [];
  CHAPTERS.forEach((len, c) => {
    const chapter = c + 1;
    const total = chapter === 13 ? len + 1 : len;
    for (let n = 1; n <= total; n++) {
      const seq = out.length + 1;
      out.push({
        id: `V${String(seq).padStart(4, "0")}`,
        seq,
        chapter,
        n34: chapter === 13 ? (n === 1 ? null : n - 1) : n,
        n35: n,
      });
    }
  });
  return out;
}

export const EDITIONS = [
  ["ed-com-1", "ch13-34", "commentary", "en", "advaita"],
  ["ed-en-1", "ch13-34", "translation", "en", null],
  ["ed-en-2", "ch13-35", "translation", "en", null],
  ["ed-sa-1", "ch13-35", "sanskrit", "sa-Deva", null],
  ["ed-tr-1", "ch13-35", "transliteration", "sa-Latn", null],
] as const;

/** Fixture words for FEA-03, placed on known verses. */
const PLANT: Record<string, string> = {
  "ed-sa-1:10": "कुरु",
  "ed-sa-1:11": "करु",
  "ed-tr-1:12": "karmaṇy",
  "ed-sa-1:13": "ज़मीन",
  "ed-sa-1:14": "हिन्दी",
};

export function build(version: "c1" | "c2") {
  const r = rng(SEED + (version === "c1" ? 0 : 1));
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)] as T;
  const zipf = <T>(xs: readonly T[]) => xs[Math.min(xs.length - 1, Math.floor(xs.length ** r() - 1))] as T;
  const english = (n: number) =>
    Array.from({ length: n }, () => (r() < 0.55 ? zipf(FUNCTION) : pick(CONTENT))).join(" ");
  const deva = (n: number) =>
    Array.from({ length: n }, () =>
      Array.from({ length: 3 + Math.floor(r() * 3) }, () => pick(SA) + pick(VOWEL)).join(""),
    ).join(" ");
  const latin = (n: number) =>
    Array.from({ length: n }, () =>
      Array.from({ length: 3 }, () => pick(["ka", "ma", "ta", "ṇa", "śa", "yā", "ro", "vi", "sū"])).join(""),
    ).join(" ");

  const tables: Record<string, (string | number | null)[][]> = {
    sources: [],
    editions: [],
    verses: [],
    edition_verse_mappings: [],
    passages: [],
    passage_verses: [],
    concepts: [],
    concept_aliases: [],
    verse_concept_edges: [],
    situation_concept_edges: [],
    retrieval_chunks: [],
  };
  const add = (t: string, ...row: (string | number | null)[]) => tables[t]?.push(row);
  const vs = verses();
  EDITIONS.forEach(([id, scheme, , , tradition], i) => {
    const src = `SRC-9${i}`;
    add(
      "sources",
      src,
      `Synthetic work ${i}`,
      "APPROVED_FOR_INGESTION",
      "about:synthetic",
      `Synthetic Author ${i}`,
      sha(src),
    );
    add("editions", id, src, `Synthetic edition ${i}`, `Synthetic Author ${i}`, null, tradition, 1900 + i, scheme);
  });
  for (const v of vs) add("verses", v.id, v.chapter, v.seq, null, null);
  let row = 0;
  for (const [ed, scheme, kind, lang] of EDITIONS)
    for (const v of vs) {
      const n = scheme === "ch13-34" ? v.n34 : v.n35;
      if (n === null) continue;
      add("edition_verse_mappings", ed, v.chapter, n, "", v.id, "exact", 0);
      const body =
        kind === "sanskrit"
          ? deva(12)
          : kind === "transliteration"
            ? latin(12)
            : english(kind === "commentary" ? 110 : 38);
      const plant = PLANT[`${ed}:${v.seq}`];
      const text = `${body}${plant ? ` ${plant}` : ""} ${version}marker`;
      const pid = `P-${ed}-${v.seq}`;
      add("passages", pid, ed, kind, lang, text, sha(text), "synthetic");
      add("passage_verses", pid, v.id);
      add("retrieval_chunks", ++row, `C-${ed}-${v.seq}`, pid, text.normalize("NFC").toLowerCase());
    }
  for (let i = 0; i < 60; i++) {
    const kind = i < 45 ? "concept" : "life_situation";
    add("concepts", `K${i}`, kind, `Synthetic ${kind} ${i}`, null);
    const names = new Set([CONTENT[i % CONTENT.length] as string]);
    while (names.size < 10) names.add(`alias${i}x${names.size}`);
    for (const a of names) add("concept_aliases", a, `K${i}`);
    if (i >= 45)
      for (let k = 0; k < 10; k++)
        add("situation_concept_edges", `K${i}`, `K${(i * 7 + k * 4) % 45}`, 0.5, "synthetic");
  }
  for (let i = 0; i < 600; i++) {
    const v = vs[(i * 37) % 700 === 0 ? 1 : (i * 37) % 700] as Row;
    add(
      "verse_concept_edges",
      `K${i % 45}`,
      v.id,
      Math.round((0.3 + r() * 0.7) * 100) / 100,
      `P-ed-en-2-${v.seq}`,
      "synthetic",
    );
  }
  const data = Object.entries(tables)
    .flatMap(([t, rows]) =>
      Array.from(
        { length: Math.ceil(rows.length / 40) },
        (_, i) =>
          `INSERT OR IGNORE INTO ${t} VALUES ${rows
            .slice(i * 40, i * 40 + 40)
            .map((x) => `(${x.map(q).join()})`)
            .join()};`,
      ),
    )
    .join("\n");
  const hash = sha(data);
  const meta = `INSERT INTO corpus_meta VALUES (1,'${version}',1,'mock-embedding-1','${hash}','2026-12-24T00:00:00Z');`;
  const fts =
    "INSERT INTO chunks_fts(chunks_fts) VALUES('rebuild');\nINSERT INTO chunks_fts(chunks_fts) VALUES('integrity-check');";
  return {
    sql: `${publishedSchema().corpus}\n${data}\n${meta}\n${fts}\n`,
    hash,
    counts: Object.fromEntries(Object.entries(tables).map(([k, v]) => [k, v.length])),
    tables,
  };
}

if (process.argv[1]?.endsWith("seed.ts")) {
  mkdirSync(TMP, { recursive: true });
  const c1 = build("c1");
  const again = build("c1");
  if (c1.hash !== again.hash) throw new Error("seed is not reproducible");
  writeFileSync(new URL("corpus.sql", TMP), c1.sql);
  writeFileSync(new URL("corpus-next.sql", TMP), build("c2").sql);
  writeFileSync(new URL("ops.sql", TMP), `${publishedSchema().ops}\n${LEDGER_SQL}\n`);
  const browse = new URL("public/browse/", ROOT);
  mkdirSync(browse, { recursive: true });
  const vs = verses().filter((v) => v.chapter === 1);
  const text = new Map(c1.tables.passages?.map((p) => [p[0], p[4]]));
  writeFileSync(
    new URL("1.json", browse),
    JSON.stringify({
      corpus_version: "c1",
      verses: vs.map((v) => ({ ref: `1.${v.n34}`, text: text.get(`P-ed-en-1-${v.seq}`) })),
    }),
  );
  console.log(JSON.stringify({ seed: SEED, manifest: c1.hash, bytes: c1.sql.length, counts: c1.counts }));
}
