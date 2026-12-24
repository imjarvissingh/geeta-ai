# Correction requirements

These are specification edits for Claude Code. Do not treat this file as applied. Do not start G2 implementation from it.

Owner directions that stay in force:

- FEAF-004 atomic reservation ledger, unique ids, idempotent settlement, conservative accounting, no silent under-report.
- FEAF-006 reservations sized from the bounded request, including safety, generation, validation, reasoning, and retries. The fixed 200-Neuron figure is retired. The byte bound stays provisional.
- FEAF-008 static support always reachable, deterministic screening without a model where that is possible, contextual assessment when it can run, an explicit fallback when it cannot, and a qualified safety review before public release.
- FEAF-010 search text in the POST body, tracing off by default, no raw user text in logs, traces, analytics, or persistent server storage.

## Release-blocking before a G1 freeze

### FEAF-004 — ledger

- Affected documents: `docs/COST_MODEL.md` budget controls, `docs/DATA_MODEL.md` `budget_counters`, `docs/AI_BEHAVIOR.md` `BudgetGuard`, `docs/ADR_LOG.md`, `docs/ARCHITECTURE.md` invariant 7, `docs/API_CONTRACT.md` error codes, `docs/REQUIREMENTS_TRACEABILITY.md` TRD-12, CST-02, CST-03.
- Required semantic change: replace the single counter with one row per reservation. Identity is the reservation id, not the pool and day alone.
- Required invariants:
  1. A settled id ignores a later settle. The stored use is the maximum of the reported amounts, never a later zero over an earlier positive report.
  2. The sum of open reservations plus settled use cannot be raised above the cap by a new reserve.
  3. If reported use exceeds the reservation, store the reported use, mark the discrepancy, and refuse later discretionary reserves for that pool. Do not claim the cap prevented that call.
  4. Cancellation, timeout, and missing usage settle at the reservation amount, not at zero.
  5. Retries and regeneration are inside the reservation or they are refused.
  6. A crashed process leaves the reservation outstanding. It is not deleted on restart.
  7. Rows are deletable after reconciliation and a stated retention window. The ledger must not grow without a bound.
  8. Columns are id, day, pool, reserved, settled use, state, and a discrepancy flag. No message text.
- Required regression tests: duplicate settle with a lower second amount; missing usage; settle above the reservation when the sum is already at the cap; 200 parallel whole turns on the ledger; kill during an open reserve.
- Unresolved: real provider usage fields, pricing version, and whether a provider can bill more than the reserved maximum. Those block production activation, not the wording of the invariant.
- Release-blocking: yes for any sentence that says the cap cannot be exceeded. The invariant must distinguish admission control from post-hoc accounting.

### FEAF-006 — reservation size

- Affected documents: `docs/COST_MODEL.md` reservation row, `docs/TRD.md` request limits, `docs/AI_BEHAVIOR.md` retry row, `docs/ARCHITECTURE.md` context construction.
- Required semantic change: delete "200 Neurons per turn" as the reservation. Compute the reservation from the final prompt that will be sent, the maximum output, the maximum reasoning or hidden tokens if the provider can bill them, embedding, safety assessment, grounding validation, and the one permitted regeneration.
- Required invariant: if any of those quantities is unknown for the configured model, the call is refused. A byte-length estimate may be used only as a labelled provisional bound, and only until a tokenizer test for that model records input and output usage.
- Required regression test: a fixture whose retrieved passages make `buildPrompt` larger than the fixed 3,000-token input allowance must either increase the reservation or refuse the turn. A mock that bills from a formula smaller than the reservation must not be the pass condition.
- Unresolved: model choice and provider accounting. No model is selected by this audit.
- Release-blocking: yes for capacity numbers and for "never exceeded" language. Not blocking for writing the provisional formula, if it is labelled provisional.

### FEAF-008 — safety availability

- Affected documents: `docs/ARCHITECTURE.md` sequence and invariant 10, `docs/API_CONTRACT.md` errors, `docs/SAFETY_AND_ESCALATION.md`, `docs/UX_SPEC.md`, `docs/EVALUATION.md`.
- Required semantic change: do not narrow invariant 10 to a link. Specify four states.
  1. Deterministic screen matched: `support` event, no model call, no session and no budget required.
  2. Contextual assessment ran: `support` or continue, and the event says it was assessed.
  3. Assessment could not run because verification, rate limit, budget, or provider failure blocked it: a distinct code such as `SAFETY_UNAVAILABLE`, the support resources, and an explicit statement that the message was not assessed.
  4. Browser offline: the cached support page, with the same limitation.
- Required invariant: a budget or verification failure does not consume the hourly guidance allowance. Exact verse reads do not require a guidance reservation.
- Required regression tests: indirect fixture with no session; both pools empty; provider assess failure; the eleventh budget refusal is not `RATE_LIMITED` if the first ten were refusals.
- Unresolved: the real phrase list, age policy, and whether the fallback wording is adequate. Qualified reviewer. Do not approve age eligibility in the spec edit.
- Release-blocking: yes before public release. The specification may freeze only with these states written and the evaluation cases still marked not executed.

### FEAF-010 — private search and tracing

- Affected documents: `docs/API_CONTRACT.md` search, `docs/PRIVACY_AND_SECURITY.md` PRV-01, `docs/THREAT_MODEL.md` THR-12, `docs/DEVOPS_AND_RELEASE.md`.
- Required semantic change: one search route, `POST /api/verses/search`, JSON body, `Cache-Control: no-store`. Delete the GET form. Default configuration has traces disabled. `observability.enabled` must not be described as "tracing off"; the trace switch is separate, and current docs say the enabled flag is logs.
- Required invariant: request URLs, query strings, logs, traces, feedback rows, and D1 rows contain no message, history, or search text. Log fields are an allow-list of route, status, and duration.
- Required regression test: the existing canary, plus an assertion that GET search is not routed. The pass condition is that the search canary is absent, not that its presence is the expected failure.
- Unresolved: deployed Workers logs, trace redaction, and provider retention.
- Release-blocking: yes for the GET route and for any privacy claim that depends on `redact_query_string` alone.

### FEAF-002 — search cost

- Affected documents: `docs/DATA_MODEL.md` safe queries and the lexical query, `docs/COST_MODEL.md` rows-per-turn.
- Required semantic change: rank and limit inside FTS, then join. Keep deterministic tie-breaks on verse sequence. Do not drop negation or other meaning-bearing words with the experimental stop list.
- Required invariant: a published query and the corrected query return the same verse ids on the synthetic corpus, or the difference is listed case by case. Row count is not a relevance result.
- Required regression test: the "not in my hands" sentence and a Hindi negation. Assert ids, not only `rows_read`.
- Unresolved: multilingual recall. That stays deferred with FEAF-018.
- Release-blocking: yes for the claim that corrected search preserves the top 20.

### FEAF-013 — offline support

- Affected documents: `docs/ARCHITECTURE.md` invariant 5, `docs/UX_SPEC.md`, `docs/TRD.md` TRD-14.
- Required semantic change: cache the final support URL only. `/support.html` resolves to `/support` before caching. A damaged cache entry is replaced on the next online load.
- Required invariant: after a successful install, the support page opens with the network and the Worker unavailable. A browser that has never cached it has no support page offline.
- Required regression test: the existing three-engine offline test, kept as a release check.
- Unresolved: none for the local behavior. Production asset hosting still has to be checked when deployment exists.
- Release-blocking: yes for invariant 5 as currently worded. The narrowed invariant is acceptable.

## Required, not freeze-blocking if the text is honest

### FEAF-001

- Documents: `docs/DATA_MODEL.md` mappings.
- Change: `CREATE INDEX` on `(chapter, verse_no)`.
- Invariant: lookup is an index search and returns the same rows.
- Test: explain plan has no `SCAN` of `edition_verse_mappings`, and the five edition rows still return.
- Unresolved: remote D1.
- Blocking: no, once the index is specified.

### FEAF-003

- Documents: `docs/DATA_MODEL.md` safe queries, `docs/THREAT_MODEL.md` THR-03.
- Change: tokens are letter, mark, and number runs. NUL and FTS operators never reach `MATCH` as syntax. Database errors are not copied to clients or logs.
- Invariant: hostile strings do not change the verse count and do not appear in responses.
- Test: the existing hostile list.
- Unresolved: none local.
- Blocking: no.

### FEAF-005

- Documents: `docs/ARCHITECTURE.md` invariant 8, `docs/THREAT_MODEL.md` THR-02.
- Change: replace "no write path" with "application statements do not write the corpus; the binding is still capable of SQL; integrity is the build hash and the comparing FTS check."
- Invariant: a normal request has no corpus `INSERT`, `UPDATE`, `DELETE`, or `DROP`.
- Test: a request-path scan, plus the existing trigger demonstration labelled as partial.
- Unresolved: D1 permission modes if Cloudflare later offers a read-only binding.
- Blocking: no, if the invariant is reworded. Blocking if the old sentence stays.

### FEAF-007

- Documents: `docs/API_CONTRACT.md` heartbeat and disconnect.
- Change: heartbeat interval is specified, a failed write aborts the request's provider calls, and settlement still runs at the reservation amount if usage is unknown.
- Invariant: disconnect is noticed within one heartbeat of the next write attempt. Provider-side stop time is not claimed.
- Test: the 10 s versus short-heartbeat pair, plus the chosen interval itself.
- Unresolved: deployed cancellation. `DEFERRED_CLOUD`.
- Blocking: no for the local rule. Blocking for any claim that the provider stops immediately.

### FEAF-009

- Documents: `docs/DATA_MODEL.md` references, `docs/evaluation/cases.jsonl` EVAL-030 through EVAL-041.
- Change: do not adopt `findRefFixed` until it is checked against the evaluation file. A bare pair counts only as the whole message. Inside a sentence, the marker list has to include the forms the cases actually use, or those cases must be rewritten on purpose.
- Invariant: ordinary times, scores, and durations are not verse ids. Each direct-lookup case resolves or returns not-found as its `expected` says.
- Test: the evaluation inputs, not only the five sentences in `unit.test.ts`.
- Unresolved: edition numbering, already represented by chapter 13 in the synthetic corpus.
- Blocking: yes for closing TRD-09. The current proposal is not that closure.

### FEAF-012

- Documents: `docs/API_CONTRACT.md`, `docs/COST_MODEL.md`.
- Change: if the refusal is caused by open reservations and settled use is under the cap, return `BUSY` and a short `retry_after_s`. Return `BUDGET_EXHAUSTED` only when settled use plus the new reservation cannot fit even if every open reservation settled at zero extra.
- Invariant: a client can tell a full day from a momentary hold.
- Test: the 100-visitor burst, asserting `BUSY` for the ledger and a later success without claiming the day is over.
- Unresolved: the retry interval.
- Blocking: no for freeze if the codes are specified. The harness does not implement them yet.

### FEAF-014

- Documents: `docs/API_CONTRACT.md` timeouts, `docs/TRD.md` TRD-04, `docs/UX_SPEC.md`.
- Change: each stage, including regeneration, receives only the time remaining. Below the minimum needed to regenerate, skip generation and end `cards_only` if citations were sent. Do not emit `UNAVAILABLE` after a successful citation event.
- Invariant: the sum of stage attempts cannot outlive the request deadline.
- Test: the existing scaled-latency case, asserting `cards_only` rather than only "not complete".
- Unresolved: real model latency.
- Blocking: no, once the terminal states are distinct.

### FEAF-016

- Documents: `docs/AI_BEHAVIOR.md` output contract, `docs/THREAT_MODEL.md` THR-19.
- Change: an `explanation` segment needs at least one claim whose passage ids are in the evidence bundle. A `reflection` without a claim is either refused or labelled as reflection with no scripture claim.
- Invariant: no explanation reaches the client with an empty evidence list.
- Test: the empty-claims fixture in the independent test, moved to the harness as a rejection.
- Unresolved: semantic truth of claims that do have ids. That remains a model and reviewer problem.
- Blocking: no for the schema rule. Blocking for any claim that deterministic checks prove the explanation.

### FEAF-011

- Documents: `docs/COST_MODEL.md` race table.
- Change: record that two UTC days can be reserved in one provider day. Do not add a one-minute shutdown in this edit.
- Invariant: settlement stays on the reservation's day.
- Test: the existing midnight burst, repeated against the ledger.
- Unresolved: the provider's own reset. `DEFERRED_CLOUD`.
- Blocking: no.

### FEAF-001 through the small operational set

FEAF-015: say the 16 KB limit is the raw request body. Documents: `docs/TRD.md`. Test: the escaped Hindi body still returns `PAYLOAD_TOO_LARGE`. Blocking: no.

FEAF-017: name `integrity-check` with content comparison in `docs/DATA_MODEL.md`. Test: the tamper case. Blocking: no.

FEAF-018: defer. Documents: `docs/DATA_MODEL.md` normalisation, `docs/RISKS_AND_OPEN_QUESTIONS.md`. No index folding and no display-text folding. Blocking: no for freeze, yes for any Hindi recall claim.

FEAF-019: no product change. Documents: `docs/DEVOPS_AND_RELEASE.md`. Note the WebKit localhost limit. Blocking: no.

## New findings the spec edit must absorb

| ID | Where it lands |
|---|---|
| G1R-001 | FEAF-004 invariants 2 and 3. Over-cap settlement. |
| G1R-002 | FEAF-004 invariant 1. First-write-wins at zero. |
| G1R-003 | FEAF-008 and FEAF-012. Session turns burned by refusals. |
| G1R-004 | FEAF-006. Prompt bytes are not the reservation input. |
| G1R-005 | FEAF-002. Negation query returns no hits. |
| G1R-006 | FEAF-004 invariant 7. Unbounded ledger rows. |
| G1R-007 | FEAF-010. `observability.enabled` is not "traces off", and local redaction did not hold. |

## Do not change

G0 decisions, Apache-2.0 for code, separate corpus rights, guest-first MVP, INR 0 target, and the prohibition on production implementation before G2. Do not add R2, AI Gateway, accounts, or a selected production model in this correction pass.
