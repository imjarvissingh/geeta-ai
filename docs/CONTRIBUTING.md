# Contributing — Geeta AI

Version: 0.2 | Status: G1 reconciliation | Date: 2026-12-24

## Workflow

Inspect repository and existing conventions; branch per task; small scoped PR; add tests and update relevant docs. Link requirement/task and ADR. Review dependency impact and avoid duplication. Do not commit credentials, private messages, unlicensed corpus or generated artifacts without reason.
Run `python3 scripts/check_docs.py` before opening a pull request. Software and documentation contributions are under Apache-2.0. Do not add scripture text, translations or commentary: sources go through [CORPUS_SOURCE_REGISTRY](CORPUS_SOURCE_REGISTRY.md) first.

## Definition of done

Acceptance criteria met; evidence of lint, typecheck, relevant tests, build and security checks; review changes; update status/backlog/handoff; disclose skipped checks and blockers. Production deploy requires separate approval.
