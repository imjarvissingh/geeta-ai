# Changelog — Geeta AI

Version: 0.3 | Status: Living record | Date: 2026-12-24

## Unreleased

- Initial planning documentation drafted; Option B recorded.
- No engineering work or product release verified.
- 2026-12-24, G1: specifications reconciled to v0.2 with the G0 approval. Added traceability, source registry, threat model, feasibility plan, 176 evaluation cases, Apache-2.0 license and a documentation check. See [G1_RECONCILIATION_REPORT](G1_RECONCILIATION_REPORT.md).
- 2026-12-24, G1-C: specifications corrected for 26 audit findings. Budget ledger, staged reservations, four safety states, POST-only search, tracing off, corrected search and offline rules, 21 more evaluation cases, ADR-016 to ADR-019. See [G1_C_CORRECTION_REPORT](G1_C_CORRECTION_REPORT.md).

- 2026-12-24: owner approved conditional G1 freeze and local-only G2 foundation; PR #1 merged (`defb5bd`). See [G2_LOCAL_APPROVAL](G2_LOCAL_APPROVAL.md). No application shipped.

- 2026-12-27, G2 local foundation: implemented full Cloudflare Worker backend, D1/SQLite corpus and operations schemas, budget reservation ledger, hybrid retrieval with TRD-09 reference parser, 9-control grounding validator, layered safety engine, accessible EN/HI/Hinglish PWA frontend with offline `/support`, synthetic corpus ingestion, unit/integration tests, and 197-case local evaluation runner (production activation disabled; zero cleared scripture sources).

- 2026-12-27, Voidjarvis preview deployment: provisioned D1 (`geeta-ai-corpus`, `geeta-ai-ops`), Vectorize (`geeta-synthetic-v1-bge-m3`), Workers AI binding, cron triggers, and deployed `geeta-ai` preview Worker to `https://geeta-ai.voidjarvis.workers.dev` with synthetic fixtures and `PRODUCTION_ACTIVATION_ENABLED=false`.

## Maintenance

Record user-visible changes, fixes, security updates and migrations by release. Link evidence and ADRs; never list planned work as shipped.
