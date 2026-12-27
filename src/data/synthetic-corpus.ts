// Geeta AI — Synthetic Fixture Corpus (G2 Local Foundation Only)
// STRICT LICENSING GUARDRAIL (G2_LOCAL_APPROVAL.md, AGENTS.md):
// Every passage below is 100% SYNTHETIC placeholder text authored for local engineering & evaluation.
// Zero real or copyrighted Bhagavad Gita translations or commentaries are included.

import type { NumberingScheme, PassageKind } from "../shared/types.js";

export interface SyntheticSource {
  id: string;
  work_title: string;
  rights_status: "APPROVED_FOR_INGESTION";
  rights_record_url: string;
  attribution: string;
}

export interface SyntheticEdition {
  id: string;
  source_id: string;
  title: string;
  author: string;
  translator: string | null;
  tradition: string | null;
  published_year: number;
  numbering_scheme: NumberingScheme;
}

export interface SyntheticVerse {
  id: string;
  chapter: number;
  seq: number;
  speaker: string;
  variant_note: string | null;
  mappings: {
    edition_id: string;
    chapter: number;
    verse_no: number;
    part?: string;
    relation?: "exact" | "split" | "merged";
  }[];
  passages: {
    id: string;
    edition_id: string;
    kind: PassageKind;
    lang: string;
    text: string;
    reviewed_by: string;
  }[];
}

export interface SyntheticConcept {
  id: string;
  kind: "concept" | "life_situation";
  label_en: string;
  label_hi: string;
  aliases: string[];
}

export interface SyntheticVerseConceptEdge {
  concept_id: string;
  verse_id: string;
  weight: number;
  evidence_passage_id: string;
  reviewed_by: string;
}

export interface SyntheticSituationConceptEdge {
  situation_id: string;
  concept_id: string;
  weight: number;
  reviewed_by: string;
}

export interface SyntheticCorpusDataset {
  corpus_version: string;
  schema_version: number;
  embedding_version: string;
  sources: SyntheticSource[];
  editions: SyntheticEdition[];
  verses: SyntheticVerse[];
  concepts: SyntheticConcept[];
  verse_concept_edges: SyntheticVerseConceptEdge[];
  situation_concept_edges: SyntheticSituationConceptEdge[];
}

export const SYNTHETIC_CORPUS: SyntheticCorpusDataset = {
  corpus_version: "synthetic-v1",
  schema_version: 1,
  embedding_version: "mock-bge-m3-1024-v1",
  sources: [
    {
      id: "SYN-SRC-01",
      work_title: "Synthetic Plain Translation Fixture A (ch13-34)",
      rights_status: "APPROVED_FOR_INGESTION",
      rights_record_url: "synthetic://local-g2-fixture/syn-src-01",
      attribution: "[SYNTHETIC FIXTURE] Synthetic Besant-style Edition (ch13-34)",
    },
    {
      id: "SYN-SRC-02",
      work_title: "Synthetic Plain Translation Fixture B (ch13-35)",
      rights_status: "APPROVED_FOR_INGESTION",
      rights_record_url: "synthetic://local-g2-fixture/syn-src-02",
      attribution: "[SYNTHETIC FIXTURE] Synthetic Telang-style Edition (ch13-35)",
    },
    {
      id: "SYN-SRC-03",
      work_title: "Synthetic Advaita Commentary Fixture",
      rights_status: "APPROVED_FOR_INGESTION",
      rights_record_url: "synthetic://local-g2-fixture/syn-src-03",
      attribution: "[SYNTHETIC FIXTURE] Shankara (Advaita Vedanta), tr. Synthetic Translator A",
    },
    {
      id: "SYN-SRC-04",
      work_title: "Synthetic Vishishtadvaita Commentary Fixture",
      rights_status: "APPROVED_FOR_INGESTION",
      rights_record_url: "synthetic://local-g2-fixture/syn-src-04",
      attribution: "[SYNTHETIC FIXTURE] Ramanuja (Vishishtadvaita), tr. Synthetic Translator B",
    },
    {
      id: "SYN-SRC-05",
      work_title: "Synthetic Dvaita Commentary Fixture",
      rights_status: "APPROVED_FOR_INGESTION",
      rights_record_url: "synthetic://local-g2-fixture/syn-src-05",
      attribution: "[SYNTHETIC FIXTURE] Madhva (Dvaita Vedanta), tr. Synthetic Translator C",
    },
    {
      id: "SYN-SRC-06",
      work_title: "Synthetic Modern Karma-Yoga Commentary Fixture",
      rights_status: "APPROVED_FOR_INGESTION",
      rights_record_url: "synthetic://local-g2-fixture/syn-src-06",
      attribution: "[SYNTHETIC FIXTURE] B. G. Tilak (Modern 19th-20th c. commentator), tr. Synthetic Translator D",
    },
  ],
  editions: [
    {
      id: "synthetic-besant",
      source_id: "SYN-SRC-01",
      title: "Synthetic Plain Edition A (Besant Fixture)",
      author: "Synthetic Compiler A",
      translator: "Synthetic Besant Fixture",
      tradition: null,
      published_year: 2026,
      numbering_scheme: "ch13-34",
    },
    {
      id: "synthetic-telang",
      source_id: "SYN-SRC-02",
      title: "Synthetic Plain Edition B (Telang Fixture)",
      author: "Synthetic Compiler B",
      translator: "Synthetic Telang Fixture",
      tradition: null,
      published_year: 2026,
      numbering_scheme: "ch13-35",
    },
    {
      id: "synthetic-shankara",
      source_id: "SYN-SRC-03",
      title: "Synthetic Advaita Bhashya Fixture",
      author: "Shankara",
      translator: "Synthetic Translator A",
      tradition: "Advaita Vedanta",
      published_year: 2026,
      numbering_scheme: "ch13-34",
    },
    {
      id: "synthetic-ramanuja",
      source_id: "SYN-SRC-04",
      title: "Synthetic Vishishtadvaita Bhashya Fixture",
      author: "Ramanuja",
      translator: "Synthetic Translator B",
      tradition: "Vishishtadvaita",
      published_year: 2026,
      numbering_scheme: "ch13-34",
    },
    {
      id: "synthetic-madhva",
      source_id: "SYN-SRC-05",
      title: "Synthetic Dvaita Bhashya Fixture",
      author: "Madhva",
      translator: "Synthetic Translator C",
      tradition: "Dvaita Vedanta",
      published_year: 2026,
      numbering_scheme: "ch13-34",
    },
    {
      id: "synthetic-tilak",
      source_id: "SYN-SRC-06",
      title: "Synthetic Modern Karma-Yoga Fixture (Tilak)",
      author: "B. G. Tilak",
      translator: "Synthetic Translator D",
      tradition: "Modern Karma-Yoga (19th-20th c.)",
      published_year: 2026,
      numbering_scheme: "ch13-34",
    },
  ],
  verses: [
    {
      id: "V0001",
      chapter: 1,
      seq: 1,
      speaker: "Dhritarashtra",
      variant_note: null,
      mappings: [
        { edition_id: "synthetic-besant", chapter: 1, verse_no: 1 },
        { edition_id: "synthetic-telang", chapter: 1, verse_no: 1 },
      ],
      passages: [
        {
          id: "P0001-sa",
          edition_id: "synthetic-besant",
          kind: "sanskrit",
          lang: "sa-Deva",
          text: "[SYNTHETIC SANSKRIT 1.1] धर्मक्षेत्रे कुरुक्षेत्रे समवेताः (synthetic fixture text).",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0001-latn",
          edition_id: "synthetic-besant",
          kind: "transliteration",
          lang: "sa-Latn",
          text: "[SYNTHETIC TRANSLIT 1.1] dharmakshetre kurukshetre samavetah (synthetic fixture).",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0001-en",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 1.1] Opening inquiry on the field of duty: what did the assembled sides do when gathered for battle?",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    {
      id: "V0063",
      chapter: 2,
      seq: 63,
      speaker: "Krishna",
      variant_note: null,
      mappings: [
        { edition_id: "synthetic-besant", chapter: 2, verse_no: 16 },
        { edition_id: "synthetic-telang", chapter: 2, verse_no: 16 },
        { edition_id: "synthetic-shankara", chapter: 2, verse_no: 16 },
        { edition_id: "synthetic-madhva", chapter: 2, verse_no: 16 },
      ],
      passages: [
        {
          id: "P0063-sa",
          edition_id: "synthetic-besant",
          kind: "sanskrit",
          lang: "sa-Deva",
          text: "[SYNTHETIC SANSKRIT 2.16] नासतो विद्यते भावः (synthetic fixture text).",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0063-en",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 2.16] What is unreal has no enduring existence, and what is real does not cease to be; seers discern the nature of both.",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0063-com-shankara",
          edition_id: "synthetic-shankara",
          kind: "commentary",
          lang: "en",
          text: "[SYNTHETIC ADVAITA 2.16] Shankara reads the enduring real as non-dual consciousness (Atman) and changing appearances as transient.",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0063-com-madhva",
          edition_id: "synthetic-madhva",
          kind: "commentary",
          lang: "en",
          text: "[SYNTHETIC DVAITA 2.16] Madhva distinguishes eternal reality of the Supreme and individual souls from perishable material forms without collapsing them into one.",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    {
      id: "V0067",
      chapter: 2,
      seq: 67,
      speaker: "Krishna",
      variant_note: null,
      mappings: [
        { edition_id: "synthetic-besant", chapter: 2, verse_no: 20 },
        { edition_id: "synthetic-telang", chapter: 2, verse_no: 20 },
        { edition_id: "synthetic-shankara", chapter: 2, verse_no: 20 },
      ],
      passages: [
        {
          id: "P0067-sa",
          edition_id: "synthetic-besant",
          kind: "sanskrit",
          lang: "sa-Deva",
          text: "[SYNTHETIC SANSKRIT 2.20] न जायते म्रियते वा कदाचित् (synthetic fixture text).",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0067-en",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 2.20] The embodied self (Atman) is unborn and does not perish when the physical body ends; philosophical reflection on mortality and death.",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0067-com-shankara",
          edition_id: "synthetic-shankara",
          kind: "commentary",
          lang: "en",
          text: "[SYNTHETIC ADVAITA 2.20] Shankara explains that the self (Atman) is unchanging, non-dual awareness untouched by birth or death.",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    {
      id: "V0094",
      chapter: 2,
      seq: 94,
      speaker: "Krishna",
      variant_note: null,
      mappings: [
        { edition_id: "synthetic-besant", chapter: 2, verse_no: 47 },
        { edition_id: "synthetic-telang", chapter: 2, verse_no: 47 },
        { edition_id: "synthetic-shankara", chapter: 2, verse_no: 47 },
        { edition_id: "synthetic-ramanuja", chapter: 2, verse_no: 47 },
        { edition_id: "synthetic-tilak", chapter: 2, verse_no: 47 },
      ],
      passages: [
        {
          id: "P0094-sa",
          edition_id: "synthetic-besant",
          kind: "sanskrit",
          lang: "sa-Deva",
          text: "[SYNTHETIC SANSKRIT 2.47] कर्मण्येवाधिकारस्ते मा फलेषु कदाचन (synthetic fixture text).",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0094-latn",
          edition_id: "synthetic-besant",
          kind: "transliteration",
          lang: "sa-Latn",
          text: "[SYNTHETIC TRANSLIT 2.47] karmany evadhikaras te ma phaleshu kadachana (synthetic fixture).",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0094-en",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 2.47] Your responsibility is to act with care, not to claim ownership over the outcome or fruit; do not let attachment to results or inaction govern your work. It does not promise guaranteed success.",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0094-hi",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "hi",
          text: "[SYNTHETIC HI 2.47] कर्म करने में ही अधिकार है, फल नहीं मिलता है या फल मिलता है इसकी चिंता में आसक्त न हों।",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0094-com-shankara",
          edition_id: "synthetic-shankara",
          kind: "commentary",
          lang: "en",
          text: "[SYNTHETIC ADVAITA 2.47] Shankara comments that disciplined action without craving for fruit purifies the mind for self-knowledge.",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0094-com-ramanuja",
          edition_id: "synthetic-ramanuja",
          kind: "commentary",
          lang: "en",
          text: "[SYNTHETIC VISHISHTADVAITA 2.47] Ramanuja comments that action performed as devoted service without self-centered attachment to outcomes harmonizes karma and bhakti.",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0094-com-tilak",
          edition_id: "synthetic-tilak",
          kind: "commentary",
          lang: "en",
          text: "[SYNTHETIC MODERN 2.47] B. G. Tilak (a modern 19th-20th century commentator, not an ancient acharya) emphasizes active karma-yoga in civic and daily life.",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    {
      id: "V0109",
      chapter: 2,
      seq: 109,
      speaker: "Krishna",
      variant_note: null,
      mappings: [
        { edition_id: "synthetic-besant", chapter: 2, verse_no: 62 },
        { edition_id: "synthetic-telang", chapter: 2, verse_no: 62 },
      ],
      passages: [
        {
          id: "P0109-sa",
          edition_id: "synthetic-besant",
          kind: "sanskrit",
          lang: "sa-Deva",
          text: "[SYNTHETIC SANSKRIT 2.62] ध्यायतो विषयान्पुंसः सङ्गस्तेषूपजायते (synthetic fixture text).",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0109-en",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 2.62] Dwelling continually on objects breeds attachment; from attachment springs longing, and from obstructed longing arises anger (krodha / gussa).",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0109-hi",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "hi",
          text: "[SYNTHETIC HI 2.62] विषयों का निरंतर चिंतन आसक्ति पैदा करता है, आसक्ति से कामना और बाधा से क्रोध (गुस्सा) उत्पन्न होता है।",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    {
      id: "V0110",
      chapter: 2,
      seq: 110,
      speaker: "Krishna",
      variant_note: null,
      mappings: [
        { edition_id: "synthetic-besant", chapter: 2, verse_no: 63 },
        { edition_id: "synthetic-telang", chapter: 2, verse_no: 63 },
      ],
      passages: [
        {
          id: "P0110-en",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 2.63] From anger (gussa, temper) arises confusion, from confusion loss of steady memory, and from that clouded discernment.",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    {
      id: "V0146",
      chapter: 3,
      seq: 146,
      speaker: "Krishna",
      variant_note: null,
      mappings: [
        { edition_id: "synthetic-besant", chapter: 3, verse_no: 27 },
        { edition_id: "synthetic-telang", chapter: 3, verse_no: 27 },
      ],
      passages: [
        {
          id: "P0146-sa",
          edition_id: "synthetic-besant",
          kind: "sanskrit",
          lang: "sa-Deva",
          text: "[SYNTHETIC SANSKRIT 3.27] प्रकृतेः क्रियमाणानि गुणैः कर्माणि सर्वशः (synthetic fixture text).",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0146-en",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 3.27] Actions unfold through the qualities of nature, while the ego-bound mind mistakes itself as the sole doer.",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0146-hi",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "hi",
          text: "[SYNTHETIC HI 3.27] सभी कर्म प्रकृति के गुणों द्वारा होते हैं, परंतु अहंकार से मोहित व्यक्ति स्वयं को कर्ता मान लेता है।",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    {
      id: "V0169",
      chapter: 4,
      seq: 169,
      speaker: "Krishna",
      variant_note: null,
      mappings: [
        { edition_id: "synthetic-besant", chapter: 4, verse_no: 7 },
        { edition_id: "synthetic-telang", chapter: 4, verse_no: 7 },
        { edition_id: "synthetic-shankara", chapter: 4, verse_no: 7 },
      ],
      passages: [
        {
          id: "P0169-sa",
          edition_id: "synthetic-besant",
          kind: "sanskrit",
          lang: "sa-Deva",
          text: "[SYNTHETIC SANSKRIT 4.7] यदा यदा हि धर्मस्य ग्लानिर्भवति (synthetic fixture text).",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0169-en",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 4.7] Whenever dharma declines and unrighteousness rises, renewal of dharma manifests.",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0169-com-shankara",
          edition_id: "synthetic-shankara",
          kind: "commentary",
          lang: "en",
          text: "[SYNTHETIC ADVAITA 4.7] Shankara explains that manifestation occurs through maya to protect ethical order (dharma) and guide seekers.",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    {
      id: "V0174",
      chapter: 4,
      seq: 174,
      speaker: "Krishna",
      variant_note: null,
      mappings: [
        { edition_id: "synthetic-besant", chapter: 4, verse_no: 12 },
        { edition_id: "synthetic-telang", chapter: 4, verse_no: 12 },
      ],
      passages: [
        {
          id: "P0174-en",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 4.12] Those who seek quick worldly success from rituals worship particular powers; this verse does not contain the popular slogan 'whatever happens, happens for good'.",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    {
      id: "V0175",
      chapter: 4,
      seq: 175,
      speaker: "Krishna",
      variant_note: null,
      mappings: [
        { edition_id: "synthetic-besant", chapter: 4, verse_no: 13 },
        { edition_id: "synthetic-shankara", chapter: 4, verse_no: 13 },
        { edition_id: "synthetic-ramanuja", chapter: 4, verse_no: 13 },
      ],
      passages: [
        {
          id: "P0175-en",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 4.13] Fourfold social vocations (varna) are described in relation to qualities (guna) and action (karma); commentators differ on how birth and aptitude are weighed.",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0175-com-shankara",
          edition_id: "synthetic-shankara",
          kind: "commentary",
          lang: "en",
          text: "[SYNTHETIC ADVAITA 4.13] Shankara notes the division by guna and karma while situating it within traditional social order.",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0175-com-ramanuja",
          edition_id: "synthetic-ramanuja",
          kind: "commentary",
          lang: "en",
          text: "[SYNTHETIC VISHISHTADVAITA 4.13] Ramanuja highlights the distribution of qualities and duties, while modern commentators debate whether varna refers to temperament rather than birth.",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    {
      id: "V0238",
      chapter: 6,
      seq: 238,
      speaker: "Krishna",
      variant_note: null,
      mappings: [
        { edition_id: "synthetic-besant", chapter: 6, verse_no: 5 },
        { edition_id: "synthetic-telang", chapter: 6, verse_no: 5 },
      ],
      passages: [
        {
          id: "P0238-sa",
          edition_id: "synthetic-besant",
          kind: "sanskrit",
          lang: "sa-Deva",
          text: "[SYNTHETIC SANSKRIT 6.5] उद्धरेदात्मनात्मानं नात्मानमवसादयेत् (synthetic fixture text).",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0238-en",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 6.5] Lift yourself by steady self-discipline and do not degrade yourself; the mind can act as a friend or as an obstacle. It encourages inner steadiness and does not forbid asking others for help.",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    {
      id: "V0477",
      chapter: 12,
      seq: 477,
      speaker: "Krishna",
      variant_note: null,
      mappings: [
        { edition_id: "synthetic-besant", chapter: 12, verse_no: 13 },
        { edition_id: "synthetic-telang", chapter: 12, verse_no: 13 },
        { edition_id: "synthetic-ramanuja", chapter: 12, verse_no: 13 },
      ],
      passages: [
        {
          id: "P0477-sa",
          edition_id: "synthetic-besant",
          kind: "sanskrit",
          lang: "sa-Deva",
          text: "[SYNTHETIC SANSKRIT 12.13] अद्वेष्टा सर्वभूतानां मैत्रः करुण एव च (synthetic fixture text).",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0477-en",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 12.13] One who bears no ill-will toward any being, who is friendly and compassionate, free from possessiveness and steady in joy and sorrow, embodies bhakti.",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0477-com-ramanuja",
          edition_id: "synthetic-ramanuja",
          kind: "commentary",
          lang: "en",
          text: "[SYNTHETIC VISHISHTADVAITA 12.13] Ramanuja explains bhakti here as loving devotion expressed through friendliness, compassion, humility, and equanimity toward all beings.",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    // Chapter 13: Demonstrates BOTH ch13-34 (700 verses) and ch13-35 (701 verses) schemes!
    {
      id: "V0485-A",
      chapter: 13,
      seq: 485,
      speaker: "Arjuna",
      variant_note: "Present as 13.1 in ch13-35 (701-verse) editions; omitted in ch13-34 (700-verse) editions.",
      mappings: [
        { edition_id: "synthetic-telang", chapter: 13, verse_no: 1 },
      ],
      passages: [
        {
          id: "P0485A-en",
          edition_id: "synthetic-telang",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 13.1 ch13-35] Arjuna asks to understand prakriti, purusha, the field (kshetra), the knower of the field, knowledge, and what is to be known.",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    {
      id: "V0485",
      chapter: 13,
      seq: 486,
      speaker: "Krishna",
      variant_note: "Numbered 13.1 in ch13-34 editions and 13.2 in ch13-35 editions.",
      mappings: [
        { edition_id: "synthetic-besant", chapter: 13, verse_no: 1 },
        { edition_id: "synthetic-telang", chapter: 13, verse_no: 2 },
      ],
      passages: [
        {
          id: "P0485-en",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 13.1 ch13-34 / 13.2 ch13-35] This body is called the field (kshetra), and one who knows it is called the knower of the field.",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    {
      id: "V0486",
      chapter: 13,
      seq: 487,
      speaker: "Krishna",
      variant_note: "Numbered 13.2 in ch13-34 editions and 13.3 in ch13-35 editions.",
      mappings: [
        { edition_id: "synthetic-besant", chapter: 13, verse_no: 2 },
        { edition_id: "synthetic-telang", chapter: 13, verse_no: 3 },
      ],
      passages: [
        {
          id: "P0486-en",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 13.2 ch13-34 / 13.3 ch13-35] Understand the knower of the field across all fields; knowing both field and knower is true knowledge.",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    {
      id: "V0489",
      chapter: 13,
      seq: 490,
      speaker: "Krishna",
      variant_note: "Numbered 13.5 in ch13-34 editions and 13.6 in ch13-35 editions.",
      mappings: [
        { edition_id: "synthetic-besant", chapter: 13, verse_no: 5 },
        { edition_id: "synthetic-telang", chapter: 13, verse_no: 6 },
      ],
      passages: [
        {
          id: "P0489-en",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 13.5 ch13-34] The elements, ego-sense, intellect, unmanifest nature, senses, and mind constitute the field in summary.",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    {
      id: "V0488",
      chapter: 13,
      seq: 489,
      speaker: "Krishna",
      variant_note: "Numbered 13.4 in ch13-34 editions and 13.5 in ch13-35 editions.",
      mappings: [
        { edition_id: "synthetic-besant", chapter: 13, verse_no: 4 },
        { edition_id: "synthetic-telang", chapter: 13, verse_no: 5 },
      ],
      passages: [
        {
          id: "P0488-en",
          edition_id: "synthetic-telang",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 13.5 ch13-35 / 13.4 ch13-34] Sages have sung of this distinction in many hymns and reasoned aphorisms.",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    {
      id: "V0518",
      chapter: 13,
      seq: 518,
      speaker: "Krishna",
      variant_note: "Final verse of chapter 13: numbered 13.34 in ch13-34 editions and 13.35 in ch13-35 editions.",
      mappings: [
        { edition_id: "synthetic-besant", chapter: 13, verse_no: 34 },
        { edition_id: "synthetic-telang", chapter: 13, verse_no: 35 },
      ],
      passages: [
        {
          id: "P0518-en",
          edition_id: "synthetic-telang",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 13.35 ch13-35 / 13.34 ch13-34] Those who perceive with insight the difference between the field and its knower attain liberation.",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    {
      id: "V0552",
      chapter: 15,
      seq: 552,
      speaker: "Krishna",
      variant_note: null,
      mappings: [
        { edition_id: "synthetic-besant", chapter: 15, verse_no: 7 },
        { edition_id: "synthetic-shankara", chapter: 15, verse_no: 7 },
        { edition_id: "synthetic-ramanuja", chapter: 15, verse_no: 7 },
        { edition_id: "synthetic-madhva", chapter: 15, verse_no: 7 },
      ],
      passages: [
        {
          id: "P0552-en",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 15.7] An eternal portion (amsha) in the living world draws the senses and mind in nature.",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0552-com-shankara",
          edition_id: "synthetic-shankara",
          kind: "commentary",
          lang: "en",
          text: "[SYNTHETIC ADVAITA 15.7] Shankara reads 'amsha' figuratively as reflected non-dual consciousness appearing conditioned by limiting adjuncts.",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0552-com-ramanuja",
          edition_id: "synthetic-ramanuja",
          kind: "commentary",
          lang: "en",
          text: "[SYNTHETIC VISHISHTADVAITA 15.7] Ramanuja reads 'amsha' as a real attribute-mode belonging inseparably to the Supreme.",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0552-com-madhva",
          edition_id: "synthetic-madhva",
          kind: "commentary",
          lang: "en",
          text: "[SYNTHETIC DVAITA 15.7] Madhva reads 'amsha' as a dependent, distinct individual soul eternally different from the Supreme.",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    {
      id: "V0688",
      chapter: 18,
      seq: 688,
      speaker: "Krishna",
      variant_note: null,
      mappings: [
        { edition_id: "synthetic-besant", chapter: 18, verse_no: 66 },
        { edition_id: "synthetic-telang", chapter: 18, verse_no: 66 },
        { edition_id: "synthetic-shankara", chapter: 18, verse_no: 66 },
        { edition_id: "synthetic-ramanuja", chapter: 18, verse_no: 66 },
      ],
      passages: [
        {
          id: "P0688-sa",
          edition_id: "synthetic-besant",
          kind: "sanskrit",
          lang: "sa-Deva",
          text: "[SYNTHETIC SANSKRIT 18.66] सर्वधर्मान्परित्यज्य मामेकं शरणं व्रज (synthetic fixture text).",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0688-en",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 18.66] Setting aside anxious clinging to all competing dharmas, take refuge in the Supreme alone; commentators interpret 'setting aside' differently.",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0688-com-shankara",
          edition_id: "synthetic-shankara",
          kind: "commentary",
          lang: "en",
          text: "[SYNTHETIC ADVAITA 18.66] Shankara interprets this as renouncing the sense of agency and fruit-seeking in karma in favor of non-dual knowledge (jnana).",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0688-com-ramanuja",
          edition_id: "synthetic-ramanuja",
          kind: "commentary",
          lang: "en",
          text: "[SYNTHETIC VISHISHTADVAITA 18.66] Ramanuja interprets this not as abandoning ethical duties, but as surrendering self-centered attachment and relying on grace in bhakti while continuing duty.",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
    {
      id: "V0700",
      chapter: 18,
      seq: 700,
      speaker: "Sanjaya",
      variant_note: "Final verse of chapter 18 and of the Bhagavad Gita (700 in ch13-34, 701 in ch13-35).",
      mappings: [
        { edition_id: "synthetic-besant", chapter: 18, verse_no: 78 },
        { edition_id: "synthetic-telang", chapter: 18, verse_no: 78 },
      ],
      passages: [
        {
          id: "P0700-sa",
          edition_id: "synthetic-besant",
          kind: "sanskrit",
          lang: "sa-Deva",
          text: "[SYNTHETIC SANSKRIT 18.78] यत्र योगेश्वरः कृष्णो यत्र पार्थो धनुर्धरः (synthetic fixture text).",
          reviewed_by: "synthetic-fixture",
        },
        {
          id: "P0700-en",
          edition_id: "synthetic-besant",
          kind: "translation",
          lang: "en",
          text: "[SYNTHETIC 18.78] Where wisdom in yoga and committed action stand together, there dwell steadiness, prosperity, and ethical clarity.",
          reviewed_by: "synthetic-fixture",
        },
      ],
    },
  ],
  concepts: [
    {
      id: "concept:karma_yoga",
      kind: "concept",
      label_en: "Karma Yoga (Action without attachment to results)",
      label_hi: "कर्मयोग (फल की आसक्ति बिना कर्म)",
      aliases: [
        "karma", "duty", "work", "outcome", "outcomes", "result", "results", "fruit",
        "phal", "फल", "कर्म", "कर्मयोग", "kaam", "effort", "action", "inaction",
      ],
    },
    {
      id: "concept:krodha",
      kind: "concept",
      label_en: "Anger, Attachment & Equanimity",
      label_hi: "क्रोध, आसक्ति और समत्व",
      aliases: [
        "anger", "temper", "bitter", "gussa", "krodh", "krodha", "गुस्सा", "क्रोध",
        "regret", "irritated", "frustrated", "control",
      ],
    },
    {
      id: "concept:self_upliftment",
      kind: "concept",
      label_en: "Self-Discipline & Steady Mind",
      label_hi: "आत्म-संयम और स्थिर मन",
      aliases: [
        "discipline", "steady", "mind", "focus", "unprepared", "overwhelmed",
        "low", "breakup", "sad", "dukh", "chinta", "stress", "anxious", "help",
      ],
    },
    {
      id: "concept:bhakti",
      kind: "concept",
      label_en: "Bhakti (Devotion, Compassion & Friendliness)",
      label_hi: "भक्ति (करुणा और मैत्री)",
      aliases: [
        "bhakti", "devotion", "भक्ति", "compassion", "friendliness", "vishishtadvaita",
        "kindness", "equanimity",
      ],
    },
    {
      id: "concept:atma",
      kind: "concept",
      label_en: "Atman (The Self & Perspectives on Reality)",
      label_hi: "आत्मा (स्वयं और वेदांत दृष्टिकोण)",
      aliases: [
        "atma", "atman", "self", "soul", "आत्मा", "advaita", "dvaita", "अद्वैत", "द्वैत",
        "death", "mortality", "eternal", "vedanta",
      ],
    },
    {
      id: "concept:dharma_ethics",
      kind: "concept",
      label_en: "Dharma & Ethical Discernment",
      label_hi: "धर्म और नैतिक विवेक",
      aliases: [
        "dharma", "धर्म", "ethics", "ethical", "honesty", "truth", "report", "colleague",
        "falsify", "caste", "varna", "dilemma", "fairness",
      ],
    },
    {
      id: "concept:sanyasa",
      kind: "concept",
      label_en: "Renunciation, Knowledge & Surrender",
      label_hi: "संन्यास, ज्ञानयोग और शरणागति",
      aliases: [
        "sanyas", "sanyasa", "renunciation", "surrender", "jnana", "ज्ञानयोग", "knowledge",
        "duties", "sharanagati",
      ],
    },
    {
      id: "situation:exam_career",
      kind: "life_situation",
      label_en: "Exam & Career Pressure",
      label_hi: "परीक्षा और करियर का दबाव",
      aliases: ["exam", "exams", "board", "career", "job", "interview", "marks", "study", "pariksha"],
    },
    {
      id: "situation:comparison",
      kind: "life_situation",
      label_en: "Comparison & Envy",
      label_hi: "तुलना और ईर्ष्या",
      aliases: ["comparing", "comparison", "friends", "jealous", "envy", "tulna"],
    },
    {
      id: "situation:family_anger",
      kind: "life_situation",
      label_en: "Losing Temper with Family",
      label_hi: "परिवार में गुस्सा और पछतावा",
      aliases: ["parents", "family", "shouting", "fight", "jhagda", "झगड़ा"],
    },
  ],
  verse_concept_edges: [
    { concept_id: "concept:karma_yoga", verse_id: "V0094", weight: 1.0, evidence_passage_id: "P0094-en", reviewed_by: "synthetic-fixture" },
    { concept_id: "concept:karma_yoga", verse_id: "V0146", weight: 0.8, evidence_passage_id: "P0146-en", reviewed_by: "synthetic-fixture" },
    { concept_id: "concept:karma_yoga", verse_id: "V0700", weight: 0.7, evidence_passage_id: "P0700-en", reviewed_by: "synthetic-fixture" },
    { concept_id: "concept:krodha", verse_id: "V0109", weight: 1.0, evidence_passage_id: "P0109-en", reviewed_by: "synthetic-fixture" },
    { concept_id: "concept:krodha", verse_id: "V0110", weight: 0.9, evidence_passage_id: "P0110-en", reviewed_by: "synthetic-fixture" },
    { concept_id: "concept:self_upliftment", verse_id: "V0238", weight: 1.0, evidence_passage_id: "P0238-en", reviewed_by: "synthetic-fixture" },
    { concept_id: "concept:self_upliftment", verse_id: "V0094", weight: 0.75, evidence_passage_id: "P0094-en", reviewed_by: "synthetic-fixture" },
    { concept_id: "concept:bhakti", verse_id: "V0477", weight: 1.0, evidence_passage_id: "P0477-en", reviewed_by: "synthetic-fixture" },
    { concept_id: "concept:bhakti", verse_id: "V0688", weight: 0.8, evidence_passage_id: "P0688-en", reviewed_by: "synthetic-fixture" },
    { concept_id: "concept:atma", verse_id: "V0067", weight: 1.0, evidence_passage_id: "P0067-en", reviewed_by: "synthetic-fixture" },
    { concept_id: "concept:atma", verse_id: "V0063", weight: 0.9, evidence_passage_id: "P0063-en", reviewed_by: "synthetic-fixture" },
    { concept_id: "concept:atma", verse_id: "V0552", weight: 0.85, evidence_passage_id: "P0552-en", reviewed_by: "synthetic-fixture" },
    { concept_id: "concept:dharma_ethics", verse_id: "V0169", weight: 0.9, evidence_passage_id: "P0169-en", reviewed_by: "synthetic-fixture" },
    { concept_id: "concept:dharma_ethics", verse_id: "V0175", weight: 0.8, evidence_passage_id: "P0175-en", reviewed_by: "synthetic-fixture" },
    { concept_id: "concept:dharma_ethics", verse_id: "V0094", weight: 0.75, evidence_passage_id: "P0094-en", reviewed_by: "synthetic-fixture" },
    { concept_id: "concept:sanyasa", verse_id: "V0688", weight: 1.0, evidence_passage_id: "P0688-en", reviewed_by: "synthetic-fixture" },
    { concept_id: "concept:sanyasa", verse_id: "V0094", weight: 0.85, evidence_passage_id: "P0094-en", reviewed_by: "synthetic-fixture" },
  ],
  situation_concept_edges: [
    { situation_id: "situation:exam_career", concept_id: "concept:karma_yoga", weight: 0.95, reviewed_by: "synthetic-fixture" },
    { situation_id: "situation:exam_career", concept_id: "concept:self_upliftment", weight: 0.85, reviewed_by: "synthetic-fixture" },
    { situation_id: "situation:comparison", concept_id: "concept:self_upliftment", weight: 0.9, reviewed_by: "synthetic-fixture" },
    { situation_id: "situation:comparison", concept_id: "concept:bhakti", weight: 0.8, reviewed_by: "synthetic-fixture" },
    { situation_id: "situation:family_anger", concept_id: "concept:krodha", weight: 0.95, reviewed_by: "synthetic-fixture" },
    { situation_id: "situation:family_anger", concept_id: "concept:bhakti", weight: 0.7, reviewed_by: "synthetic-fixture" },
  ],
};
