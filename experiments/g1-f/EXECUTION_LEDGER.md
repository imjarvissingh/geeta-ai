# Execution ledger — G1-F

2026-12-24, Apple M1, 8 cores, 8 GB, macOS 27.2.1. All commands run in `experiments/g1-f/` unless noted.

| Step | Command | Result |
|---|---|---|
| Baseline | `git worktree add`, branch `experiments/g1-f-local-feasibility` from `aea5196` | PR #1 open, draft, unmerged; `main` at `201f24d` |
| Install | `npm install --ignore-scripts`, exact versions | `npm audit`: 0 known vulnerabilities |
| Isolation check | `sandbox-exec` profile denying non-loopback network | An outbound request failed inside it, as intended |
| Setup | `node scripts/setup.ts` | Three local databases built from the SQL in `docs/DATA_MODEL.md` |
| Unit, FEA-02 to 04 | `node --test` | 17 of 17 passed |
| FEA-09, FEA-11, first run | `node --test`, three files | 16 of 20 passed, 4 failed |
| Disconnect isolation | Small Worker on bare workerd and Wrangler | Confirmed FEAF-007 without the harness |
| FEA-09, FEA-11, reruns | As above | 17 of 20, then 8 of 13, then 13 of 13 after the corrections below |
| FEA-01, two attempts | `node scripts/bench.ts` | Failed: a harness timer killed the server |
| FEA-12, FEA-14, first run | `node --test` | 7 of 9 passed. Led to FEAF-010 and FEAF-012 |
| Browsers, first run | `node --test tests/browser.test.ts` | 0 of 4 passed. Led to FEAF-013 |
| Browsers, second and third runs | As above | 3 of 4, then 4 of 4 |
| Full run from clean setup | `npm test` | 51 of 51, exit 0, 74 s with the benchmark |
| Fresh clone, documented steps | `npm ci`, then all commands in the README | 51 of 51, exit 0 |
| Automated code review | — | Harness SQL hook was open to any local caller. Now needs a random key per run; test added |
| Final full run | `npm test` | 52 of 52, exit 0 |

Final validation is listed in [G1_F_REPORT.md](G1_F_REPORT.md), section 2.

## Failures and what they were

Raw records: `evidence/first-run-failures.json` and `evidence/gate-first-run.json`.

| Failure | Class | Action |
|---|---|---|
| Emission gate let guidance out through its generic `send` method when types were bypassed | Experimental implementation defect | Runtime check added; now asserted |
| Disconnect did not stop provider work | Architectural, FEAF-007 | Heartbeat made a test variable |
| Offline support page would not open | Architectural, FEAF-013 | Corrected in the test page; failure kept |
| Search text found in the trace store | Tooling limitation and unverified assumption, FEAF-010 | Kept as a failure; POST form added |
| Verse lookups refused as "budget used up" | Architectural, FEAF-012 | Given its own test |
| HTML fixture was rejected by the quotation check, unknown to the test's expected result | Experimental implementation defect | Fixture changed so it reaches the browser |
| Budget totals mixed turns from two tests | Experimental implementation defect | Tests wait for open turns to end |
| Random-plan test used up the day's simulated budget | Experimental implementation defect | Given its own day and a large cap |
| A 40 s limit scaled to 80 ms was too short under load | Experimental implementation defect | Scale raised |
| A force-kill timer from one restart killed the next server | Experimental implementation defect | Timer tied to its own process |
| Harness logged unmatched paths as typed | Experimental implementation defect | Logs the route pattern |

No expected result was loosened to turn a design failure into a pass. Where the published design fails, the test asserts the failure and separately asserts the correction.

## Interpretations

- **FEA-01** "500 requests": 1,000 timed iterations in Node, 1,000 in workerd in groups of 20, and 600 whole requests. The local clock in workerd ticks in whole milliseconds, so single calls cannot be timed there.
- **FEA-04** rows read come from D1 metadata. Reads inside the full-text index are not counted locally.
- **FEA-11** "cap is never exceeded" was applied to simulated provider billing as well as to the counter, because a counter that under-reports would otherwise pass.
- **FEA-12** "behaves as documented": where the contract names no event, the harness choice is recorded in FEAF-008.
