# G1-F report: local technical feasibility

## 1. Executive summary

**The architecture is workable, but the G1 specification should not be frozen as written.** All eight experiments ran locally with synthetic data, no cloud resources and no spending. They found 19 issues: none critical, five high.

The core held up. Rejected guidance never reached the reader, verse references resolved correctly, and parallel reservations never broke the cap. Four things did not:

1. **The daily budget can be exceeded.** Settlement cannot identify a reservation or charge a cancelled call, and 200 Neurons is not a worst case (FEAF-004, FEAF-006).
2. **The support page did not open offline** in two of three browser engines (FEAF-013).
3. **Search text can end up in platform traces** because it is in the URL (FEAF-010).
4. **The published search reads 12 times the allowed rows** (FEAF-002).

A correction for each was built and passed locally. The budget and tracing changes need the owner. Deployed CPU time, real models and real scripture remain untested.

## 2. Environment and baseline verification

- Baseline `aea519668090dbe51e8ca66f96aa6418b6caba5d` on `docs/g1-spec-reconciliation`. PR #1 was open, draft and unmerged. `main` was `201f24d`.
- Work was done in a separate worktree on `experiments/g1-f-local-feasibility`.
- macOS 27.2.1, Apple M1, 8 GB; Node 24.16.0; Wrangler 4.177.0; workerd 2026-12-17; Chromium 156, Firefox 157, WebKit 27.2.

Final validation, run on the committed files:

| Command | Exit | Result |
|---|---|---|
| `npm run typecheck` | 0 | Strict, two configurations |
| `npm run lint` | 0 | 28 files |
| `npm run build` | 0 | Dry run, nothing uploaded |
| `npm test` | 0 | 52 passed, 0 failed, 0 skipped, then the benchmark |
| `npm audit` | 0 | 0 known vulnerabilities |
| `gitleaks git --staged` | 0 | No leaks in the staged text, 324 KB; the two screenshots were checked by eye |
| `python3 scripts/check_docs.py` | 0 | 39 documents. It covers the root and `docs/`, not this folder; links here were checked separately |
| `git diff --cached --check` | 0 | Clean |

The first `npm run build` runs were outside the network block with Wrangler's default telemetry on, so anonymous tool-usage data may have reached Cloudflare. It is now off in `wrangler.jsonc`. No server or test run could reach the internet.

## 3. Toolchain decisions

| Choice | Reason |
|---|---|
| Hono 5.0.5, Zod 4.6.7 | Named in the specifications |
| `node:test` and native TypeScript in Node 24 | No test framework or build step needed |
| Playwright-core 1.64.0 | Matches the browsers already installed; no download |
| Biome 2.6.12, TypeScript 7.1.2 strict | One tool for lint and format, plus types |

Versions are exact and locked. The packages use permissive licences, except the LGPL-3.0 `libvips` files that Miniflare brings in for development only.

## 4. Experiment methodology

Each published rule was built as written and attacked, then the proposed correction was put through the same attack. The mock provider keeps its own count of what it billed, so a budget that under-reports is caught. SQL is read directly from `docs/DATA_MODEL.md`. Tests named `FEAF-…` pass when the defect reproduces, so **a green run does not mean the published design passed**. Interpretations of unclear criteria are in the [ledger](EXECUTION_LEDGER.md#interpretations).

## 5. FEA-02 results

`PASS_LOCAL`. The full stack ran with no login and no outbound network. Workers AI, Vectorize and Turnstile have no local version and were mocked. See the [binding table](EXPERIMENT_MATRIX.md#fea-02-local-development).

## 6. FEA-01 results

Computation `PASS_LOCAL`; whole request `INCONCLUSIVE`; deployed P99 `DEFERRED_CLOUD`. **This does not show that the deployed 8 ms target is met.**

| Measurement, maximum-size Devanagari turn | P50 | P95 | P99 |
|---|---|---|---|
| Computation only, Node, 1,000 runs | 0.31 ms | 0.38 ms | 0.42 ms |
| Computation only, workerd, average of 20, 50 groups | 0.25 ms | 0.30 ms | 0.30 ms |
| Whole request, elapsed time, 600 runs | 8.0 ms | 10.3 ms | 11.9 ms |

- First call after a restart: 3 to 4 ms in workerd.
- Process CPU per whole request: 9.2 ms on average, and 3.3 ms for a health check. The remaining 5.9 ms includes SQLite, streaming and session work. How much of it Cloudflare would bill is unknown, so this is the first thing to measure when deployed.

## 7. FEA-03 results

`PARTIAL_LOCAL` as published, `PASS_LOCAL` corrected. The schema, constraints and Devanagari tokenizer work on local D1. The quoting rule fails on a NUL character (FEAF-003), and the named integrity check misses drift (FEAF-017).

## 8. FEA-04 results

`FAIL_LOCAL` as published, `PASS_LOCAL` corrected. All 1,401 references were correct.

| Query | Rows read, published | Rows read, corrected |
|---|---|---|
| Verse by printed number | 3,508, full scan | 11 |
| Search, ordinary English sentence | 12,426 | 119 |
| Search, one common word | 4,956 | 119 |
| Whole turn, 100 turns | Not measured | 154 median, 392 maximum |

## 9. FEA-09 results

Emission `PASS_LOCAL`; disconnect and timeouts `FAIL_LOCAL`. No rejected segment appeared in 20 scripted paths or 400 random plans. A disconnect goes unnoticed until the next write (FEAF-007), and stage limits exceed the request limit (FEAF-014). With simulated delays, validating the whole answer was faster than per segment, about 610 ms against 860 ms, and used fewer calls.

## 10. FEA-11 results

Parallel reservation `PASS_LOCAL`; settlement and reservation size `FAIL_LOCAL`; ledger correction `PASS_LOCAL`.

| Test, cap 8,000 Neurons | Published | Corrected |
|---|---|---|
| 200 parallel reservations, 20 runs | At most 8,000 | At most 8,000 |
| 200 parallel whole turns, 20 runs | 40 served, 160 refused each | Not run |
| Every turn settled twice | 11,850 used, 7,900 recorded | 7,950 used and recorded |
| 300 cancelled turns | 12,082 billed, 1,445 recorded | 5,477 billed, 7,727 recorded |
| Worst-case text | 16,527 billed, 8,000 recorded | 7,851 billed and recorded |

After `kill -9` during 10 turns, all 10 reservations were still held.

## 11. FEA-12 results

`PARTIAL_LOCAL` as first built, `PASS_LOCAL` corrected. All 22 failure modes ended once, invented no citation and kept support reachable. The offline support page failed in Chromium and WebKit until corrected (FEAF-013).

## 12. FEA-14 results

`FAIL_LOCAL` for search by URL; other tested controls `PASS_LOCAL`. Messages, history and feedback text were found in no log, database, trace or error. Results by threat are in the [matrix](EXPERIMENT_MATRIX.md#fea-14-privacy-and-security).

## 13. Requirement traceability

| Requirement | Result | Finding |
|---|---|---|
| TRD-01, TRD-16 streaming | Held, with contract changes | FEAF-007, 014 |
| TRD-04 limits and regeneration | Limits conflict | FEAF-014 |
| THR-19 false citation | Gap in the deterministic checks | FEAF-016 |
| TRD-09 verse references | Correct, inefficient | FEAF-001, 002, 009 |
| TRD-12, CST-02, CST-03 budget | **Not met as published** | FEAF-004, 006, 011, 012 |
| TRD-13 abuse prevention | Held with mock Turnstile | — |
| TRD-14, SAF-03, PRD-06 support | **Not met offline as first built** | FEAF-008, 013 |
| TRD-15 CPU | Supported locally, unproven deployed | — |
| PRV-01 no private text in logs | **Not met for search by URL** | FEAF-010 |
| PRV-05, SEC-01, SEC-04, SEC-05 | Held | — |
| SEC-03 injection | Not met for NUL | FEAF-003 |

## 14. Failed assumptions

1. "One conditional `UPDATE` keeps spending within the cap." True for reserving, false once settlement is included.
2. "200 Neurons covers the worst case." Not for every legal request.
3. "The Worker aborts provider calls on disconnect." Only at its next write.
4. "The Worker has no write path to the corpus."
5. "The support page loads offline." Not when the cached address redirects.
6. "Redaction keeps queries out of traces." Not in the local runtime.
7. "Safety support is never refused because of quota or bot check." Not for indirect signals.

## 15. Architecture correction proposals

All 19 are in [ARCHITECTURE_FINDINGS.md](ARCHITECTURE_FINDINGS.md). Suggested order:

| Order | Change | Findings |
|---|---|---|
| 1 | Replace the budget counter with a reservation ledger and size reservations from the prompt | FEAF-004, 006, 012 |
| 2 | Fix the offline support rule and the wording of invariant 10 | FEAF-013, 008 |
| 3 | Move search to POST and decide on tracing | FEAF-010 |
| 4 | Change the index, search query, tokens and corpus triggers | FEAF-001, 002, 003, 005, 017 |
| 5 | Tighten the stream, reference and output rules | FEAF-007, 009, 014, 016 |
| 6 | Record the low-severity limits | FEAF-011, 015, 018, 019 |

## 16. Deferred experiments

| Item | Needs first |
|---|---|
| FEA-01 deployed CPU and memory | Owner approval, confirmed Workers Free account (OD-02) |
| FEA-03 remote D1 and full-text search | As above |
| FEA-04 remote D1 `rows_read` | As above |
| FEA-05 multilingual retrieval | Cleared sources (COR-01), cloud approval |
| FEA-06 live embeddings | FEA-05, inference approval |
| FEA-07 live models | Cleared sources, inference approval |
| FEA-08 groundedness with a real model | FEA-07, human reviewers |
| FEA-09 live inference streaming | Inference approval |
| FEA-10 quota reconciliation | FEA-07, read access to provider usage |
| FEA-11 remote D1 concurrency | Cloud approval, FEAF-004 decision |
| FEA-13 measured cost per turn | FEA-08 |
| FEA-14 platform logs and traces | Cloud approval, FEAF-010 decision |

## 17. Remaining blockers

- Owner decisions on FEAF-004, 006, 008 and 010.
- A qualified safety reviewer for FEAF-008.
- The Cloudflare account is still unverified, and no scripture source is cleared.
- This work has had no independent review.

## 18. Recommended next assignment

**G1-R: specification correction and independent review.** Apply the accepted findings to the G1 branch, add an ADR for the reservation ledger, and have someone other than this author check the evidence. Accept when each finding is applied, rejected or deferred with a reason, `python3 scripts/check_docs.py` passes, and `npm test` here is reproduced by the reviewer.

## 19. Gate recommendation

- Local technical feasibility: **CONDITIONALLY SUPPORTED**, on the high-severity corrections.
- G1 specification freeze: **CORRECTIONS REQUIRED**.
- G2 production implementation: **NO-GO — owner authorization required**.
