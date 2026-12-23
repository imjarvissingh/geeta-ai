# Architecture — Geeta AI

Version: 0.1 | Status: Draft / baseline | Date: 2026-12-24

## Components and relationships
Client -> API -> conversation service -> safety policy -> retriever -> corpus/index -> model adapter -> verifier -> client. Account service -> consent/retention -> conversation store. Admin ingestion -> staging -> reviewer approval -> published corpus snapshot -> index. Telemetry receives redacted operational metadata only.
## Decisions
Start with modular monolith; graph edges in relational tables. Separate corpus from private conversation records. No agent tools or arbitrary web access in chat MVP. Model cannot directly write to databases.
## Failure modes
Provider unavailable: safe error and retry option. Insufficient evidence: acknowledge uncertainty, no invented verse. Invalid citation: regenerate once then safe fallback. Safety ambiguity: supportive response with appropriate human support.
## Review
Validate trust boundaries, concurrency, data deletion, indexing consistency and rollback before build.
