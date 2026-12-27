# Validation evidence

Date: 2026-12-24. Worktree: `/Users/jarvis/dev/geeta-ai-g2r`. Dependencies: symlink to the existing G2-A `node_modules`, same lockfile, no install scripts. Miniflare databases were in memory. `npm run dev` inside `local-only.test.ts` used its own temp directory. Neon's and Claude's worktrees were not written.

## Commands

| Command | Exit | Result |
|---|---|---|
| `node --test --test-concurrency=1 audits/g2-r/tests/probe.test.ts` | 0 | 2 passed |
| `npm test` | 0 | 59 passed, 0 failed |
| `npm run build` | 0 | Vite web build plus `dist/worker-local` and `dist/worker-release` |
| `npm run test:integration` | 0 on the second run | 69 passed, 0 failed |
| `npm audit --audit-level=high` | 0 | No advisories |
| `npm run test:e2e` | not run | Browser QA belongs to Neon |
| `python3 scripts/check_docs.py` | not re-run | Docs were not edited |

The first integration run exited 1 with 55 passed and 15 failed. Those 15 failed in under a millisecond because `dist/worker-release/worker.js` did not exist yet. After `npm run build`, the same suite passed 69 of 69. The first-run failures were this worktree, not the application.

Release bundle: 275,906 bytes. `mock-model-1` is absent. The local bundle contains it. `rg` found no `createFakes` in the release file.

## Counts from this run

Unit tests: 59 functions, all passed. Integration tests: 69 functions, all passed. Probe: 2 functions. End-to-end browser scenarios: not executed here. The G2-A report's "10" browser entries are Neon's surface and were not added to these totals.

Corpus rows, diagnostic from the passing integration test:

```text
BG 2.47                         49
मुझे परीक्षा से                 538
I feel anger abo                539
Does 13.5 mean I                654
```

Two hundred sequential turns in the http test: p50 9 ms, p95 12 ms wall time. workerd RSS about 125 MB and 181 MB after 50 turns, 108 MB and 210 MB after 200. That is not the 39,000-turn series, and it is not the 128 MB isolate limit.

## Ledger and turn assertions already in the suite

Reproduced by the passing integration tests, not re-implemented here:

- Duplicate and lower usage reports do not change `used`. A higher one raises it.
- Null and zero after invoke charge the reservation. A later report does not go below that charge.
- Non-invocation settles to used 0.
- Overage stores 8,130,000 against an 8,000,000 cap, blocks guided admission on the next UTC day, and still allows the safety pool.
- Extension is absolute, capped, and refused after settlement.
- BUSY versus BUDGET_EXHAUSTED.
- Sweep of a stale reservation, cross-day settlement, retention of disputed rows.
- 200 parallel staged turns, peak at or under the cap.
- Whole-turn `overbill` sets `discrepancy` and stops the next guided turn.
- A late post-timeout report is written.
- The priced body is the sent body, and assessed history is a superset of generation history.
- Unknown cost fields keep chat off.

Local D1 serialises these writes. That is not a claim about remote D1.

## Probe

`audits/g2-r/probe-results.json` records the reference cases and the FTS commands. The full-text `rebuild` insert was accepted after the content locks were in place.

## Platform and repository settings

Checked 2026-12-24. No setting was changed.

| Check | Result |
|---|---|
| `GET /repos/imjarvissingh/geeta-ai/dependency-graph/sbom` | HTTP 404 |
| `GET /repos/imjarvissingh/geeta-ai/vulnerability-alerts` | HTTP 404 |
| Secret scanning | enabled |
| Secret scanning push protection | enabled |
| Dependabot security updates | disabled |

Dependency Graph is not enabled. The coordinator can turn it on. This audit did not.

`security_and_analysis` did not list a dependency graph flag. The 404 on the SBOM is the evidence used here.

## Semgrep and Guardian

The four historical Semgrep findings are still not in the repository. The G2-A report says the Semgrep registry returned HTTP 403 and that an earlier review's five gaps were fixed in this branch. It does not list six current Guardian findings. Those six, as named in the assignment, are unresolved. This audit did not upload source to semgrep.dev.

CodeQL is configured with `security-extended` and `security-events: write` on the analyze job only. A green CodeQL run is not a claim of no vulnerabilities. The two file-race findings it previously reported are described as fixed in `scripts/dev.ts`. This audit did not re-open the CodeQL database.

## Classification

The G2 tests assert the corrected behaviour. This run did not find a test whose pass condition is that an old defect is still present. Tests that use `mock:generate=overbill` and similar scripts are regressions: they read reservation rows and event names, not the mock's own return value alone. Browser scenarios were not classified because they were not run.
