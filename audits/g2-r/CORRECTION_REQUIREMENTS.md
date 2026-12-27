# Correction requirements

For Claude Code. Do not treat this file as applied. Do not activate cloud resources.

## G2R-001 — Screen without a provider

Affected: `src/worker/api/app.ts`, a new pure module, `src/worker/index.ts`, `src/worker/local.ts`, `tests/integration/http.test.ts`.

Change: `signals(message)` does not live on `createFakes`. Both entries call it before session, budget, and provider checks. The release entry still has `providers: null` and still pauses ordinary chat. The synthetic acute marker still returns `SCREEN_MATCHED` and `outcome: "support"` with no database and no model call.

Invariant: ADR-018 state A does not depend on a mock import.

Regression: release bundle or release `createApp` path, synthetic marker only.

Merge blocker: no, while release chat stays paused. Do it in this correction pass anyway. It is a small move and the release entry is the one that would otherwise ship without it.

## G2R-002 — Server-issued model version

Affected: `src/contracts/api.ts`, `src/worker/chat/stream.ts` or the `done` event, `src/worker/api/app.ts`, `src/worker/adapters/d1-ops.ts`, `src/web` only if a form is in scope. A form is not required to close the contract.

Change:

1. When a turn actually calls the mock or future model, put `model_version` only in a signed, expiring token. Sign with the existing session key. Payload: version string, corpus version, expiry, and a random id. No message, no history, no session id.
2. `POST /api/feedback` accepts that token instead of a free `model_version`. Verify the signature and the expiry. Store the version from the token.
3. Reject a raw `model_version` field.
4. If the release entry has no model, it cannot mint a token, and feedback stays 403.

Invariant: the ops row cannot name a model the server did not issue. No conversation text is added.

Regression: unsigned body 400; valid token stored; reused or expired token 400; database row still has no message column.

Merge blocker: yes for the feedback route. The owner decision is already made. The current 204 response records a client string.

## G2R-003 — Clear without resetting limits

Affected: `src/contracts/api.ts`, `src/worker/api/app.ts`, `src/web/App.tsx`, `src/web/text.ts`.

Change: `POST /api/session/clear` requires a valid session cookie and the same origin check as the other POSTs. It returns 204 and does not issue a new session id. It does not update `session_counters` or `budget_reservations`. The client aborts `AbortController`, clears React state, and leaves the cookie in place. Adjust the cleared copy so it does not imply the server session was destroyed.

Do not add a transcript table.

Invariant: clear is not an allowance reset. Replay of the same cookie still shares the same hourly counters. That is the point.

Regression: turns before and after clear are equal; a request with no cookie is 403; an in-flight stream aborted by the client still settles.

Merge blocker: no. The current button does not reset limits. The owner asked for the endpoint, so build it in this pass rather than inventing a cookie-deleting one.

## G2R-004 — Asked-form ambiguity

Affected: `src/worker/retrieval/references.ts`, `tests/unit/references.test.ts`, `docs/DATA_MODEL.md` only if the grammar sentence changes. TRD-09 stays open.

Change: the Asked rule must include a work or verse word, or the parser must return a distinct ambiguous result that the API turns into a clarification instead of a citation. Do not treat "Does 2.5 mean anything?", "Did 9.30 say the meeting moved?", or a bare "38.5" as a chosen verse.

Keep the existing rejections for scores, clock times, durations, and CGPA.

Add the Hindi false negative `क्या 2.47 का अर्थ है` as an open case, not as a silent success. Native review is still required.

Merge blocker: no. The owner accepted the grammar provisionally. Do not mark it verified.

## G2R-005 — Say which tables the lock covers

Affected: `docs/DATA_MODEL.md` invariant wording, `tests/integration/corpus.test.ts`.

Change: the test must include `chunks_fts`. Document that FTS maintenance commands still run, and that a binding which can execute SQL can drop triggers. Do not add a new write API.

Merge blocker: no.

## G2R-006 — Stop hardcoding the reviewer label

Affected: `corpus/publish.ts`.

Change: `reviewed_by` is a field on the passage. `assertPublishable` rejects a non-synthetic corpus whose reviewer is `synthetic`, and a synthetic corpus whose reviewer is anything else.

Merge blocker: no, until a real source is published. Do it before that publish function is reused.

## Documentation only

Update `docs/COST_MODEL.md` so the per-turn row figure is the measured full-turn band, 49 for a direct reference and about 540–654 for guidance, not the old 392. Keep the 1,000-row ceiling. Say that ops reads and writes are not part of that corpus number.

## Do not change

G0 decisions, the ledger shape in ADR-016, staged reservation in ADR-017, POST-only search, trace switches, guest sessions, or the pause on the release provider. No Cloudflare resources. No real scripture.
