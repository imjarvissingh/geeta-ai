/**
 * SYNTHETIC CORPUS. Invented sentences written for this project, generated from a fixed seed. No verse, translation or
 * commentary from any source is present, and the sentences describe nothing in the real text. Verse counts follow the
 * two numbering schemes in docs/DATA_MODEL.md so that references can be tested.
 */
import { type Corpus, type Row, SYNTHETIC_REVIEWER } from "./publish.ts";

const CHAPTERS = [47, 72, 43, 42, 29, 47, 30, 28, 34, 42, 55, 20, 34, 27, 20, 24, 28, 78]; // ch13-34, 700 in total

const EDITIONS = [
  { id: "syn-alpha", title: "Synthetic Edition Alpha", scheme: "ch13-34", kind: "translation", lang: "en" },
  { id: "syn-beta", title: "Synthetic Edition Beta", scheme: "ch13-35", kind: "translation", lang: "en" },
  { id: "syn-hindi", title: "Synthetic Hindi Edition", scheme: "ch13-34", kind: "translation", lang: "hi" },
  { id: "syn-source", title: "Synthetic Source Text", scheme: "ch13-35", kind: "sanskrit", lang: "sa-Deva" },
  { id: "syn-notes", title: "Synthetic Notes", scheme: "ch13-34", kind: "commentary", lang: "en" },
] as const;

const EN = {
  who: ["a gardener", "a weaver", "a student", "a boat builder", "a teacher", "a traveller", "a musician", "a baker"],
  feels: ["anger", "fear", "grief", "doubt", "envy", "calm", "hope", "pride", "worry", "joy"],
  about: [
    "an exam",
    "a lost job",
    "a quarrel at work",
    "a sick parent",
    "a broken promise",
    "an empty house",
    "a debt",
  ],
  does: [
    "waters the seeds",
    "mends the net",
    "walks to the river",
    "lights a lamp",
    "counts ten breaths",
    "asks a friend",
  ],
  end: [
    "and does not hurry",
    "and never looks back",
    "and rests at dusk",
    "without asking for praise",
    "and begins again",
  ],
};
const HI = {
  who: ["एक माली", "एक बुनकर", "एक विद्यार्थी", "एक नाविक", "एक शिक्षक", "एक यात्री"],
  feels: ["क्रोध", "डर", "शोक", "संदेह", "आशा", "शांति", "चिंता"],
  about: ["परीक्षा", "नौकरी", "झगड़े", "वादे", "घर"],
  does: ["बीज को पानी देता है", "दीपक जलाता है", "नदी तक चलता है", "मित्र से पूछता है"],
  end: ["और जल्दी नहीं करता", "और फिर शुरू करता है", "और फल मिलता है", "और फल नहीं मिलता है"],
};
const CONCEPTS: [id: string, label: string, hindi: string, aliases: string[]][] = [
  ["K-anger", "Anger", "क्रोध", ["anger", "angry", "gussa", "krodh", "गुस्सा", "क्रोध"]],
  ["K-fear", "Fear", "डर", ["fear", "afraid", "scared", "dar", "डर"]],
  ["K-grief", "Grief", "शोक", ["grief", "loss", "shok", "dukh", "शोक", "दुख"]],
  ["K-doubt", "Doubt", "संदेह", ["doubt", "confused", "sandeh", "संदेह"]],
  ["K-calm", "Calm", "शांति", ["calm", "peace", "shanti", "शांति"]],
];
const SITUATIONS: [id: string, label: string, aliases: string[], concepts: string[]][] = [
  ["L-exam", "Exam pressure", ["exam", "exams", "pariksha", "परीक्षा"], ["K-fear", "K-doubt"]],
  ["L-work", "Trouble at work", ["work", "job", "boss", "naukri", "नौकरी"], ["K-anger", "K-fear"]],
];

const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pad = (n: number) => String(n).padStart(4, "0");

export function syntheticCorpus(version = "synthetic-1", seed = 20261224): Corpus {
  const random = rng(seed);
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(random() * xs.length)] as T;
  const english = () =>
    `${pick(EN.who)} feels ${pick(EN.feels)} about ${pick(EN.about)}, ${pick(EN.does)} ${pick(EN.end)}`;
  const hindi = () =>
    `${pick(HI.who)} ${pick(HI.about)} को लेकर ${pick(HI.feels)} में है, ${pick(HI.does)} ${pick(HI.end)}`;
  const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  const verses = CHAPTERS.flatMap((length, c) => {
    const extra = c === 12 ? 1 : 0;
    return Array.from({ length: length + extra }, (_, i) => ({
      chapter: c + 1,
      "ch13-34": extra && i === 0 ? null : i + 1 - extra,
      "ch13-35": i + 1,
    }));
  }).map((v, i) => ({ ...v, seq: i + 1, id: `V${pad(i + 1)}` }));

  const sources = EDITIONS.map((e) => ({
    id: `SYN-${e.id.slice(4)}`,
    title: e.title,
    attribution: `${e.title} (invented for testing)`,
  }));
  const mappings: Row[] = [];
  const passages: Corpus["passages"] = [];
  for (const v of verses)
    for (const e of EDITIONS) {
      const n = v[e.scheme];
      if (n === null) continue;
      mappings.push([e.id, v.chapter, n, "", v.id, "exact", 0]);
      const text =
        e.kind === "sanskrit"
          ? `कृत्रिम पंक्ति ${v.seq}। यह श्लोक नहीं है।`
          : e.lang === "hi"
            ? `कृत्रिम नमूना। ${hindi()}।`
            : e.kind === "commentary"
              ? `Synthetic note. ${upper(english())}. ${upper(english())}.`
              : `Synthetic sample. ${upper(english())}.`;
      const id = `${e.id}-${pad(v.seq)}`;
      passages.push({
        id: `P-${id}`,
        chunkId: `C-${id}`,
        editionId: e.id,
        kind: e.kind,
        lang: e.lang,
        text,
        verseId: v.id,
        reviewedBy: SYNTHETIC_REVIEWER,
      });
    }

  const byAlias = (word: string, list: string[]) => list.map((a): Row => [a.normalize("NFC"), word]);
  const edges = CONCEPTS.flatMap(([id, , , aliases]) =>
    passages
      .filter((p) => p.editionId === "syn-alpha" && p.text.includes(` ${aliases[0]} `))
      .slice(0, 12)
      .map((p, i): Row => [id, p.verseId, (12 - i) / 12, p.id, SYNTHETIC_REVIEWER]),
  );
  return {
    version,
    embeddingVersion: "mock-embedding-1",
    builtAt: "2026-12-24T00:00:00Z",
    sources: sources.map((s) => ({ ...s, rightsRecordUrl: "about:synthetic", status: "APPROVED_FOR_INGESTION" })),
    editions: EDITIONS.map((e, i) => ({
      id: e.id,
      sourceId: `SYN-${e.id.slice(4)}`,
      title: e.title,
      author: `Invented Author ${i + 1}`,
      tradition: e.kind === "commentary" ? "other" : null,
      year: 2026,
      scheme: e.scheme,
    })),
    verses: verses.map((v) => [v.id, v.chapter, v.seq, null, null]),
    mappings,
    passages,
    concepts: [
      ...CONCEPTS.map(([id, en, hi]): Row => [id, "concept", en, hi]),
      ...SITUATIONS.map(([id, en]): Row => [id, "life_situation", en, null]),
    ],
    aliases: [
      ...CONCEPTS.flatMap(([id, , , a]) => byAlias(id, a)),
      ...SITUATIONS.flatMap(([id, , a]) => byAlias(id, a)),
    ],
    verseEdges: edges,
    situationEdges: SITUATIONS.flatMap(([id, , , c]) => c.map((k): Row => [id, k, 0.8, SYNTHETIC_REVIEWER])),
  };
}
