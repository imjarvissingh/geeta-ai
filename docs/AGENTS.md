# Agents — Geeta AI

Version: 0.2 | Status: G1 reconciliation | Date: 2026-12-24

## Rules for all coding agents

Read README, PRD, TRD, relevant specs and current STATUS first. Inspect actual repo and map dependency graph before changes. Reuse existing code; make scoped plan and work incrementally. Validate, fix, repeat; report evidence and blockers. Never invent test results. No secrets or real sensitive chat data. No production mutations without approval.

## Ownership

ChatGPT coordinates. Neon (browser-capable agent, if available) owns research/UX evidence; Claude Code complex architecture and integration; Codex backend/runtime/build validation; Hydrogen bounded implementation/docs; Grok independent review when justified.

## Scheduling

Only independent assignments run in parallel; exclusive file/session/infrastructure ownership; dependent assignment waits for reviewed evidence. No fixed rotation. Update STATUS and HANDOFF on completion; decisions go in ADR_LOG. The public Git repository is canonical. Drive is a planning snapshot and is synchronized only by the coordinator.

## Boundaries

Local G2 foundation is authorized in [G2_LOCAL_APPROVAL](G2_LOCAL_APPROVAL.md); use synthetic fixtures and mocked providers only. Cloud experiments, spending and corpus ingestion each need their own owner approval. Use requirement IDs from [REQUIREMENTS_TRACEABILITY](REQUIREMENTS_TRACEABILITY.md) in tasks and commits.
