# Test plan — Geeta AI

Version: 0.2 | Status: G1 reconciliation, no application tests exist | Date: 2026-12-24

## Layers

| Layer | Covers |
|---|---|
| Unit | Normalisation, reference parsing, numbering map, fusion, schemas, deterministic safety and citation checks |
| Contract | One shared suite run against each port's adapter and its fake |
| Integration | D1 queries, budget races, streaming order, cancellation, rate limits, retention jobs |
| End to end | Every state in [UX_SPEC](UX_SPEC.md), keyboard flow, offline, three languages |
| AI evaluation | [EVALUATION](EVALUATION.md) |
| Security and privacy | Verification column of [THREAT_MODEL](THREAT_MODEL.md) |
| Load | 20 concurrent turns with a stubbed provider |

Account, authorization and server-side chat deletion tests from v0.1 are removed with those features. Their replacements check that no chat text is stored and that local history clears.

## Invariants

Each invariant in [ARCHITECTURE](ARCHITECTURE.md#invariants) has at least one automated test that fails when the invariant is broken on purpose.

## Evidence

Record commit, command, environment, result and artifact. Report skipped checks as not executed. Never use real conversations.
