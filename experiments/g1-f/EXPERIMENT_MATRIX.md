# Experiment matrix — G1-F

Shared by every record: baseline `aea519668090dbe51e8ca66f96aa6418b6caba5d`; macOS 27.2.1, Apple M1, 8 GB; Node 24.16.0; Wrangler 4.177.0; workerd 2026-12-17; synthetic data only; outbound network denied to the servers. Raw evidence is in `evidence/`. Reproduce with `node scripts/setup.ts` once, then the command shown. Acceptance criteria are those of [FEASIBILITY_PLAN](../../docs/FEASIBILITY_PLAN.md).

Classes: `PASS_LOCAL`, `FAIL_LOCAL`, `PARTIAL_LOCAL`, `INCONCLUSIVE`, `DEFERRED_CLOUD`.

| ID | Requirements | Published design | With tested correction | Cloud part |
|---|---|---|---|---|
| FEA-02 | None directly; every other experiment depends on it | `PASS_LOCAL` | — | None required |
| FEA-01 | TRD-15 | Computation `PASS_LOCAL`; whole request `INCONCLUSIVE` | — | `DEFERRED_CLOUD` |
| FEA-03 | TRD-09, SEC-03 | `PARTIAL_LOCAL`: hostile text fails on NUL | `PASS_LOCAL` | `DEFERRED_CLOUD` |
| FEA-04 | TRD-09 | `FAIL_LOCAL`: full scan and 12,426 rows | `PASS_LOCAL` | `DEFERRED_CLOUD` |
| FEA-09 | TRD-01, TRD-16 | Emission `PASS_LOCAL`; disconnect and timeouts `FAIL_LOCAL` | Disconnect `PASS_LOCAL`; timeouts not tested | `DEFERRED_CLOUD` |
| FEA-11 | TRD-12, SEC-08, CST-02, CST-03 | Parallel reservation `PASS_LOCAL`; settlement and size `FAIL_LOCAL` | `PASS_LOCAL` | `DEFERRED_CLOUD` |
| FEA-12 | PRD-06, PRD-10, TRD-04, TRD-14, SAF-03 | `PARTIAL_LOCAL`: offline support failed in two engines | `PASS_LOCAL` | None required |
| FEA-14 | PRV-01, PRV-05, SEC-01, SEC-04, SEC-05, TRD-13 | `FAIL_LOCAL`: search text kept in traces | `PASS_LOCAL` with POST search | `DEFERRED_CLOUD` |

## FEA-02 Local development

- **Objective and hypothesis.** The stack starts, binds, seeds, tests and stops with no account.
- **Fixtures.** Seeded databases, test page. **Command.** `node --test tests/fea02.test.ts`
- **Expected.** Works without login. **Observed.** Started in 0.9 s and stopped in 0.05 s with an empty home folder and no outbound network. State survived `kill -9`.
- **Evidence.** `fea02.json`, `setup.json`. **Limitations.** One operating system. The network block is macOS only.

| Binding | Local implementation | Remote access required | Limitations |
|---|---|---|---|
| D1: `CORPUS`, `CORPUS_NEXT`, `OPS` | SQLite through Miniflare | No | No network delay or service limits; reads inside the full-text index not counted |
| Static assets | Wrangler asset server | No | Redirects `/support.html` to `/support` |
| Rate limits | In-memory counter | No | Exact locally; the deployed one is per location and approximate |
| `SESSION_KEY`, `HOOK_KEY` | Test values on the command line | No | Secret storage not tested. `HOOK_KEY` guards the harness's own test routes and is not part of the design |
| Workers AI | **Mocked in code, no binding** | Yes, always | No local version exists |
| Vectorize | **Mocked in code, no binding** | Yes, always | No local version exists |
| Turnstile | **Mocked in code** | Yes, for real checks | Single use and hostname rules imitated |

- **Impact.** Local-first development is workable. **Next.** Keep the no-network rule in the real test setup.

## FEA-01 Workers runtime and CPU

- **Objective and hypothesis.** One worst-case turn needs well under 8 ms of CPU at P99.
- **Fixtures.** 1,500 characters plus four 500-character history items of Devanagari, four verse bundles, one regeneration. **Command.** `node scripts/bench.ts`, alone.
- **Expected.** Local headroom; the pass itself is defined for deployment only.
- **Observed.** Results are in [the report](G1_F_REPORT.md#6-fea-01-results). The computation has large headroom. A whole request costs 9.2 ms of process CPU on average, of which a bare health check accounts for 3.3 ms.
- **Evidence.** `fea01.json`. **Limitations.** An M1 is not Cloudflare hardware. Process CPU includes SQLite and Wrangler's proxy, which the platform may not bill to the Worker. Memory of the two processes rose from 349 to 837 MB over 2,600 requests; the harness keeps up to 5,000 traces and the runtime keeps its own, so this is `INCONCLUSIVE` and not evidence of a leak or of its absence.
- **Impact.** No reason to change the architecture. **Next.** Measure deployed P99 and memory first when a cloud account is approved.

## FEA-03 D1 and FTS5

- **Objective and hypothesis.** The published schema and tokenizer work on D1 and treat hostile text as text.
- **Fixtures.** 701 verses, 3,503 passages, 25 hostile strings. **Command.** `node --test tests/fea03-04.test.ts`
- **Expected.** कुरु does not match करु; `karmany` matches `karmaṇy`; hostile strings are literals.
- **Observed.** The first two held and all seven constraint checks refused bad rows. NUL broke the published quoting rule: FEAF-003. The integrity check missed drift: FEAF-017. Spelling variants missed: FEAF-018.
- **Evidence.** `fea03-04.json`. **Limitations.** Synthetic words say nothing about search quality on scripture.
- **Impact.** Schema stands; query building changes. **Next.** Repeat on remote D1.

## FEA-04 Schema and query performance

- **Objective and hypothesis.** All references resolve; at most 1,000 rows per turn; no full scan.
- **Fixtures.** 1,401 edition references across both numbering schemes. **Command.** As FEA-03.
- **Observed.** All 1,401 correct. Published lookup scans 3,508 rows, FEAF-001; published search reads 12,426, FEAF-002. Corrected: 154 rows at the median and 392 at most over 100 turns.
- **Evidence.** `fea03-04.json`, `references.json`. **Limitations.** Local latency was recorded beside other tests and is indicative only.
- **Impact.** One index and one query change. **Next.** Confirm `rows_read` on remote D1.

## FEA-09 Streaming

- **Objective and hypothesis.** No unvalidated text is sent and every malformed stream is handled.
- **Fixtures.** 20 scripted paths, 400 seeded plans, 1-byte network chunks, slow reader. **Command.** `node --test tests/fea09.test.ts tests/unit.test.ts`
- **Observed.** No rejected segment in the raw bytes. The gate refused forged, copied, reordered and extra segments. All client stream rules passed. Disconnect: FEAF-007. Timeouts: FEAF-014.
- **Whole-answer against per-segment validation, simulated delays.** about 610 ms and 5 provider calls against 860 ms and 7. This supports whole-answer validation.
- **Evidence.** `fea09.json`, `sse-client.json`, `gate-first-run.json`. **Limitations.** Mock validator, so nothing here shows that a real one judges correctly.
- **Impact.** The emission design stands. **Next.** Shorter heartbeat, shared deadline, then a live model.

## FEA-11 Concurrency

- **Objective and hypothesis.** The daily cap is never exceeded in 20 runs.
- **Fixtures.** 200 parallel calls and 200 parallel turns, 20 runs each; seeds 1 to 20 and 11 to 13. **Command.** `node --test tests/fea11*.test.ts`
- **Observed.** Reservation held every time. Settlement and size did not: FEAF-004, FEAF-006. Also FEAF-011 and FEAF-012. The per-reservation ledger held in every case, including double settlement, duplicate IDs, overage and three random histories.
- **Evidence.** `fea11-guard.json`, `fea11-parallel.json`, `fea11-turns.json`. **Limitations.** Local D1 is one process, so races across regions are not shown.
- **Impact.** The budget contract must change before implementation. No Durable Object is needed on this evidence. **Next.** Owner decision on FEAF-004 and FEAF-006.

## FEA-12 Failure and degraded modes

- **Objective and hypothesis.** Every failure ends once, honestly, with support reachable.
- **Fixtures.** 22 failure modes, three browser engines. **Command.** `node --test tests/fea12.test.ts tests/browser.test.ts`
- **Observed.** All 22 ended with one final event or error and no invented citation. The support page and the deterministic safety route worked in each. Offline support failed in Chromium and WebKit, FEAF-013; corrected and passed in all three. Contract gaps: FEAF-008.
- **Evidence.** `fea12.json`, `browser.json`, `screens/`. **Limitations.** Safety signals are made-up words and prove routing only.
- **Impact.** Offline support needs a precise rule and a release test. **Next.** Safety reviewer decides FEAF-008.

## FEA-14 Privacy and security

- **Objective and hypothesis.** No canary is found and every listed threat test passes.
- **Fixtures.** Canaries in 12 request types, 100 visitors, forged cookies, hostile origins and payloads. **Command.** `node --test tests/fea14.test.ts tests/browser.test.ts`
- **Observed.** Body text was found nowhere; a planted value proved the search works. URL text was kept by the trace store: FEAF-010.

| Threat | Result | What was tested |
|---|---|---|
| THR-03 injection | Failed as published, passed corrected | 25 hostile strings |
| THR-04 XSS | Passed | Hostile model output, inline script, three engines |
| THR-05 CSRF | Passed | Five wrong origins or content types; no CORS header |
| THR-06 session | Passed | Seven forged cookies, expiry, cap of 10 under parallel use |
| THR-07 Turnstile | Passed against a **mock** | Replay, wrong hostname, missing |
| THR-09 amplification | Passed | Size and shape limits; at most 7 provider calls in each failure mode |
| THR-10 oversubscription | Failed as published, passed corrected | See FEA-11 |
| THR-11 leakage | Passed | 100 parallel visitors, separate browser contexts, `no-store` |
| THR-12 logs | **Failed** for GET search | Logs, databases, trace store, errors |
| THR-17 service worker | Passed | Only six allow-listed paths cached |
| THR-18 local history | Passed | Off by default, clear works |
| THR-20 support availability | Failed as first built, passed corrected | Offline and server gone |

- **Evidence.** `fea14.json`, `browser.json`. **Limitations.** Not a security certification. THR-01, 02, 08, 13 to 16, 19 and 21 were not tested as threats here.
- **Impact.** Search moves to POST. **Next.** Platform log and trace check once deployed.
