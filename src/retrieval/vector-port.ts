// Geeta AI — Vector Index Port, Cloudflare Vectorize Adapter & Local Cosine Mock
import { normalizeForSearch } from "../shared/language.js";
import type { ChunkRow } from "../data/corpus-repo.js";

export interface VectorMatch {
  id: string;
  score: number;
  metadata?: {
    passage_id?: string;
    kind?: string;
    lang?: string;
  };
}

export interface VectorIndexPort {
  readonly indexName: string;
  query(vector: number[], topK: number, signal?: AbortSignal): Promise<VectorMatch[]>;
}

/** Deterministic lightweight bag-of-trigrams/tokens embedding for local mock & tests (64 dims). */
export function computeDeterministicEmbedding(text: string, dims = 64): number[] {
  const vec = new Array<number>(dims).fill(0);
  const norm = normalizeForSearch(text);
  if (!norm) return vec;
  const tokens = norm.split(" ").filter(Boolean);
  for (const tok of tokens) {
    let h = 2166136261;
    for (let i = 0; i < tok.length; i++) {
      h ^= tok.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const idx = Math.abs(h) % dims;
    vec[idx] = (vec[idx] ?? 0) + 1;
  }
  const mag = Math.sqrt(vec.reduce((s, v) => s + v * v, 0));
  return mag > 0 ? vec.map((v) => v / mag) : vec;
}

function cosine(a: number[], b: number[]): number {
  let dot = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) dot += (a[i] ?? 0) * (b[i] ?? 0);
  return dot;
}

export class LocalMockVectorIndex implements VectorIndexPort {
  private readonly entries: {
    id: string;
    vector: number[];
    metadata: { passage_id: string; kind: string; lang: string };
  }[] = [];
  public simulateTimeout = false;
  public simulateError = false;

  constructor(public readonly indexName: string, chunks: ChunkRow[] = []) {
    this.loadChunks(chunks);
  }

  loadChunks(chunks: ChunkRow[]): void {
    this.entries.length = 0;
    for (const c of chunks) {
      this.entries.push({
        id: c.id,
        vector: computeDeterministicEmbedding(c.search_text),
        metadata: { passage_id: c.passage_id, kind: c.kind, lang: c.lang },
      });
    }
  }

  async query(vector: number[], topK: number, signal?: AbortSignal): Promise<VectorMatch[]> {
    if (signal?.aborted) throw new Error("VECTOR_ABORTED");
    if (this.simulateTimeout) {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, 1500);
        signal?.addEventListener("abort", () => {
          clearTimeout(timer);
          reject(new Error("VECTOR_TIMEOUT"));
        });
      });
      throw new Error("VECTOR_TIMEOUT");
    }
    if (this.simulateError) {
      throw new Error("VECTOR_UNAVAILABLE");
    }

    const scored = this.entries
      .map((e) => ({
        id: e.id,
        score: cosine(vector, e.vector),
        metadata: e.metadata,
      }))
      .filter((m) => m.score > 0)
      .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));

    return scored.slice(0, topK);
  }
}

/** Real Cloudflare Vectorize runtime adapter. */
export class CloudflareVectorizeAdapter implements VectorIndexPort {
  constructor(
    private readonly binding: VectorizeIndex,
    public readonly indexName: string
  ) {}

  async query(vector: number[], topK: number, signal?: AbortSignal): Promise<VectorMatch[]> {
    if (signal?.aborted) throw new Error("VECTOR_ABORTED");
    const res = await this.binding.query(vector, { topK, returnMetadata: "all" });
    return (res.matches ?? []).map((m) => ({
      id: m.id,
      score: m.score,
      metadata: m.metadata as VectorMatch["metadata"],
    }));
  }
}
