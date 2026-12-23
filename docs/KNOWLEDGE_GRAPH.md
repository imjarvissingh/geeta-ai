# Knowledge Graph — Geeta AI

Version: 0.1 | Status: Draft / baseline | Date: 2026-12-24

## Entities
Verse, Chapter, Edition, Commentary, Commentator, Concept, Theme, Language, Source and Review.
## Relations
Chapter CONTAINS Verse; Commentary INTERPRETS Verse; Commentary ATTRIBUTED_TO Commentator; Verse RELATES_TO Concept; Concept RELATED_TO Theme; all textual records DERIVED_FROM Source. Edges carry evidence, reviewer, confidence and version.
## Retrieval
Hybrid semantic and lexical matching; optional concept expansion by approved edges; rerank by relevance and evidence. Limit context and preserve verse/commentary attribution. Benchmark against simple hybrid baseline before adding a dedicated graph database.
## Evaluation
Measure recall@k, relevance, citation correctness and graph expansion drift. Reject unsupported edges; no personal user data in graph.
