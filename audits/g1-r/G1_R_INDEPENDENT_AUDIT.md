# G1-R independent audit

Status: corrections required before a G1 specification freeze. G2 implementation remains unauthorized.

Reviewed heads:

- G0 / `main`: `201f24d6a307c447d26e0e081685a2ea7dc06499`
- G1 specification: `aea519668090dbe51e8ca66f96aa6418b6caba5d` on `docs/g1-spec-reconciliation`
- G1-F harness: `51b90c613b30501c8935df26c9ec5e57f84d678b` on `experiments/g1-f-local-feasibility`

The harness is disposable experimental code. Passing tests there are not a production Worker.

## Verdict

The hybrid shape is still a coherent proposal: one Worker, D1 lexical search, a separate operations database, staged SSE, and no accounts. Local feasibility of the published budget and safety sentences is not established.

The published counter can be driven past the cap by settlement. The ledger stops double-counting and keeps outstanding reserves after a crash. It does not keep the sum under the cap when a call costs more than its reservation, and a first settle of zero cannot be repaired. The dynamic reservation is a set of constants around the user bytes. The mock bills a smaller formula, so the "never exceeded" result does not measure a provider.

Safety support is not available for an indirect message that lacks a session, or for a message that arrives when both pools are empty. The deterministic screen matches two synthetic literals. Offline support works after the page has been cached, in all three Playwright engines on this machine.

Search text in a GET query is still stored by the local trace store with redaction turned on. POST search did not leave that canary in the store.

```mermaid
flowchart TD
    G0[G0 decisions] --> Spec[G1 specification aea5196]
    Owner[Owner directions FEAF-004 006 008 010] --> Audit[This audit]
    Spec --> Harness[G1-F harness 51b90c6]
    Harness --> Tests[Experimental tests]
    Tests --> Evidence[evidence JSON]
    Evidence --> Feaf[FEAF-001 to 019]
    Feaf --> Audit
    Audit --> G1R[G1R-001 to 007]
    G1R --> Handoff[Specification corrections]
    Handoff --> Freeze[Freeze only after those edits]
```

## Owner decision register

| Decision | State | What this audit checked |
|---|---|---|
| Reservation ledger | APPROVED_DIRECTION. TECHNICAL_CORRECTION_PENDING. VERIFICATION_PENDING for any real provider. | Direction kept. The proposed SQL is not sufficient. See G1R-001, G1R-002, G1R-006. |
| Dynamic reservation sizing | APPROVED_DIRECTION. TECHNICAL_CORRECTION_PENDING. | Direction kept. The byte formula is provisional. See G1R-004. |
| Layered safety availability | APPROVED_DIRECTION. ADDITIONAL_OWNER_DECISION_REQUIRED only for the qualified reviewer and age policy, which were already deferred. | Direction kept. Do not adopt the narrower "support page only" wording. |
| POST search and tracing off | APPROVED_DIRECTION. TECHNICAL_CORRECTION_PENDING. VERIFICATION_PENDING for deployed logs. | Direction kept. GET remains, and `observability.enabled` is not the trace switch. See G1R-007. |

No approved direction is reopened.

## What the budget numbers mean

All figures are milli-Neurons unless noted. The cap in the tests is 8,000,000 milli-Neurons, which the report calls 8,000 Neurons. The provider is the in-process mock. It adds the staged cost when the call starts, including when the caller later aborts.

| Scenario | Published | Ledger | What it shows |
|---|---:|---:|---|
| Double settle, committed evidence | 11,850,000 used, 7,900,000 recorded, 79 turns | 7,950,000 used and recorded, 53 turns | The counter refunds on a second settle and admits more. The ledger stops at a full cap of reduced settlements. |
| Overage of one reservation by 130,000, this audit | settlement lost, counter stays 8,000,000, true use 8,130,000 | recorded 8,130,000, further reserve refused | The ledger tells the truth and the truth is over the cap. |
| First settle 0, second settle 180,000, this audit | not re-run | recorded 0 | Idempotence currently keeps the optimistic number. |
| 5 times 200 parallel turns, ledger, nominal tokens, this audit | the suite's 20 runs cover only the published counter | 40 served, billed = recorded = 2,250,960, under the cap | Nominal whole turns on the ledger stay inside the cap. This is not the byte-mode worst case. |
| Cancelled calls, committed evidence | billed 12,081,900, recorded 1,445,400, 300 admitted | billed 5,477,128, recorded 7,727,384, 136 admitted | Conservative only while failures are charged at the stage bound and the mock stays under that bound. |
| Worst-case text, committed evidence | billed 16,527,480 | billed = recorded = 7,850,553 | True for this mock's byte formula. See G1R-004. |

## New findings

### G1R-001 — settlement can record more than the cap

Severity: HIGH. Confidence: HIGH.

`ledgerGuard.settle` sets `amount` to the reported use with no comparison to the cap. Forty reservations fill the cap. Raising the first from 200,000 to 330,000 leaves 8,130,000. The next reserve fails, so later calls stop, but the call that exceeded the reservation has already been counted above the cap. Invariant 7 does not hold for that statement.

The minimum correction is in [CORRECTION_REQUIREMENTS.md](CORRECTION_REQUIREMENTS.md). It needs owner visibility because it changes what "the cap held" is allowed to mean. It blocks a freeze of the spending claim. It does not block describing the ledger as the accounting design.

### G1R-002 — the first usage report wins, even when it is zero

Severity: HIGH. Confidence: HIGH.

`UPDATE ... WHERE id=? AND settled=0` ignores a later, higher report. A cancelled call whose first settle runs before usage is known can store zero and never accept the real bill. That is an optimistic refund. The fix is to store the maximum reported use for that id and to treat missing usage as the full reservation.

Blocks the same spending sentence as G1R-001.

### G1R-003 — a refused turn consumes the hourly allowance

Severity: MEDIUM. Confidence: HIGH.

`session_counters` increments before `reserve`. With both pools at zero, ten requests return `BUDGET_EXHAUSTED` and the eleventh returns `RATE_LIMITED`. The visitor received no guidance. Move the counter to after admission, or do not count refusals.

Blocks the safety and quota wording, not the whole architecture.

### G1R-004 — the reservation is not the prompt

Severity: HIGH. Confidence: HIGH.

`worstCase` adds fixed token allowances to the user and history bytes. A prompt built from a 4,000-character passage is 16,175 bytes. The generation input allowance for the message `hi` is 3,002. The mock generator never sees that prompt. It bills `2400 + userBytes` of input and 500 of output, which is below `userBytes + 3000` and 900. The sized worst-case test is consistent with itself.

Blocks use of the experimental formula as a verified cost ceiling. The owner direction to size reservations dynamically still stands.

### G1R-005 — stop-word removal changes the hit list

Severity: MEDIUM. Confidence: HIGH.

For "which of the two should I choose when it is not in my hands", the corrected query is `"two" OR "choose" OR "hands"`. `not` is gone. The synthetic corpus returned 0 verses. The unfiltered query returned 20. `top20Overlap: 20` was measured on a different sentence. Limit-before-join is a separate, sound change. The stop list is not.

Blocks the "same top 20" sentence. Does not block an index or a limit inside FTS.

### G1R-006 — reservation rows have no retention

Severity: LOW. Confidence: HIGH.

`budget_reservations` has no expiry. Invariant 11 in the assignment, a bounded operational store, is not met. Add a retention rule that keeps open rows and settled discrepancies until reconciled, and deletes the rest on a stated window. No conversation text is in the row. That part is already true.

Not freeze-blocking if the retention rule is written. Blocking if the table is specified as append-only forever.

### G1R-007 — tracing-off is not what the harness configures

Severity: MEDIUM. Confidence: HIGH for the local canary and the config flag; MEDIUM for deployed behavior, which was not tested.

`wrangler.jsonc` sets `observability.enabled` true and `redact_query_string` true. Cloudflare's documentation, fetched 2026-12-24, says `enabled` is the logs shorthand and does not turn traces on. The local trace store still retained `url.query`. The owner decision requires tracing off and no search text in URLs. Both are specification work. Deployed platform logs remain deferred.

## Safety and privacy, short form

Deterministic screening runs first and only recognises the synthetic fixtures. Contextual assessment runs after Turnstile, the rate limit, and the budget. Offline support in this run survived a dead server in Chromium, Firefox, and WebKit after the cache was warm. A qualified person still has to review the policy, the cases, the fallback words, and escalation. This audit does not approve an age rule.

Chat bodies were not the canary that leaked. URL canaries were. Feedback stores an enum reason, not free text. The test hook `POST /__test/sql` can run arbitrary SQL and is gated by a per-process header. It must not be copied into an application.

## Performance

Local CPU numbers in `evidence/fea01.json` are process measurements on an M1. Computation-only Node P99 is 0.42 ms. Whole-request wall P99 is 11.861 ms over 600 calls. Average process CPU is about 9.2 ms, and a health check is about 3.3 ms. Cloudflare's limit page, updated 2026-12-22 and read 2026-12-24, sets Workers Free CPU time at 10 ms per HTTP request and memory at 128 MB per isolate. Waiting on I/O does not count as CPU. These local numbers do not show that a deployed request stays under 10 ms, and they do not test an 8 ms project target.

The RSS series for two workerd processes is 349, 667, 719, 728, 754, 791, 837 MB across 2,600 requests. It does not flatten. The harness keeps up to 5,000 turn traces, and the fake Turnstile remembers every token. This audit did not rerun that probe. The series is not evidence of a production leak, and 837 MB is not the isolate. It is two operating-system processes.

Database row counts in the committed plan evidence match the SQL. Maximum corrected whole-turn reads in that evidence stay under 1,000. That is local synthetic data.

## CI

`.github/workflows/docs.yml` runs on every pull request and on pushes to `main`. Permissions are `contents: read`. The only step is `python3 scripts/check_docs.py`. Checkout is pinned to a commit. Experimental tests are not in CI. A documentation pass, a local harness pass, and this audit are three different claims. A later, still local, job can run `npm test` in `experiments/g1-f` with metrics disabled. This audit does not add that job.

## Semgrep

Claude's four Guardian findings were not in the repository, the execution ledger, or the evidence files. They are unverified. The Semgrep registry returned HTTP 403, so no community ruleset was applied. A local pattern scan is triaged in [VALIDATION_EVIDENCE.md](VALIDATION_EVIDENCE.md). It is not a vulnerability assessment of the future application. `npm audit` reported no advisories in the locked tree.

## Gate

G1-R: corrections required.

G1 specification freeze: ready after the edits in [CORRECTION_REQUIREMENTS.md](CORRECTION_REQUIREMENTS.md), and not before. Cloud experiments, corpus clearance, model selection, and the safety review stay outside that freeze.

G2 production implementation: no-go until the owner authorizes it.
