# G2-R findings

Baseline `1e56514a814aa95c6543a3d7d5792da352e2e56c`. Local D1 only. No live provider.

The reservation ledger, staged pricing, local four-state safety path, POST-only search, and release/mock import split match the corrected specification. The findings below are the gaps that do not.

| ID | Severity | Merge-blocking | Release-blocking |
|---|---|---|---|
| G2R-001 | MEDIUM | No, while the release entry stays paused | Yes, before that entry serves chat |
| G2R-002 | MEDIUM | Yes, for the feedback contract | Yes, before feedback is kept |
| G2R-003 | MEDIUM | No | Yes, before "clear conversation" is claimed |
| G2R-004 | MEDIUM | No. TRD-09 stays open | Yes, before the grammar is called verified |
| G2R-005 | LOW | No | No |
| G2R-006 | LOW | No | Yes, before a real corpus is published |

## G2R-001 — The deterministic screen exists only on the mock provider

File: `src/worker/adapters/fakes.ts` `signals`, called from `src/worker/api/app.ts` `createApp` chat handler. Release wiring: `src/worker/index.ts`.

ADR-018 says the screen needs no inference, session, or budget. The local entry does that: `providers.safety.signals` runs before Turnstile and the ledger. The release entry sets `providers: null`, so the same line becomes `"none"`. An acute message on the release worker is then `UNAVAILABLE` with `SAFETY_UNAVAILABLE`, not `SCREEN_MATCHED`.

Observed: source inspection. The release bundle built in this audit does not contain `createFakes` or `mock-model-1`. That split is correct. The screen was placed on the wrong side of it.

Expected: a pure function, imported by both entries, with no provider and no model.

Impact: the paused release worker cannot show the screened support state. A later edit that adds a real provider to `index.ts` can easily leave the screen behind.

Correction: move `signals` to something like `src/worker/safety/screen.ts` and call it before the provider null check. Keep the synthetic patterns labelled as fixtures.

Regression: a release-bundle test that posts the synthetic acute marker and expects `safety: "SCREEN_MATCHED"` without importing fakes. The local tests already cover the local entry.

## G2R-002 — Feedback stores a client-chosen model version

File: `src/worker/adapters/d1-ops.ts` `saveFeedback`. Schema: `src/contracts/api.ts` `FeedbackRequest`. Route: `src/worker/api/app.ts` `POST /api/feedback`.

The owner required server-issued, validated model-version metadata. The handler inserts `f.model_version` from the JSON body after checking only the regex. `tests/integration/turn.test.ts` posts `model_version: "mock-model-1"` and expects 204. No response event carries a model version the browser could echo.

Observed: the stored row's keys are `id`, `day_utc`, `rating`, `reason`, `lang`, `corpus_version`, `model_version`. There is no message text. The value is still whatever the client sent.

Expected: the server signs the version it actually used. Feedback that does not carry that signature is rejected. Nothing about the conversation is stored.

Impact: quality rows can name a model that did not answer. That is not a conversation leak. It makes the column false.

Correction: see `CORRECTION_REQUIREMENTS.md`. Do not add a conversation table.

Regression: a body with a well-formed but unsigned `model_version` is 400. A token minted by the worker for `mock-model-1` is stored as that version. A token from another response, or an expired one, is rejected.

## G2R-003 — Clearing the page does not clear the session, and a new session would reset limits

File: `src/web/App.tsx` `clear`. Copy: `src/web/text.ts` `cleared`. Counters: `src/worker/adapters/d1-ops.ts` `d1Counters`, keyed by `sessionHash`.

The button aborts the current fetch and drops React state. The `HttpOnly` cookie stays. The copy says the cookie expires within an hour. That part is accurate. There is no server route.

A design that deletes the cookie and then runs Turnstile again creates a new session id. `attempt` and `turn` are keyed by that id, so the hourly allowances start over. Address rate limit would not. Outstanding reservations are tied to random reservation ids, not the session, so they would remain, but the abuse counters would not.

Expected: clear keeps the same session id, does not touch `session_counters` or `budget_reservations`, aborts the browser stream, and drops only client memory.

Impact: the current button does not reset limits, because it does not replace the cookie. The dangerous version is the one that looks like a fix.

Correction: `POST /api/session/clear` requires the existing cookie, returns 204, and does not `Set-Cookie` a new id. The client aborts its stream and clears its state. Do not store the transcript in order to delete it.

Regression: after clear, the same cookie's `turns` value is unchanged, open reservations are unchanged, and a second clear without the cookie is 403.

## G2R-004 — The Asked rule selects a verse for ordinary numbers

File: `src/worker/retrieval/references.ts` `ASKED`, `parseReference`.

ADR-021 added Asked and Preposition forms. The range check is chapter 1–18 and verse 1–78. It does not require the sentence to be about the Gita.

Reproduced in `audits/g2-r/probe-results.json`:

| Input | Result |
|---|---|
| Does 2.5 mean anything? | Verse 2.5. False positive. |
| Did 9.30 say the meeting moved? | Verse 9.30. False positive. |
| 38.5 | Verse 38.5, then the lookup misses. False positive. Already noted by the G2-A report. |
| क्या 2.47 का अर्थ है | No reference. False negative. |
| Does 18.66 mean giving up all duties? | Verse 18.66. Intended hit. |
| गीता 3.27 दिखाओ, Read 13.35, gita 2.47 ka matlab kya hai | Hit. |
| I scored 6/10 again; My exam is at 9:30 tomorrow; I slept 2.5 hours; My CGPA is 7.5 this term | No reference. |

Scores, clock times, durations, and CGPA are rejected. The hole is the Asked pattern, which fires with no work name.

Expected: an ambiguous Asked match asks for clarification or stays on search. It does not silently become a citation. TRD-09 stays open. Native review is not done.

Impact: a local user who types "Does 2.5 mean anything?" is shown a verse. The ADR called a similar case harmless. It is still the wrong verse.

Correction: require a work or verse word on the Asked form, or return a clarification state instead of `kind: "reference"`. Add the four probe strings to the unit tests.

## G2R-005 — The full-text virtual table is not locked

File: `migrations/corpus/0002_lock.sql`. Test: `tests/integration/corpus.test.ts` "every corpus table refuses writes".

The test discovers tables with `CREATE TABLE`, so it never sees `CREATE VIRTUAL TABLE chunks_fts`. After publication, `INSERT INTO chunks_fts(chunks_fts) VALUES('integrity-check')` and `VALUES('rebuild')` both succeed. Content tables reject writes.

Expected: the invariant says what is actually locked. A binding that can run arbitrary SQL can already drop triggers. This is the narrower gap: FTS commands work without dropping anything.

Impact: low on the current worker, which only `SELECT`s through `d1Corpus`. The same binding used as a console can rebuild the index.

Correction: state the limit in the data model, and extend the test to the virtual table. Do not describe the database as read-only.

## G2R-006 — Every published passage is marked reviewed by "synthetic"

File: `corpus/publish.ts` `publishSql`, the `passages` insert. Column: `passages.reviewed_by`.

The value is the literal `"synthetic"` for every row. `assertPublishable` would allow a registry-approved source through the same function. Those passages would still be labelled synthetic.

Expected: `reviewed_by` comes from the corpus record. A non-synthetic build fails if that field is missing or is the synthetic marker.

Impact: none for the only corpus that exists today. It would mislabel the first real build.

Correction: stop hardcoding the column. Reject a mixed label at the gate.

## What was checked and held

These are not findings.

- Ledger admission is one statement. Duplicate and lower reports do not lower `used`. A later higher report raises it. A missing or zero report after `INVOKED` charges the reservation. An overage is stored above the cap and blocks later guided admission across UTC midnight. The safety pool still admits. Two hundred parallel staged turns stayed within the cap. This is local D1, not distributed D1.
- The HTTP turn prices `request.body` and passes that same string. Extension happens before generation. Unknown profile fields leave chat paused. `overbill` sets `discrepancy` and the next guided turn is `UNAVAILABLE` after assessment.
- Refusals increment `attempts`, not `turns`.
- Search is POST only. GET `/api/verses/search` is not registered. Verse GET is by number.
- `wrangler.jsonc` sets traces off, invocation logs off, and issues off. The log line is route, status, code, and duration.
- Release source does not import `fakes.ts`. A mistaken public deploy of the local entry returns 421 unless the Host is loopback. Chat on the release entry is paused.
- Corpus publication rejects a source that is not `APPROVED_FOR_INGESTION`, and synthetic versions cannot contain a non-synthetic source id.
- Negation is kept when a query is shortened. The hands sentence does not become a verse reference.
- Whole-turn corpus reads on this run: 49 for `BG 2.47`, 538, 539, and 654 for guidance. The increase from the old 392 is the bundles, labels, alternatives, and graph reads a full turn now does. All are under 1,000. `docs/COST_MODEL.md` still quotes 392 and should be updated. That is a documentation correction, not a search regression.
