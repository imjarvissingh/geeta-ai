# G1-C correction report — Geeta AI

Version: 0.1 | Status: For coordinator freeze review | Date: 2026-12-24 | Author: Claude Code

## Result

All 26 findings from the feasibility run ([pull request 2](https://github.com/imjarvissingh/geeta-ai/pull/2)) and the independent audit ([pull request 3](https://github.com/imjarvissingh/geeta-ai/pull/3)) have one disposition. The four directions in [G1_R_APPROVAL](G1_R_APPROVAL.md) are written into the specification as ADR-016 to ADR-019.

| Disposition | Count |
|---|---|
| `APPLIED_IN_SPEC` | 13 |
| `APPLIED_WITH_CONDITIONAL_VERIFICATION` | 10 |
| `PARTIALLY_APPLIED` | 1 |
| `DEFERRED_CLOUD` | 1 |
| `DEFERRED_CORPUS` | 1 |
| `DEFERRED_EXPERT_REVIEW`, `REJECTED_WITH_EVIDENCE` | 0 |

"Applied" means the specification now says the right thing. Nothing has been implemented.

## Dispositions

Severity is the audit's. "Cleared" means the finding no longer blocks a freeze.

| ID | Source | Severity | Disposition | Changed documents and sections | Requirements | Regression | Remaining dependency | Freeze impact | Release impact |
|---|---|---|---|---|---|---|---|---|---|
| FEAF-001 | G1-F | MEDIUM | `APPLIED_IN_SPEC` | DATA_MODEL: Corpus schema, Exact references and search | TRD-08, TRD-09 | Index plan and row count in FEA-04 | Remote D1 | Cleared | None |
| FEAF-002 | G1-F | HIGH | `APPLIED_WITH_CONDITIONAL_VERIFICATION` | DATA_MODEL: Exact references and search; COST_MODEL: Other limits | TRD-10, SEC-03 | Ordered IDs against a full sort; EVAL-193, EVAL-194 | Remote D1; order of equal scores; real corpus | Cleared | FEA-03, FEA-05 |
| FEAF-003 | G1-F | MEDIUM | `APPLIED_IN_SPEC` | DATA_MODEL: Exact references and search; THREAT_MODEL: THR-03 | SEC-03, PRV-01 | Hostile, NUL and combining input; no database text in errors | None local | Cleared | FEA-14 |
| FEAF-004 | G1-F | HIGH | `APPLIED_WITH_CONDITIONAL_VERIFICATION` | DATA_MODEL: Budget ledger; COST_MODEL: Budget controls; AI_BEHAVIOR: ports; ARCHITECTURE: invariant 7; ADR-016 | TRD-12, CST-02, CST-03, EVL-09 | EVAL-177 to EVAL-180, EVAL-183; TEST_PLAN contract | Remote D1; provider usage fields | Cleared | FEA-10, FEA-11 before inference |
| FEAF-005 | G1-F | MEDIUM | `APPLIED_IN_SPEC` | ARCHITECTURE: invariant 8; DATA_MODEL: Keeping the corpus unchanged; THREAT_MODEL: THR-02 | TRD-02, LIC-03 | Request-path scan; tamper test | A read-only D1 permission, if offered | Cleared | None |
| FEAF-006 | G1-F | HIGH | `APPLIED_WITH_CONDITIONAL_VERIFICATION` | COST_MODEL: Reservation size, Capacity; TRD: Request limits; ADR-017 | TRD-12, CST-02, CST-04 | EVAL-181, EVAL-182; fake that bills above the reservation | Model, price, reasoning, tokenizer | Cleared | FEA-10, FEA-13 before inference |
| FEAF-007 | G1-F | MEDIUM | `APPLIED_WITH_CONDITIONAL_VERIFICATION` | API_CONTRACT: Stream rules | TRD-04, TRD-16 | Disconnect at the chosen 2 s interval | 2 s untested; deployed cancellation | Cleared | FEA-09 |
| FEAF-008 | G1-F | HIGH | `APPLIED_WITH_CONDITIONAL_VERIFICATION` | SAFETY: Safety states; API_CONTRACT: Safety states, Order of work; ARCHITECTURE: invariant 10; UX_SPEC: state table; PRD: PRD-06; ADR-018 | SAF-02, SAF-03, SAF-12, PRD-06 | EVAL-186 to EVAL-188 | Qualified review of policy, wording and residual gap | Cleared | **Blocks public release**, SFT-01 |
| FEAF-009 | G1-F | MEDIUM | `PARTIALLY_APPLIED` | DATA_MODEL: Reference grammar; TRD: TRD-09 | TRD-09, PRD-02 | EVAL-025 to EVAL-042, EVAL-190 to EVAL-192 | Implemented parser; four uncued sentences; language review | TRD-09 stays open | FEA-04 |
| FEAF-010 | G1-F | HIGH | `APPLIED_WITH_CONDITIONAL_VERIFICATION` | API_CONTRACT: POST /api/verses/search; PRIVACY: Observability; DEVOPS: Observability settings; THREAT_MODEL: THR-12; ADR-019 | PRV-01, EVL-08 | EVAL-189; TEST_PLAN contract | Deployed logs, traces, provider retention | Cleared | FEA-14 |
| FEAF-011 | G1-F | MEDIUM | `DEFERRED_CLOUD` | COST_MODEL: Day boundary; RISKS: R-16 | CST-03 | Settles on the reserving day; midnight burst | The provider's real reset | None | FEA-10 |
| FEAF-012 | G1-F | MEDIUM | `APPLIED_IN_SPEC` | API_CONTRACT: error codes; COST_MODEL: Refusals; UX_SPEC: state table | TRD-12, PRD-10 | EVAL-184 | Retry interval is provisional | Cleared | None |
| FEAF-013 | G1-F | HIGH | `APPLIED_IN_SPEC` | ARCHITECTURE: invariant 5; UX_SPEC: Offline support page; PRIVACY: PRV-05; TRD: TRD-14 | TRD-14, SAF-03, PRV-05 | EVAL-197, three browser engines | Production asset hosting | Cleared | FEA-12 |
| FEAF-014 | G1-F | MEDIUM | `APPLIED_IN_SPEC` | API_CONTRACT: Shared deadline; TRD: TRD-04 | TRD-04, PRD-10 | EVAL-196 | 12 s minimum is provisional | Cleared | FEA-09 |
| FEAF-015 | G1-F | LOW | `APPLIED_IN_SPEC` | TRD: Request limits; API_CONTRACT: error codes | SEC-08, TRD-01 | Escaped Hindi body returns `PAYLOAD_TOO_LARGE` | None | None | None |
| FEAF-016 | G1-F | MEDIUM | `APPLIED_IN_SPEC` | AI_BEHAVIOR: Kinds of generated text, Evidence controls; ARCHITECTURE: invariant 2; THREAT_MODEL: THR-19 | TRD-11, EVL-05 | EVAL-195 | Whether evidence supports a claim: FEA-08 | Cleared | FEA-08 |
| FEAF-017 | G1-F | LOW | `APPLIED_IN_SPEC` | DATA_MODEL: Exact references and search | TRD-02 | Tamper test | Remote D1 | None | None |
| FEAF-018 | G1-F | LOW | `DEFERRED_CORPUS` | DATA_MODEL: Hindi spelling variants; RISKS: R-17 | TRD-10, EVL-04 | Per-language recall in FEA-05 | Cleared text, language reviewer | None | Blocks any Hindi recall claim |
| FEAF-019 | G1-F | LOW | `APPLIED_IN_SPEC` | DEVOPS: Environments | TRD-13 | WebKit session test over local HTTPS | None | None | None |
| G1R-001 | G1-R | HIGH | `APPLIED_IN_SPEC` | COST_MODEL: What the ledger does and does not promise; DATA_MODEL: Budget ledger | TRD-12, CST-02, EVL-09 | EVAL-180 | How often providers exceed a request's maximum | Cleared | FEA-10 |
| G1R-002 | G1-R | HIGH | `APPLIED_WITH_CONDITIONAL_VERIFICATION` | COST_MODEL: Settlement rules; DATA_MODEL: `settle` | TRD-12, CST-02 | EVAL-177 to EVAL-179 | Provider usage on cancelled calls | Cleared | FEA-10 |
| G1R-003 | G1-R | MEDIUM | `APPLIED_IN_SPEC` | API_CONTRACT: Counters; DATA_MODEL: Session counters | TRD-13, SEC-08 | EVAL-185 | None | Cleared | None |
| G1R-004 | G1-R | HIGH | `APPLIED_WITH_CONDITIONAL_VERIFICATION` | COST_MODEL: Reservation size, Stages; ADR-017 | TRD-12, CST-04 | EVAL-181; large-evidence fixture | As FEAF-006 | Cleared | FEA-13 |
| G1R-005 | G1-R | MEDIUM | `APPLIED_WITH_CONDITIONAL_VERIFICATION` | DATA_MODEL: Exact references and search | TRD-10 | EVAL-193, EVAL-194 | Review of the negation list; Hindi text | Cleared | FEA-05 |
| G1R-006 | G1-R | LOW | `APPLIED_IN_SPEC` | DATA_MODEL: Budget ledger; PRIVACY: Data inventory by boundary | TRD-12, PRV-02 | Retention keeps open and disputed rows | LR-01 may change the period | Cleared | None |
| G1R-007 | G1-R | MEDIUM | `APPLIED_WITH_CONDITIONAL_VERIFICATION` | DEVOPS: Observability settings; PRIVACY: Observability | PRV-01 | Settings check; canary | Deployed behaviour | Cleared | FEA-14 |

## Corrected invariants

Numbers are those in [ARCHITECTURE](ARCHITECTURE.md).

| No. | Previous statement | Why it was wrong | Corrected statement | Still to verify |
|---|---|---|---|---|
| 5 | Support loads with the Worker, D1 and inference all unavailable | A redirected cached copy failed in two browser engines, and a first offline visit has no copy | Loads without them; without a network only after caching | Production hosting |
| 7 | Reserved cost never exceeds the daily cap | A report above the reservation takes recorded use to 8,130 of 8,000 | Admission stays inside the cap; recorded use never falls; overage stops guidance | FEA-10, FEA-11 |
| 8 | The Worker has no write path to the corpus | The binding can run any SQL | No request path contains a write statement; the binding holder is trusted | Request-path scan |
| 10 | Safety support is never refused for quota, limits or bot check | Indirect distress was refused and never assessed | Static support and the screen never depend on them; a missing assessment is stated | SFT-01 |

Invariants 2 and 6 were widened: explanations need evidence, and the no-text rule now covers URLs, traces and the ledger.

## Ambiguities resolved

| Question | Resolution |
|---|---|
| A settled ID "ignores a later settle", but use is "the maximum reported" | Equal or lower reports change nothing. A higher reliable report raises recorded use, in any state |
| What a zero report means after a call started | Treated as missing: the full reservation is charged |
| Whether an overage stops only that day | It stops guidance on every day until a maintainer reconciles it |
| Which calls the 40 s deadline covers | All of them. Per-stage values are ceilings, not a sum |
| Error name for a provider outage | The existing `UNAVAILABLE` is kept |

## Corrections to earlier evidence

- The feasibility report said the faster search returned the same top 20. That held for one sentence. In this check, 3 of 8 English queries returned 17 to 19 of the same 20, because equal scores were cut in a different order. Assigning chunk row IDs in reading order removed the difference.
- Removing words was never needed for cost. Without the stop list the query still reads 119 rows.
- EVAL-160 and EVAL-161 assumed a fixed 200 Neuron reservation. Their inputs now say so; their expected results are unchanged.

## Targeted checks

Disposable scripts, not committed. They test the text of this specification with synthetic data. None is a test of an application, of Cloudflare or of a real provider.

| Check | Result | Limit |
|---|---|---|
| Ledger statements copied from [DATA_MODEL](DATA_MODEL.md#budget-ledger) | 15 of 15 passed: settlement order, missing and zero use, overage and stop, extension, cap reduction, abandoned rows, retention, midnight, 10 runs of 200 parallel staged turns, 5,000 random histories against a model | Local SQLite 3.55, simulated use |
| Search rows read and order | 119 rows for five queries on local D1; ordered IDs matched a full sort for 1,000 of 1,000 random English queries on SQLite | Synthetic text, almost no Hindi |
| Negation | Kept, and changes the ranking, in one English and one Hindi pair | Not a relevance result |
| Index integrity | Plain check passed on a tampered row; comparing check rejected it | SQLite only |
| Reference grammar | 27 cases that carry a cue were read as expected, and 4 that are not references were left alone; no false match in 20 number phrases or in any other case. Four uncued sentences that name a verse are missed: EVAL-077, EVAL-079, EVAL-080, EVAL-099 | A pattern check, not the parser |
| Port interfaces | TypeScript strict mode, no errors | Types only |
| Diagrams | All 12 parse | Syntax only |
| Documentation checker | Passed, and still rejected 8 of 8 seeded errors; its rules were not changed | Structure, not meaning |
| Evaluation set | 176 original cases kept, 2 inputs clarified, 21 added, none executed | Integrity only |

## Evidence limits carried forward

- The 52 feasibility tests and 10 audit tests describe the **earlier** design, and many pass by reproducing its defects.
- Memory grew from 349 to 837 MB during the local run. The harness kept records, so this is neither a proven leak nor ruled out.
- Local CPU timings do not show that a deployed request stays within 10 ms.
- Semgrep reported 4 findings that could not be opened, and its community rules returned HTTP 403. Only limited local patterns ran. No claim of zero vulnerabilities is made.
- Repository CI checks documents only. It does not run either experiment suite.

## Freeze checklist

- [x] Every finding has one disposition.
- [x] Owner directions recorded, with ADRs.
- [x] No fixed reservation, guaranteed cap, GET search or verified capacity claim remains in force.
- [x] Requirement IDs and the 176 original case IDs preserved.
- [x] `G0_APPROVAL.md` and `RESEARCH_REPORT.md` unchanged.
- [ ] Coordinator accepts the dispositions.
- [ ] TRD-09 parser verified. Does not block a freeze if accepted as open.

Freezing the specification does not authorize G2.
