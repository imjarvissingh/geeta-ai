# Test Plan — Geeta AI

Version: 0.1 | Status: Draft / baseline | Date: 2026-12-24

## Layers
Unit: citation rendering, normalization, policy and validation. Integration: retrieval, model mocks, database isolation, deletion, rate limits. E2E: chat, source details, errors, consent, deletion, multilingual and keyboard flows. AI: evaluation suite, prompt injection, crisis fallback. Load: agreed concurrency and cost budgets.
## CI gates
Lint, typecheck, unit/integration, build, dependency/secret/static security scans, migration test, selected E2E. Full release evaluation and qualified review before deploy.
## Evidence
Record commit, command, environment, result, artifact and unresolved blocker. Never mark skipped or unrun checks as passed. Repair and retest affected paths.
