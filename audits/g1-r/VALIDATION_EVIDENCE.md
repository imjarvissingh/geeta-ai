# Validation evidence

## Independent tests

Command, from the audit worktree:

```text
node --test --test-concurrency=1 audits/g1-r/tests/independent.test.ts
```

Exit 0. 10 passed, 0 failed, about 5.2 s. Numbers are in `independent-results.json`.

| Check | Result |
|---|---|
| Prompt built from a 4,000-character passage | 16,175 bytes. Generation allowance for `hi` is 3,002 input tokens under the byte rule. |
| Mock generation versus reservation at 6,000 user bytes | Mock bills 90,001 milli-Neurons. Reservation is 106,365. |
| EVAL-030, EVAL-037, EVAL-039 | `findRefFixed` returns null. `findRefLoose` returns the verse pair. |
| Empty `claims` | Schema accepts the segment. Deterministic reasons are empty. |
| Stop words | The hands sentence becomes `"two" OR "choose" OR "hands"`. `not` is removed. |
| Overage settlement | Recorded 8,130,000 against a cap of 8,000,000. Further reserve refused. |
| Settle 0, then settle 180,000 | Recorded stays 0. |
| Negation query hits | Unfiltered query: 20 verses. Corrected query: 0 verses. |
| Ten budget refusals | The eleventh request is `RATE_LIMITED`. |
| Ledger, 5 runs of 200 whole turns, flat 200-Neuron reserve, nominal mock | Each run served 40, refused 160, recorded and billed 2,250,960, under the cap. |

The original 20-run whole-turn file uses `budget: "spec"` only. These five runs are the missing ledger shape for nominal billing. They are not the 4-byte worst case, which remains the committed mock result in `experiments/g1-f/evidence/fea11-turns.json`.

## Original suite

```text
WRANGLER_SEND_METRICS=false node scripts/run.ts --no-bench
```

Exit 0. 52 passed, 0 failed, about 49 s. `scripts/bench.ts` was not run. Regenerated evidence files differed in small ways from the committed JSON and were restored, so this commit does not replace Claude's evidence package.

The 52 passes include tests that pass only because a defect is still present. They are not evidence that the published architecture met its invariants.

| Class | Tests | How counted |
|---|---:|---|
| Defect-reproduction assertion | 15 | Passing requires the published failure |
| Correction-regression assertion | 16 | Passing requires a proposed fix |
| Counted in both | 7 | Not added twice to the total |
| Invariant validation | 21 | |
| Baseline behavior | 4 | |
| Benchmark | 1 | Row and latency sample |
| Mock limitation | 2 | Scaled or simulated provider time |
| Total test functions | 52 | 8 + 9 + 7 + 28 |

Defect-reproduction, including the seven that also check a fix: integrity check, Devanagari misses, FEAF-003, FEAF-005, double settlement, overage settlement, cancelled calls, FEAF-006, FEAF-007, FEAF-008, FEAF-009, FEAF-010, FEAF-011, FEAF-012, and the empty-claims unit test.

Correction checks, including those seven: the four browser tests, FEAF-001/002 plans, FEAF-003, FEAF-005, the ledger reserve runs, kill-and-restart, duplicate ids, random histories, double settlement, overage recording, cancelled-call bound, and FEAF-006 sizing.

Invariant and baseline tests include schema constraints, reference resolution, segment gating, session cap, credential rejection, and the synthetic acute route when the safety pool still has budget. The benchmark is the 100-turn row sample. The mock-limited tests are the scaled deadline case and the whole-answer versus per-segment timing.

## Other local checks

| Command | Exit |
|---|---|
| `python3 scripts/check_docs.py` | 0. 39 documents, 88 requirements, 18 findings, 15 ADRs, 176 cases. |
| `git diff --check` | 0 before the audit files. |
| `tsc -p .` and `tsc -p tsconfig.browser.json` | 0 |
| `biome check src tests scripts public` | 0. 28 files. |
| `npm run build` (`wrangler deploy --dry-run`) | Not run. The script is a deploy entrypoint. |

## Semgrep and dependencies

Claude's four Guardian findings are not in the repository or the G1-F evidence files. They are unverified. No claim is made about what they were.

`semgrep scan` of `p/javascript` and `p/typescript` failed with HTTP 403 from semgrep.dev. No registry rules ran.

A local pattern file checked `eval`, `innerHTML`, process spawn, and SQL template interpolation under `experiments/g1-f`. Six hits:

| Rule | Location | Assessment |
|---|---|---|
| process spawn | `scripts/bench.ts`, `scripts/run.ts`, `scripts/setup.ts` | Harness process control. Not a request path. |
| SQL template | `src/worker.ts` session counter | Interpolates `LIMITS.turnsPerHour`, a constant 10, not user input. The user values are bound parameters. False positive for injection. The constant still should be bound if this pattern is copied into the application. |

`npm audit` and `npm audit --omit=dev` reported zero advisories on the locked tree. Direct dependencies are `hono` 5.0.5 and `zod` 4.6.7. Dev dependencies include Wrangler 4.177.0 and Playwright-core 1.64.0. No install lifecycle scripts are in the lockfile. This is not a full dependency review of a future application.

CI is `.github/workflows/docs.yml`: pull requests and pushes to `main`, `contents: read`, pinned `actions/checkout`, and `python3 scripts/check_docs.py` only.

## Documents read for platform claims

Fetched 2026-12-24.

| Claim checked | Source | Result |
|---|---|---|
| Workers Free CPU time is 10 ms per HTTP request. Memory is 128 MB per isolate. Waiting on I/O is not CPU time. | https://developers.cloudflare.com/workers/platform/limits/ page date 2026-12-22 | The local 0.42 ms computation P99 and the 9.2 ms process-CPU average do not establish this limit. An 8 ms project target is stricter than the published free-plan CPU limit and was not measured on Cloudflare. |
| `observability.enabled` is the logs shorthand and does not enable traces. `redact_query_string` is documented to strip query strings. | https://developers.cloudflare.com/workers/observability/logs/workers-logs/ and the traces page, via the Workers docs index | The harness still observed query text in the local trace store with redaction on. Deployed behavior was not tested. |
| FTS `integrity-check` without content comparison can miss external-content drift. The comparing form is the one the harness runs with `rank = 1`. | Local D1 reproduction in FEA-03. SQLite's FTS5 integrity-check is the command the test invokes. | Reproduced: plain check passed after tampering; `rank = 1` failed until rebuild. |

D1's 5 million rows-read figure is taken from `docs/COST_MODEL.md`. This audit did not re-fetch the D1 pricing page. The row counts themselves were reproduced by the passing FEAF-001/002 test and match the committed evidence: 3,508 to 11 for verse lookup, and 12,426 to 119 for the first lexical sample.

## Confidence labels used in the disposition

HIGH means this run produced the result, or the official page states it. MEDIUM means the committed evidence and the passing suite agree, but this audit did not isolate that number again. The overage, the zero settlement, the negation hits, the session-turn burn, and the five ledger whole-turn runs are HIGH. The 11,850 / 7,950 / 5,477 / 7,851 figures are MEDIUM: they come from the committed JSON, and the suite that produced them passed again, but the new JSON was restored rather than kept.
