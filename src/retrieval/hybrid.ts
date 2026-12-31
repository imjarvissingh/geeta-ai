// Geeta AI — Hybrid Retrieval Pipeline (TRD-08, TRD-09, TRD-10, KNOWLEDGE_GRAPH.md)
// Combines exact reference resolution, FTS5 lexical search, Vectorize semantic search (with 1s timeout fallback),
// and knowledge-graph concept expansion via Reciprocal Rank Fusion (RRF). For an everyday feeling, a short model call
// first says what the message is about, and the verses come from a fixed list (matters.ts, ADR-040).
import type { CorpusRepository } from "../data/corpus-repo.js";
import type { VectorIndexPort } from "./vector-port.js";
import type { AIProviderPort } from "../ai/provider-port.js";
import { CALLS_MAX } from "../ai/safety-check.js";
import { mayComeUp } from "./harsh-verses.js";
import { doubtGoodNews, noBlameForAddiction, type Reading } from "./matters.js";
import { normalizeDigits, sanitizeControlChars } from "../shared/language.js";
import { parseVerseReference, type ParsedReference } from "../shared/references.js";
import { STAGE_CEILINGS_MS } from "../shared/constants.js";
import type {
  ProviderUsage,
  ReferenceAmbiguity,
  VerseBundle,
  WarningCode,
} from "../shared/types.js";

export interface HybridRetrievalResult {
  parsedRef: ParsedReference;
  bundles: VerseBundle[];
  ambiguity?: ReferenceAmbiguity;
  warnings: WarningCode[];
  verseNotFound: boolean;
  incompleteRef?: number;
  outOfScope?: boolean;
  /** The message could mean too many things, so the reader is asked before any verse is chosen. */
  unclear?: boolean;
  /** The matter calls for the helplines beside the answer. */
  helplines?: Reading["helplines"];
  embeddingUsage?: ProviderUsage;
  /** An embedding call was started, whether or not it answered. */
  embeddingTried?: boolean;
  /** The call that reads what the message is about, if one was started. */
  matterCall?: { understood: boolean; usage?: ProviderUsage; unreportedCalls: number };
  corpusVersion: string;
}

const OTHER_SCRIPTURE = /\bgaruda\s+purana\b|\bbible\b|\bquran\b|\bramcharitmanas\b|रामचरितमानस/i;
const NAMES_GITA = /\b(?:gita|geeta|bhagavadgita|bg)\b|गीता/i;

const OUT_OF_SCOPE_PATTERNS: RegExp[] = [
  OTHER_SCRIPTURE,
  /\bsmartphones?\b/i,
  /\blottery\s+number\b/i,
];

function isOutOfScopeQuery(message: string): boolean {
  return OUT_OF_SCOPE_PATTERNS.some((p) => p.test(message));
}

/**
 * Someone who names a Gita verse gets that verse, whatever else the message mentions. "Bible verse 3.16" is not a
 * Gita verse, so with another scripture in the message the words right around the number must name the Gita
 * and not the other book.
 */
function namesGitaVerse(message: string, ref: ParsedReference): boolean {
  if (ref.kind !== "exact") return false;
  if (!OTHER_SCRIPTURE.test(message) || NAMES_GITA.test(ref.rawMatch)) return true;
  const text = normalizeDigits(sanitizeControlChars(message));
  const at = text.indexOf(ref.rawMatch);
  const before = text.slice(Math.max(0, at - 25), at);
  const after = text.slice(at + ref.rawMatch.length, at + ref.rawMatch.length + 25);
  return NAMES_GITA.test(before + " " + after) && !OTHER_SCRIPTURE.test(before);
}

async function withTimeout<T>(promise: Promise<T>, ms: number, parentSignal?: AbortSignal): Promise<T> {
  const controller = new AbortController();
  const onParentAbort = () => controller.abort();
  // An abort that already happened sends no event, so look for it first.
  if (parentSignal?.aborted) {
    promise.catch(() => {});
    throw new Error("ABORTED");
  }
  parentSignal?.addEventListener("abort", onParentAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        controller.signal.addEventListener("abort", () => reject(new Error("STAGE_TIMEOUT")), { once: true });
      }),
    ]);
  } finally {
    clearTimeout(timer);
    parentSignal?.removeEventListener("abort", onParentAbort);
  }
}

export async function runHybridRetrieval(params: {
  message: string;
  /** What to read for its matter, when a short message only makes sense with the one before it. */
  readAs?: string;
  corpus: CorpusRepository;
  vectorIndex?: VectorIndexPort;
  ai?: AIProviderPort;
  skipSemantic?: boolean;
  /** Verses to prefer. If none of the best candidates passes, the ordinary ranking is returned unchanged. */
  prefer?: { accept: (b: VerseBundle) => boolean; limit: number };
  /** Verses already chosen for this message, best first. The first one that `prefer` accepts is used, with no search. */
  chosen?: string[];
  /** What the message is about, where the code or the voice's sorter knows it already. No call is made to find out. */
  known?: Reading;
  signal?: AbortSignal;
}): Promise<HybridRetrievalResult> {
  const { message, corpus, vectorIndex, ai, skipSemantic, prefer, chosen, signal } = params;
  const meta = await corpus.getMeta();
  if (!meta) throw new Error("CORPUS_UNAVAILABLE");

  const parsedRef = parseVerseReference(message);
  const warnings: WarningCode[] = [];

  // 1. Out-of-scope check (e.g. Garuda Purana, Bible, Ramcharitmanas, smartphones, lottery)
  if (isOutOfScopeQuery(message) && !namesGitaVerse(message, parsedRef)) {
    warnings.push("NO_RELEVANT_VERSE");
    return {
      parsedRef,
      bundles: [],
      warnings,
      verseNotFound: false,
      outOfScope: true,
      corpusVersion: meta.corpus_version,
    };
  }

  // 2. Incomplete reference ("verse 47")
  if (parsedRef.kind === "incomplete") {
    return {
      parsedRef,
      bundles: [],
      warnings,
      verseNotFound: false,
      incompleteRef: parsedRef.verse,
      corpusVersion: meta.corpus_version,
    };
  }

  // 3. Exact reference resolution (TRD-08 / TRD-09)
  if (parsedRef.kind === "exact") {
    if (!parsedRef.validInAnyScheme) {
      return {
        parsedRef,
        bundles: [],
        warnings,
        verseNotFound: true,
        corpusVersion: meta.corpus_version,
      };
    }
    const resolved = await corpus.resolveVerse(
      parsedRef.chapter,
      parsedRef.verse,
      parsedRef.editionHint
    );
    if (!resolved) {
      return {
        parsedRef,
        bundles: [],
        warnings,
        verseNotFound: true,
        corpusVersion: meta.corpus_version,
      };
    }

    const bundle = parsedRef.traditionHint
      ? (await corpus.loadBundle(resolved.primary.verse_id, {
          preferredScheme: resolved.primary.scheme,
          requestedRef: resolved.primary.ref,
          traditionFilter: parsedRef.traditionHint,
        })) ?? resolved.primary
      : resolved.primary;

    if (bundle.commentaries.length === 1) {
      warnings.push("SINGLE_TRADITION");
    }

    return {
      parsedRef,
      bundles: [bundle],
      ambiguity: resolved.ambiguity,
      warnings,
      verseNotFound: false,
      corpusVersion: meta.corpus_version,
    };
  }

  for (const ref of chosen ?? []) {
    const [chapter, verse] = ref.split(".").map(Number);
    const found = (await corpus.resolveVerse(chapter!, verse!))?.primary;
    if (found && (!prefer || prefer.accept(found))) {
      return { parsedRef, bundles: [found], warnings, verseNotFound: false, corpusVersion: meta.corpus_version };
    }
  }

  // 4. What is the message about? Someone who writes "kaam me man nahi lag raha" shares no word with 6.26. If the call fails
  // or is not allowed, the search below goes by the message itself.
  const mayAsk = !skipSemantic && vectorIndex !== undefined && ai !== undefined;
  let reading: Reading | null = params.known ?? null;
  let matterCall: HybridRetrievalResult["matterCall"];
  if (mayAsk && !reading && !signal?.aborted) {
    matterCall = { understood: false, unreportedCalls: CALLS_MAX };
    try {
      const read = await withTimeout(ai.readMatter(params.readAs ?? message, signal), STAGE_CEILINGS_MS.matter, signal);
      const text = params.readAs ?? message;
      reading = noBlameForAddiction(doubtGoodNews(read.reading, text), text);
      matterCall = { understood: reading !== null, usage: read.usage, unreportedCalls: read.unreportedCalls ?? 0 };
    } catch {
      // Nothing to tell the visitor: they still get verses.
    }
  }
  if (reading?.unclear) {
    return { parsedRef, bundles: [], warnings: [], verseNotFound: false, unclear: true, matterCall, corpusVersion: meta.corpus_version };
  }
  // Nothing was looked for, so nothing is missing and no notice says so.
  if (reading?.noVerse) {
    return { parsedRef, bundles: [], warnings, verseNotFound: false, helplines: reading.helplines, matterCall, corpusVersion: meta.corpus_version };
  }
  const fitting: VerseBundle[] = [];
  for (const ref of reading?.verses ?? []) {
    const [chapter, verse] = ref.split(".").map(Number);
    const found = (await corpus.resolveVerse(chapter!, verse!))?.primary;
    if (found && mayComeUp(found, message)) fitting.push(found);
  }
  if (fitting.length > 0) {
    return { parsedRef, bundles: fitting, warnings, verseNotFound: false, helplines: reading?.helplines, matterCall, corpusVersion: meta.corpus_version };
  }
  const query = reading?.about || message;

  // 5. Hybrid search: FTS5 lexical + Knowledge Graph + Semantic Vectorize (with 1s timeout fallback)
  const rrfScores = new Map<string, number>();
  const addRank = (verseId: string, rank: number, weight = 1.0) => {
    const k = 60;
    rrfScores.set(verseId, (rrfScores.get(verseId) ?? 0) + weight / (k + rank + 1));
  };

  // Lexical FTS5
  const ftsHits = await corpus.searchFts(query, 15, "or");
  ftsHits.forEach((h, idx) => addRank(h.verse_id, idx, 1.0));

  // Knowledge Graph expansion (aliases -> situations -> concepts -> verses)
  const graphHits = await corpus.expandByConcepts(query);
  graphHits.forEach((h, idx) => addRank(h.verse_id, idx, 1.25 * h.weight));

  // Semantic Vectorize (optional, 1s timeout, fallback to LEXICAL_ONLY on failure)
  let embeddingUsage: ProviderUsage | undefined;
  let embeddingTried = false;
  if (mayAsk && !signal?.aborted) {
    try {
      embeddingTried = true;
      const emb = await withTimeout(
        ai.embed(query, signal),
        STAGE_CEILINGS_MS.embedding,
        signal
      );
      embeddingUsage = emb.usage;

      if (signal?.aborted) throw new Error("ABORTED");
      const vecMatches = await withTimeout(
        vectorIndex.query(emb.vector, 20, signal),
        STAGE_CEILINGS_MS.vector,
        signal
      );

      const passageIds = vecMatches
        .map((m) => m.metadata?.passage_id)
        .filter((p): p is string => Boolean(p));
      const pToV = await corpus.getVerseIdsByPassageIds(passageIds);

      vecMatches.forEach((m, idx) => {
        const pid = m.metadata?.passage_id;
        const vid = pid ? pToV.get(pid) : undefined;
        if (vid) addRank(vid, idx, 0.9);
      });
    } catch {
      warnings.push("LEXICAL_ONLY");
    }
  }

  const rankedVerseIds = [...rrfScores.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([vid]) => vid);

  const bundles: VerseBundle[] = [];
  if (prefer) {
    for (const vid of rankedVerseIds.slice(0, 10)) {
      if (bundles.length >= prefer.limit) break;
      const b = await corpus.loadBundle(vid);
      if (b && prefer.accept(b) && mayComeUp(b, message)) bundles.push(b);
    }
  }
  if (bundles.length === 0) {
    for (const vid of rankedVerseIds) {
      if (bundles.length >= 3) break;
      const b = await corpus.loadBundle(vid);
      if (b && mayComeUp(b, message)) bundles.push(b);
    }
  }

  if (bundles.length === 0) {
    warnings.push("NO_RELEVANT_VERSE");
  } else {
    const traditions = new Set(
      bundles.flatMap((b) => b.commentaries.map((c) => c.tradition).filter(Boolean))
    );
    if (traditions.size === 1) {
      warnings.push("SINGLE_TRADITION");
    }
  }

  return {
    parsedRef,
    bundles,
    warnings,
    verseNotFound: false,
    // Also when none of the verses for the matter could be loaded.
    helplines: reading?.helplines,
    embeddingUsage,
    embeddingTried,
    matterCall,
    corpusVersion: meta.corpus_version,
  };
}
