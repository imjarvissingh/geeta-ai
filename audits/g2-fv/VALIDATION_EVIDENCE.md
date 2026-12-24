# Validation evidence

Commit under test: `a85693968ffafe7f838552f555441bb78b6d5522`.

PR #4 at the start of this run: open, draft, mergeable, head equal to that commit. Checks `check`, `browsers`, and both CodeQL analyses were `SUCCESS`. Dependency files are not in the diff from `1e56514`.

Worktree: `/Users/jarvis/dev/geeta-ai-g2fv`. Dependencies were the existing install via a gitignored symlink. No new packages.

| Test | Command | Exit | Observed |
|---|---|---|---|
| Independent probe | `node --test --test-concurrency=1 audits/g2-fv/tests/probe.test.ts` | 0 | 5 passed. Numbers in `probe-results.json` |
| Receipt and clear regressions | `node --test --test-name-pattern "feedback:\|clear:" tests/integration/turn.test.ts` | 0 | 6 passed |
| Disconnect, clear-after-disconnect, release worker, release bundle | `npm run build`, then `node --test --test-name-pattern "release bundle\|release Worker answers\|clear after a disconnect\|disconnect stops later" tests/integration/local-only.test.ts tests/integration/http.test.ts` | 0 | 4 passed |

The full unit, integration, and browser suites were not rerun.

## Probe notes

Concurrent feedback with ratings helpful, not_helpful, and helpful returned 204, 204, and 204. The table had one row. `model_version` was `mock-model-1`. A later not_helpful post stayed 204 and the count stayed 1. SQLite commits one insert; `ON CONFLICT DO NOTHING` ignores the rest. The stored rating is whichever insert committed first.

A feedback row for accounting day 2026-12-24 still had its receipt id after a maintenance run at 30 hours from 00:30 that day. At 50 hours the id was null and the rating and model version remained. Cleanup is `day_utc <` yesterday, inside the hourly `maintain` job. It is not a 48-hour timer, and it does not run unless that job runs.

Migration: a 0001 database with a legacy feedback row, a settled reservation, and a session counter survived 0002. A second insert of receipt id `same-id` failed with `UNIQUE constraint failed`. The first of those two ratings remained.

`screen: null` on an otherwise local app answered `synthetic-acute` with HTTP 503, code `UNAVAILABLE`, safety `SAFETY_UNAVAILABLE`, and no guidance events.

## Release artifact

`npm run build` wrote `dist/worker-release`. The committed bundle test passed: the release file does not match the mock or synthetic-screen patterns, and the local file still contains `mock-model-1`.

## Scanner

`GET /repos/imjarvissingh/geeta-ai/code-scanning/alerts?state=open` returned an empty list. That is not a Guardian export. The Semgrep registry was not called.
