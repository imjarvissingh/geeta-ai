# Retrieval and knowledge graph — Geeta AI

Version: 0.3 | Status: G1-C correction, pending coordinator review | Date: 2026-12-24

All numeric values are starting points for FEA-05 and FEA-06, not tuned results.

## Pipeline

```mermaid
flowchart LR
    Q[Validated query] --> S[Safety routing]
    S --> N[Language normalisation]
    N --> E[Exact reference]
    N --> L[Lexical search and aliases]
    N --> V[Semantic search]
    E & L & V --> F[Rank fusion]
    F --> G[Bounded graph expansion]
    G --> P[Edition and approval filter]
    P --> C[Context budget]
    C --> B[Verified evidence bundles]
```

An exact reference is always included first. When the message is only a reference, semantic search and generation are skipped.

## Graph

The graph is relational and small (RES-015). Entities: verse, edition, passage, concept, life situation, source. Relations:

- life situation → concept (`situation_concept_edges`)
- concept → verse (`verse_concept_edges`)
- passage → verse (`passage_verses`)

Edges come from reviewers. Each verse edge cites the passage that supports it. No user data enters the graph. A graph database would need evidence that these joins are inadequate.

## Ranking

| Step | Starting value |
|---|---|
| Lexical candidates | 20, limited inside the full-text query |
| Semantic candidates | 20 |
| Fusion | Reciprocal rank fusion, `score = Σ 1 / (60 + rank)` |
| Grouping | Merge chunks to verse, keep the best rank per signal |
| Graph expansion | Depth 1 from matched concepts, at most 5 new verses, `edge weight × 1 / (60 + 20)` |
| Tie-break | Number of signals, then verse `seq` |
| Diversity | At most 2 adjacent verses; at most 1 passage per tradition per verse |
| Final context | Up to 4 bundles within the generation byte limit in [TRD](TRD.md#request-limits) |

Verses that condemn or threaten people are left out for everyday questions (ADR-032).

Expansion cannot outrank a verse found directly by two signals. Tradition diversity applies only when more than one tradition is approved.

An evidence bundle holds the verse ID, printed labels, Sanskrit, one translation, optional commentary with full attribution, and passage IDs. If the best result is below a relevance floor set in FEA-05, the answer is "no relevant verse".

## Vectorize contract

| Item | Value |
|---|---|
| Index name | `geeta-{corpus_version}-{embedding_version}` |
| Embedding version | Model ID, dimensions, pooling and prefix template, as one string |
| Dimensions | 1,024 for `@cf/baai/bge-m3` (from the research report, confirm in FEA-06); 768 for `@cf/google/embeddinggemma-2` |
| Metric | Cosine |
| Vector ID | `retrieval_chunks.id`, at most 64 bytes |
| Metadata | `passage_id`, `kind`, `lang`. No text and no user data |
| Chunking | One translation passage per chunk; commentary split at paragraph boundaries, at most 400 tokens, no overlap |
| Ingestion | Batches generated offline from the corpus build, content-hashed to avoid repeat embedding |
| Deduplication | One vector per chunk ID; identical text hashes embed once |
| Query | topK 20 with metadata, one query per turn |
| Re-index | New index for any change in corpus or embedding version |
| Compatibility | Worker refuses to start chat if index name does not match `corpus_meta` |
| Deletion | Delete the old index after the rollback window |
| Failure | 1 s timeout, no retry, continue with lexical only |

Vectorize stores content by design, so only corpus vectors go in it. Query vectors are used and discarded.

## Embedding candidates

| | `bge-m3` | `embeddinggemma-2` |
|---|---|---|
| Neurons per million tokens | 1,075 | 154 |
| Context | 60,000 tokens | 8,192 tokens |
| Special handling | None recorded | Needs task prefixes for query and document |
| Hindi and Hinglish quality on this corpus | Unknown | Unknown |

Embedding cost is negligible in both cases. Quality decides, by FEA-06.

## Fallbacks

Listed in [ARCHITECTURE](ARCHITECTURE.md#failure-and-degraded-modes). Exact lookup needs only D1.

## Evaluation

Recall@5, mean reciprocal rank, share of results added by expansion, and drift: the share of expanded verses a reviewer calls irrelevant. Compare lexical only, semantic only, hybrid, and hybrid with graph. Keep the graph only if it raises recall@5 without lowering precision.
