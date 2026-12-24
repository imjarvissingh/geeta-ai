# FEAF disposition

Severity is this audit's, not Claude's. Evidence confidence is `HIGH` when this audit reproduced the behavior or an official document establishes it, `MEDIUM` when it rests on committed G1-F evidence that this run did not isolate again, and `LOW` when it depends on an assumption.

Claude's count was 0 critical, 5 high, 9 medium, 5 low. This audit keeps no critical finding, raises FEAF-008 and FEAF-011, and does not treat the proposed ledger as proof that spending stays inside the cap.

| Finding | Original | Independent | Confidence | Disposition | Correction | Follow-up |
|---|---|---|---|---|---|---|
| FEAF-001 | MEDIUM | MEDIUM | HIGH | CONFIRMED | ACCEPT | Composite index in the corpus schema. Confirm the plan on remote D1 later. |
| FEAF-002 | HIGH | HIGH | HIGH | CONFIRMED_WITH_CORRECTION | ACCEPT_WITH_MODIFICATIONS | Keep limit-before-join. Do not ship the stop-word list as tested. |
| FEAF-003 | MEDIUM | MEDIUM | HIGH | CONFIRMED | ACCEPT | Token-class query builder. Never return database error text. |
| FEAF-004 | HIGH | HIGH | HIGH | CONFIRMED_WITH_CORRECTION | ACCEPT_WITH_MODIFICATIONS | Ledger direction stands. Cap-on-settlement and monotonic usage do not. |
| FEAF-005 | MEDIUM | MEDIUM | HIGH | CONFIRMED | ACCEPT_WITH_MODIFICATIONS | Reword invariant 8. Triggers are not a trust boundary. |
| FEAF-006 | HIGH | HIGH | HIGH | CONFIRMED | ACCEPT_WITH_MODIFICATIONS | Dynamic sizing stands. One-token-per-byte is not a provider guarantee. |
| FEAF-007 | MEDIUM | MEDIUM | HIGH | CONFIRMED | ACCEPT_WITH_MODIFICATIONS | Heartbeat may detect a dead client. It does not stop a provider. |
| FEAF-008 | MEDIUM | HIGH | HIGH | CONFIRMED | ACCEPT_WITH_MODIFICATIONS | Release-blocking for public use. Qualified review still required. |
| FEAF-009 | MEDIUM | MEDIUM | HIGH | PARTIALLY_CONFIRMED | REQUIRES_ADDITIONAL_TEST | Loose parser is wrong. `findRefFixed` misses three evaluation cases. |
| FEAF-010 | HIGH | HIGH | HIGH | CONFIRMED | ACCEPT_WITH_MODIFICATIONS | Remove GET search. Redaction did not keep the query out of the local trace store. |
| FEAF-011 | LOW | MEDIUM | HIGH | CONFIRMED | DEFER | Record the cross-day exposure. Do not add a one-minute shutdown yet. |
| FEAF-012 | MEDIUM | MEDIUM | HIGH | CONFIRMED | ACCEPT | `BUSY` is not implemented. The ledger still answers `BUDGET_EXHAUSTED`. |
| FEAF-013 | HIGH | HIGH | HIGH | CONFIRMED | ACCEPT_WITH_MODIFICATIONS | Offline support holds after a good cache fill, not on a first offline visit. |
| FEAF-014 | MEDIUM | MEDIUM | HIGH | CONFIRMED | ACCEPT_WITH_MODIFICATIONS | Shared deadline and a distinct cards-only ending. Not implemented. |
| FEAF-015 | LOW | LOW | MEDIUM | CONFIRMED | ACCEPT | Document the raw UTF-8 byte limit. Do not raise it. |
| FEAF-016 | MEDIUM | MEDIUM | HIGH | CONFIRMED | ACCEPT | Empty `claims` still validates. Require evidence for an explanation. |
| FEAF-017 | LOW | LOW | HIGH | CONFIRMED | ACCEPT | Use the content-comparing integrity check. |
| FEAF-018 | LOW | LOW | MEDIUM | DEFERRED_CORPUS | DEFER | Synthetic misses are real. Recall quality waits on cleared text and review. |
| FEAF-019 | LOW | LOW | HIGH | CONFIRMED | ACCEPT | WebKit on `http://localhost` drops the cookie. Do not weaken production cookies. |

## High-risk notes

### FEAF-004

The published counter is a real defect. `experiments/g1-f/src/budget.ts` settles with `used = used - reserved + actual` and ignores the reservation id. Committed `evidence/fea11-guard.json` records 79 double-settled turns, 11,850,000 milli-Neurons of mock use, and 7,900,000 recorded, against an 8,000,000 cap. This audit did not need to repeat that arithmetic. The JSON and the SQL agree.

The ledger fixes two things and misses two invariants.

What held, reproduced in `audits/g1-r/tests/independent.test.ts`:

- A second settlement of the same id does not apply twice when both calls pass the same amount. The duplicate-settlement test in `fea11.test.ts` shows 53 turns, 7,950,000 milli-Neurons used and recorded. That figure is the cap filled with 150,000 after each 200,000 reservation was shrunk. It is not 79 turns brought back under the cap.
- Five runs of 200 parallel whole turns on the ledger, flat 200-Neuron reservation, nominal mock billing: 40 admitted, 160 refused, recorded and billed both 2,250,960, under the cap. The original suite's 20-run file tests only `budget: "spec"`.
- After an overage is written, a further reserve is refused.

What did not hold:

- Settlement near the cap to 330,000 milli-Neurons recorded 8,130,000. That is above the cap. The committed overage object says the same thing, and the test asserts equality with "true" use, not `recorded <= cap`. Recording an overage is not preventing it. Architecture invariant 7 says the reserved sum never exceeds the daily cap. The proposed `UPDATE` can break that invariant.
- Settle-to-zero, then settle-to-180,000, stays at 0. The first write sets `settled=1`. A late usage report cannot correct it. The duplicate-settlement test never changes the amount between the two writes, so it cannot see this.
- Cancelled-call accounting in the corrected row of `fea11-turns.json` (recorded 7,727,384, billed 5,477,128, 136 admitted) depends on `chargeFailures: true` and on the mock billing less than `worstCase()`. The flag defaults to true only inside this harness.

There is no retention rule. Rows accumulate for the life of the operations database. Reservation ids are `r_` plus 12 hex characters. They are not conversation text.

### FEAF-006

Forty flat 200-Neuron turns of 4-byte text billed 16,527,480 milli-Neurons in `fea11-turns.json`. The sized run billed 7,850,553 and matched the ledger. That equality is not a tokenizer measurement.

`mocks.ts` bills generation as `cost(2400 + userBytes, 500)` in byte mode. `worstCase()` reserves `cost(userBytes + 3000, 900)` plus other fixed stages. For a 6,000-byte user string the reservation is 106,365 and the mock bills 90,001. The mock cannot exceed the reservation. The test then observes that it did not.

`buildPrompt()` of one 4,000-character rare-character passage is 16,175 UTF-8 bytes. The generation allowance for the message `"hi"` is 3,002 bytes of input. Retrieved text, the system policy string, reasoning tokens, and an unknown provider usage field are outside the formula. One token per byte is an engineering assumption. It is not a documented guarantee for any selected model, and this audit did not select one.

A reservation has to be computed from the final bounded prompt, the maximum output and reasoning the call is allowed to produce, every safety, embed, validate, and regeneration call, and a refusal when that total cannot be priced. If reported use exceeds the reservation, record it, stop further discretionary calls, and do not describe the cap as already enforced.

### FEAF-008

Order in `worker.ts`: size and schema, then `signals()`, then Turnstile and session, then rate limit, then the session counter, then the budget reserve, then contextual assessment.

`signals()` returns `acute` only for the literals `synthetic-acute` and `कृत्रिम-संकट`. Anything else is `none`. An indirect message with `assess: ["acute"]` and no session returns `VERIFICATION_REQUIRED` (`fea12.test.ts`, reproduced by the suite). With both pools at 0, a non-matching message returns `BUDGET_EXHAUSTED`. The error body says "See the support page if you need help now." That sentence does not say the message was not assessed, and it is not a `support` event.

The support page is a separate static resource. A link is not a completed assessment.

This is release-blocking for a public build. It is not a claim about real-world crisis detection. That remains `DEFERRED_EXPERT_REVIEW`. Do not narrow architecture invariant 10 until the fallback states exist. The owner direction is a static support surface, a deterministic screen that does not call a model, contextual assessment when it can run, and an explicit fallback when it cannot.

`G1R-003`: the session counter increments before the reserve. Ten budget refusals consume the hourly turn allowance. The eleventh request is `RATE_LIMITED` even though the visitor never received guidance. Reproduced.

### FEAF-010

`GET /api/verses/search` is still registered beside `POST`. `fea14.test.ts` asserts that a canary in the query string is stored in the local trace store, in `url.full` and `url.query`, while `redact_query_string` is true, and that the same canary in a POST body is not found. The suite re-ran that assertion. The client in `public/app.js` does not call search. It only POSTs `/api/chat`.

Current Cloudflare documentation, read 2026-12-24, says `observability.enabled` is shorthand for logs and does not enable traces, and that automatic tracing is not yet turned on by that flag. `redact_query_string` is documented to remove query strings from logs and traces. The local trace store kept them anyway. Deployed redaction and provider retention are `DEFERRED_CLOUD`. The safe specification change is to delete the GET search, set traces off explicitly, and keep an allow-list of log fields. Do not treat the local Wrangler flag as the production privacy control.

Early anonymous Wrangler telemetry is disclosed in the G1-F ledger. This audit set `WRANGLER_SEND_METRICS=false` and `send_metrics: false`. No telemetry payload was inspected, so its contents are unknown.

### FEAF-013

The corrected service worker caches `/support`, maps `/support.html` to that key, and replaces a damaged entry on the next successful online response. This run opened `/support` and `/support.html` offline in Playwright Chromium 156, Firefox 157, and WebKit 27.2, including after the server was stopped, and showed the repaired copy rather than the damaged one.

That is availability after a successful install. A first visit that has never cached the page still fails offline. The invariant should say that, and nothing stronger.

### FEAF-002

Committed plans: verse lookup 3,508 rows read with `SCAN m`, 11 rows with `idx_mapping_label`, no scan. The English sentence read 12,426 rows on the published join and 119 after limit-before-join. `top20Overlap` is 20 for the first sample only, and both sides of that comparison already used `ftsQueryFixed`.

The second sample, "which of the two should I choose when it is not in my hands", is `"two" OR "choose" OR "hands"` after the stop list. `not` is removed. On the synthetic corpus that query returned 0 verses. The unfiltered 12-token query returned 20. Those 20 are not evidence of relevance. They are evidence that the result set changed. Stop words include `not`, `no`, `without`, `nahi`, and `नहीं`. Limit-before-join can stay. The stop list cannot be accepted on a row-count test.

## The other findings

FEAF-001. The index is a covering search on `(chapter, verse_no)` and returns the same 5 rows. Accept it. Remote D1 plan stability is unverified.

FEAF-003. Two NUL inputs make the quoted-whitespace rule fail. The character-class builder returns successfully, and the verses table still has 701 rows. An unquoted `CANARYWORD:x` is echoed in the D1 error. Parameterized queries do not make an FTS string safe if the string is later interpolated into an error log. The application log path already drops the exception message. Keep that rule in the specification.

FEAF-005. `UPDATE passages` changed one row before triggers existed. Triggers then aborted a second update. The same binding can `DROP TRIGGER`. Invariant 8 should say the application code has no corpus write statement, and that a privileged binding can still change schema. Integrity is a build-time hash plus the content-comparing FTS check, not a belief that D1 is read-only.

FEAF-007. With a 10 s heartbeat the mock was still in flight 600 ms after abort, had started 5 calls, and had aborted 0. At 200 ms it had aborted 1 and started 4. The 2 s proposal was not run. `heartbeat()` errors are swallowed, and the abort comes from the request signal after a write fails. A heartbeat does not cancel provider compute. Keep provider cancellation `DEFERRED_CLOUD`.

FEAF-009. Loose matching turns "2.5 hours", "9:30", and "6/10" into verses. `findRefFixed` rejects those. It also returns null for EVAL-030 `गीता 3.27 दिखाओ`, EVAL-037 `Read 13.35`, and EVAL-039 `Verse 13.36`, while the loose reader finds all three. The finding already said the exact rule was not tested. That is still true for the evaluation set.

FEAF-011. Eighty turns across 23:59:59 and 00:00:00 UTC reserved 16,000,000 milli-Neurons in one burst, against a simulated provider day of 10,000,000. The test uses the published counter. The ledger keys rows by `day_utc` and would admit the same pair of days. Settlement does not move a row to the next day: a reserve on day A settled with day B still sums on day A. A one-minute blackout assumes a provider reset this audit has not seen. Defer that mechanism. State the exposure in the cost model.

FEAF-012. Both counters refused 60 of 100 exact-reference visitors and labelled the refusal `BUDGET_EXHAUSTED` with 2.4% of the cap billed. A later request succeeded. The ledger did not change the status code. `BUSY`, with a short retry, is the right distinction from a cap that is actually spent. Exact references should not reserve a full guidance budget.

FEAF-014. Stage ceilings sum to 63 s and the request ceiling is 40 s. The harness aborts at the overall deadline. If no guidance has been sent, `finish()` emits `error` / `UNAVAILABLE`, including after citations. The proposed `done: cards_only` is not what the code does. The client must be able to tell complete guidance, cards only, a partial stream, a timeout, a cancel, and a safety fallback apart.

FEAF-015. The specification's character limits allow a Hindi message whose `\u` JSON encoding exceeds 16 KB. The harness rejects that body. Browsers send UTF-8. State that the limit is the raw body. Do not enlarge it to fit an artificial encoding.

FEAF-016. `DraftOutput` allows `claims: []`. Each claim that does exist must have a passage id, so the hole is the empty list. `deterministicReasons` returns no reason for an explanation with no claims and no quotation. `passage_ids` on the guidance event may be empty. Reproduced without the Worker. An empty list is not grounding. A reflection still needs a label that says it is not an evidenced explanation. Neither check makes the sentence true.

FEAF-017. `integrity-check` succeeded after `search_text` was tampered. The same command with `rank = 1` failed, and succeeded again after `rebuild`. That matches the behavior the test isolates. Use the comparing form in the corpus build.

FEAF-018. `जमीन` does not find the `ज़मीन` row, and `हिंदी` does not find `हिन्दी`, under the specified normalisation. Display text must stay canonical. Index folding waits on legally cleared text and a language reviewer.

FEAF-019. WebKit 27.2 stored no `__Host-geeta_session` on `http://localhost`. Chromium and Firefox stored `Secure`, `HttpOnly`, `SameSite=Strict`. The cookie flags are the production behavior. The gap is the local HTTP origin. Test WebKit over local HTTPS if a later harness needs the cookie there. Do not drop `Secure` or `__Host-`.
