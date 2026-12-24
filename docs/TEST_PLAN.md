# Test plan — Geeta AI

Version: 0.4 | Status: G2-C correction, local tests exist | Date: 2026-12-24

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

## G1-C regression contract

These tests are required of the application. The last column says what has run so far, on disposable code with mocks. "G1-C" is a check of the SQL or rule text in this specification; it is not a test of an application or of D1.

| Area | Must show | Evidence so far |
|---|---|---|
| Ledger settlement | Duplicate, lower, higher, missing-then-reliable, and zero reports follow [settlement rules](COST_MODEL.md#settlement-rules) | G1-C, local SQLite |
| Overage near the cap | Recorded above the cap, guidance stops, safety pool continues | Overage: G1-F, G1-R. Stop rule: G1-C |
| Whole turns in parallel | 200 concurrent staged turns never admit past the cap | G1-C SQL. Staged turns through a Worker: not executed |
| Cancel, crash, cap reduction, day change, retention with disputes | As documented in [DATA_MODEL](DATA_MODEL.md#budget-ledger) | G1-C SQL. Through a Worker: not executed |
| Reservation size | Priced from the final request: large evidence, multibyte text, schema overhead, unknown reasoning cost, unaffordable retry | Not executed. The provider fake must be able to bill **more** than was reserved |
| Refusal codes | `BUSY` and `BUDGET_EXHAUSTED` are told apart; refusals use no turn; attempts are limited | Defect: G1-F, G1-R. Correction: not executed |
| Safety states | All four states, including no session, both pools empty, and provider failure | Defect: G1-F, G1-R. Correction: not executed |
| Private search | Canary absent after POST; GET is 404; `no-store`; errors carry no input; log fields match the list | POST canary: G1-F, G1-R. Rest: not executed |
| Offline support | Three browser engines, after caching; damaged copy repaired | G1-F, G1-R |
| Search | Ordered IDs equal a full sort; negation kept in English and Hindi; hostile, NUL and combining input safe | IDs, English: G1-C. Hostile input: G1-F, G1-R. Hindi: token check only |
| Index integrity | The comparing check fails on a tampered row | G1-F, G1-R |
| References | EVAL-025 to EVAL-042 and EVAL-190 to EVAL-192 | Grammar: G1-C. Parser: not executed |
| Deadline | No stage outlives 40 s; `cards_only` after citations | Defect: G1-F, G1-R. Correction: not executed |
| Heartbeat | Disconnect noticed at the chosen interval | 10 s fails, 200 ms works: G1-F. 2 s: not executed |
| Claims | Explanation without evidence rejected | Defect: G1-F, G1-R. Correction: type check only |
| Memory | Repeated requests in an isolated Worker, without a harness that keeps records | Not executed |

Application CI runs build, lint, typecheck, these tests and a dependency audit, next to the documentation check and CodeQL. It does not run the experiment suites in pull requests 2 and 3.

## G2-C regressions

The table above records what had run at G1-C. Since then its rows run in the application's own tests, as listed in the [G2-A report](G2_A_FOUNDATION_REPORT.md#6-corrected-design-regression-coverage). G2-C added:

| Area | Must show | Where |
|---|---|---|
| Clear | Session, counters and budget unchanged; ten turns stay ten; page empty; late events ignored; focus; failure reported | `turn`, `http` and `browser` tests |
| Feedback | Forged, altered, expired, foreign, wrong-purpose and unsupported receipts refused; one row per receipt; no receipt without generated text | `turn` and `browser` tests |
| Screen | Works with no provider or database; missing screen never counts as safe | `turn`, `http` and `local-only` tests |
| References | Unclear numbers are asked about, in three languages; the EVAL expectations are unchanged | `references` and `turn` tests |
| Page | Every axe finding level, headings, target sizes, linked errors, distinct endings, manual retry, search results | `browser` tests |
| Corpus | The full-text index is not locked and drift is found; reviewer rules | `corpus` tests |

## Evidence

Record commit, command, environment, result and artifact. Report skipped checks as not executed. Never use real conversations.
