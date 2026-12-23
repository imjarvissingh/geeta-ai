# API contract — Geeta AI

Version: 0.2 | Status: G1 reconciliation, pending coordinator review | Date: 2026-12-24

Specification only. No endpoint exists. Contract version: 1.

## Common rules

- JSON in and out, UTF-8, unknown fields rejected.
- Same origin only. No CORS headers are sent. State-changing requests need `Content-Type: application/json` and a matching `Origin`.
- `X-Request-Id` is random per request. It is not stored with any user data.
- Errors before a stream starts use HTTP status and `{ "error": { "code", "message", "retry_after_s"? } }`. Messages contain no internals and never echo input.
- There are no account or conversation endpoints (RES-005).

| Code | HTTP | Meaning |
|---|---|---|
| `INVALID_INPUT` | 400 | Schema or size failure |
| `VERIFICATION_REQUIRED` | 403 | Turnstile missing or failed |
| `VERSE_NOT_FOUND` | 404 | No such reference in any approved edition |
| `PAYLOAD_TOO_LARGE` | 413 | Body over 16 KB |
| `RATE_LIMITED` | 429 | Session or address limit |
| `BUDGET_EXHAUSTED` | 503 | Daily guidance budget used; `resets_at` included |
| `UNAVAILABLE` | 503 | Dependency down |

Every error screen in the client links to the static support page.

## POST /api/chat

| Aspect | Rule |
|---|---|
| Purpose | One guidance turn |
| Request | `{ v: 1, message, lang: "auto"\|"en"\|"hi"\|"hinglish", history?: [{ role, text }], turnstile_token? }` |
| Validation | Limits in [TRD](TRD.md#request-limits). `history` is supplied by the client and treated as untrusted, including `assistant` entries |
| Guest behaviour | A valid Turnstile token creates a signed session cookie: `__Host-` prefix, `HttpOnly`, `Secure`, `SameSite=Strict`, 1 hour, random ID with no profile |
| Response | `200 text/event-stream`, events below |
| Rate limits | 10 turns per session-hour; coarse limit per address through the rate-limit binding, which is approximate |
| Caching | `Cache-Control: no-store` |
| Privacy | Message and history exist in memory for the request only |
| Timeouts | Safety 4 s, embedding 2 s, vector 1 s, generation 20 s, validation 8 s, whole request 40 s |
| Idempotency | Not idempotent. The client never retries automatically; a retry is a user action and a new turn |

If deterministic signals find an acute risk, the support response is returned without Turnstile, session or budget checks.

### Order of work

1. Validate schema and size.
2. Deterministic safety signals.
3. Session, rate and budget reservation.
4. `status`.
5. Contextual safety assessment.
6. Retrieval, then `citations`.
7. Generation of up to three complete segments, held in the Worker.
8. Schema, citation, quotation, grounding and safety checks.
9. `guidance` for each accepted segment.
10. `done`, or `error`.

The first version validates all segments of an answer together, in one validator call. Validating segment by segment would show text sooner and cost more calls; FEA-09 compares them.

### Events

Every `data` is one JSON object with `v`, `request_id` and `seq`, which starts at 1 and increases by 1.

| Event | Extra fields | Count |
|---|---|---|
| `status` | `stage: "searching"\|"reflecting"\|"checking"` | 1 or more |
| `citations` | `bundles[]`, `corpus_version`, `ambiguity?: { requested, shown, alternatives[] }` | 0 or 1 |
| `guidance` | `segment_id`, `kind`, `text`, `passage_ids[]`, `lang`, `ai_generated: true` | 0 to 3 |
| `support` | `level`, `resources[]`, `text_id` | 0 or 1 |
| `warning` | `code: "LEXICAL_ONLY"\|"GUIDANCE_WITHHELD"\|"PARTIAL_GUIDANCE"\|"SINGLE_TRADITION"\|"NO_RELEVANT_VERSE"` | 0 or more |
| `error` | `code`, `retryable` | 0 or 1, last |
| `done` | `outcome: "complete"\|"partial"\|"support"\|"cards_only"\|"no_evidence"` | 0 or 1, last |

```text
event: citations
id: 2
data: {"v":1,"request_id":"r_7f3a","seq":2,"corpus_version":"c1","bundles":[{"verse_id":"V0094","ref":"2.47","scheme":"ch13-34"}]}

```

### Stream rules

- **Ordering.** `citations` precedes any `guidance`. Exactly one terminal event, `done` or `error`. After `support`, no `guidance` follows.
- **Finality.** An emitted segment is never edited or withdrawn. A failed segment is never sent.
- **Failed validation.** Regenerate once with the failure reasons. If it still fails, withhold the segment and send `GUIDANCE_WITHHELD` or `PARTIAL_GUIDANCE`.
- **Encoding.** JSON on one line, so line breaks inside text are escaped. Clients decode with a streaming UTF-8 decoder and buffer until a blank line, because network chunks can split a Devanagari character or an event.
- **Client transport.** `fetch` with a stream reader. `EventSource` cannot send a POST body.
- **Heartbeat.** Comment line `: hb` every 10 s while waiting.
- **Duplicates and gaps.** Ignore a repeated `seq`. On a gap, or a stream that ends without a terminal event, keep received segments and show "This answer was interrupted".
- **Disconnect.** The Worker aborts provider calls and settles the budget. Cloudflare may cancel work soon after disconnect, so settlement uses `waitUntil`; if it is lost the larger reservation stands.
- **Resume.** Not supported, because answers are not stored.
- **Backpressure.** Await each write. At most three small segments are queued.
- **Unknown events or versions.** Ignore unknown event names; reject an unknown `v` with a refresh prompt.
- **Late failure.** After a segment was sent, a failure ends with `done` and `outcome: "partial"` plus a `warning`, not `error`.

## GET /api/verses/:chapter/:verse

| Aspect | Rule |
|---|---|
| Purpose | Resolve a printed reference to verified records |
| Request | Integers; optional `edition` |
| Response | `{ v, corpus_version, primary, alternatives[] }` following [verse identity](DATA_MODEL.md#verse-identity) |
| Errors | `INVALID_INPUT`, `VERSE_NOT_FOUND`, `UNAVAILABLE` |
| Guest, limits | No session; address limit only |
| Caching | `public, max-age=3600`, versioned by `corpus_version` ETag |
| Privacy, idempotency, timeout | No personal data; idempotent; 2 s |

Offline browsing uses static chapter files, not this route.

## GET /api/verses/search

| Aspect | Rule |
|---|---|
| Purpose | Keyword and reference search without inference |
| Request | `q` up to 200 characters, `limit` up to 20 |
| Response | `{ v, corpus_version, results: [{ verse_id, ref, scheme, snippet, attribution }] }` |
| Errors | `INVALID_INPUT`, `RATE_LIMITED`, `UNAVAILABLE` |
| Caching | `no-store`, because queries can be personal |
| Privacy | The query is in the URL, so Worker request logs must omit query strings; see PRV-01 |
| Idempotency, timeout | Idempotent; 2 s |

## POST /api/feedback

| Aspect | Rule |
|---|---|
| Purpose | Fixed-choice quality signal |
| Request | `{ v: 1, rating, reason?, lang, corpus_version, model_version }` |
| Response | `204` |
| Validation | Enumerated values only. No free text and no request ID, so a row cannot be tied to a message |
| Guest, limits | Valid session cookie; address limit |
| Caching, idempotency, timeout | `no-store`; duplicates accepted; 2 s |

## GET /api/health

Returns `{ v, status: "ok"|"degraded", chat: "available"|"paused" }`. It makes no inference call and exposes no versions, counts or account details. `no-store`, 1 s timeout, address limit.

## Versioning

Additive fields keep version 1. Removing or changing meaning needs version 2, served alongside version 1 for at least 7 days because installed web apps update late.
