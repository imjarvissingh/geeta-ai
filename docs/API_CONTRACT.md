# API contract — Geeta AI

Version: 0.3 | Status: G1-C correction, pending coordinator review | Date: 2026-12-24

Specification only. No endpoint exists. Contract version: 1.

## Common rules

- JSON in and out, UTF-8, unknown fields rejected.
- Same origin only. No CORS headers are sent. State-changing requests need `Content-Type: application/json` and a matching `Origin`.
- `X-Request-Id` is random per request. It is not stored with any user data.
- Errors before a stream starts use HTTP status and `{ "error": { "code", "message", "retry_after_s"?, "resets_at"? } }`. Messages contain no internals, no database text, and never echo input.
- Every error from `/api/chat` also carries `safety` and `support`; see [safety states](#safety-states).
- No route accepts message, history or search text in a URL.
- There are no account or conversation endpoints (RES-005).

| Code | HTTP | Meaning |
|---|---|---|
| `INVALID_INPUT` | 400 | Schema or size failure |
| `VERIFICATION_REQUIRED` | 403 | Turnstile missing or failed |
| `VERSE_NOT_FOUND` | 404 | No such reference in any approved edition |
| `PAYLOAD_TOO_LARGE` | 413 | Raw request body over 16,384 bytes, counted before parsing |
| `RATE_LIMITED` | 429 | Session or address limit; `retry_after_s` included |
| `SAFETY_UNAVAILABLE` | 503 | The contextual safety assessment itself failed or timed out |
| `BUSY` | 503 | Budget is held by requests still running; `retry_after_s` included |
| `BUDGET_EXHAUSTED` | 503 | The request cannot fit in today's budget even when running requests finish; `resets_at` included |
| `UNAVAILABLE` | 503 | A provider or other dependency is down, or guidance is stopped by a budget discrepancy |

Every error screen in the client links to the static support page. That link is not an assessment.

`BUSY` never means the day's budget is spent, and `BUDGET_EXHAUSTED` is never used for a temporary hold. While guidance is stopped by a budget discrepancy, the message promises no time and `resets_at` is left out, because a person has to close it. The client does not retry any of these by itself. After `retry_after_s` it enables the send button again, and attempts are limited per session.

## Safety states

Each `/api/chat` outcome says which of these applies. The policy is in [SAFETY_AND_ESCALATION](SAFETY_AND_ESCALATION.md#safety-states).

| State | `safety` value | Carried by |
|---|---|---|
| A. Deterministic screen matched | `SCREEN_MATCHED` | `support`, `done` |
| B. Contextual assessment completed | `ASSESSED` | `support`, `done`, and `error` for later failures |
| C. Assessment could not run | `SAFETY_UNAVAILABLE` | `error`, or the error body |
| D. Browser offline | `OFFLINE` | Set by the client; no request is made |

In state C, `code` gives the cause, such as `VERIFICATION_REQUIRED`, `RATE_LIMITED`, `BUSY` or `BUDGET_EXHAUSTED`, and `support` is `{ text_id, url: "/support" }`. The fixed text says the message was **not** assessed. The page shows the full helpline panel for every cause except `VERIFICATION_REQUIRED` and `RATE_LIMITED`, which get the plain reason and a link to the helplines (ADR-028). `ASSESSED` means the check ran. It does not mean the person is safe.

## POST /api/chat

| Aspect | Rule |
|---|---|
| Purpose | One guidance turn |
| Request | `{ v: 1, message, lang: "auto"\|"en"\|"hi"\|"hinglish", voice?: "krishna"\|"plain", history?: [{ role, text }], turnstile_token? }` |
| Validation | Limits in [TRD](TRD.md#request-limits). `history` is supplied by the client and treated as untrusted, including `assistant` entries |
| Guest behaviour | A valid Turnstile token creates a signed session cookie: `__Host-` prefix, `HttpOnly`, `Secure`, `SameSite=Strict`, 1 hour, random ID with no profile |
| Response | `200 text/event-stream`, events below |
| Rate limits | Coarse limit per address through the approximate rate-limit binding; 30 attempts and 10 admitted turns per session-hour; see [counters](#counters) |
| Caching | `Cache-Control: no-store` |
| Privacy | Message and history exist in memory for the request only |
| Deadline | 40 s for the whole request, shared by every stage; see [deadline](#shared-deadline) |
| Idempotency | Not idempotent. The client never retries automatically; a retry is a user action and a new turn. One exception: after `VERIFICATION_REQUIRED` the page sends the same question once more when the human check has finished. The refused request used no turn and no budget |

If deterministic signals find an acute risk, the support response is returned without Turnstile, session, rate or budget checks and without inference. The page therefore sends every question at once, without waiting for the human check.

### Order of work

1. Read at most 16,384 raw bytes, then validate the schema. This bounds all later work. A refused message is state C, because it was not assessed.
2. Deterministic safety signals. A match sends `support` and `done`: state A.
3. Address limit, Turnstile or session, then the attempt and turn limits. A refusal is state C.
4. Reserve the safety assessment, the reading of what the message is about (ADR-040) and the embedding from the guided pool. If refused, reserve the assessment alone from the safety pool. If both refuse, state C.
5. `status`, then the contextual assessment. If it fails, state C. If support is needed, `support` and `done`: state B.
6. If step 4 used the safety pool, stop here with its refusal code and `safety: "ASSESSED"`. The exception is a message that is only a verse reference, which continues because it needs no more inference.
7. Retrieval, then `citations`. A reference-only message ends with `done`.
8. Build the exact generation request, extend the reservation to cover it, then count the turn. If either is refused, end with `done` and `cards_only`.
9. Generation of up to three complete segments, held in the Worker.
10. Schema, claim, citation, quotation, grounding and safety checks.
11. `guidance` for each accepted segment.
12. `done`, or `error`. Settle the reservation.

Steps 1 and 2 use no inference, database or session. After `citations` has been sent, a budget, deadline or provider problem ends with `done` and `cards_only`, not `error`.

### Counters

| Counter | Counts | Limit | Purpose |
|---|---|---|---|
| Address | Every chat request that passes step 2. An IPv6 /64 counts as one address | 60 per minute, rate-limit binding, approximate | Abuse prevention |
| Session attempts | Every chat request with a session, including refused ones | 30 per hour, provisional | Stops endless retries |
| Session turns | Guidance admitted at step 8 | 10 per hour | The visitor's guidance allowance |
| Address, whole day | Messages and answers from one address in a UTC day, under a code that lasts that day (ADR-029) | After 20 answers or 60 messages, only while less than half of the day's budget is spent. After 300 messages, no AI call | One visitor cannot use up the day by starting new sessions |
| Budget ledger | Neurons | [COST_MODEL](COST_MODEL.md#budget-controls) | Spending |

When a session has no turns left, or its address has had its share of the day, the message still gets the contextual assessment and verse cards. Nothing is embedded, generated or reserved beyond the assessment.

If the deployed Worker lacks a secret, the AI binding or a price for its model, every chat request that passes step 2 gets `UNAVAILABLE` in state C. No development value is used in its place.

A refusal for verification, capacity, budget or an unavailable assessment never uses a turn, and neither does a support reply or a reference-only message (G1R-003). A turn admitted at step 8 counts even if generation then fails.

### Shared deadline

Each stage receives the smaller of its ceiling and the time left, minus 1 s kept for the final event and settlement. Ceilings: safety 4 s, reading 4 s, embedding 2 s, vector 1 s, generation 20 s, validation 20 s. They are not additive: the 40 s limit always wins.

- A database statement is given up on after 5 s, on every route. A write that was given up on may still have happened, so it is never repeated.
- The stream ends with its last event. The cost is written down afterwards.
- Generation or regeneration starts only with at least 12 s left, provisionally.
- Regeneration also needs a granted reservation extension, and happens at most once.
- If the deadline passes before the assessment finishes, state C applies. After it, but before `citations`, the stream ends with `error` and `UNAVAILABLE`.

The first version validates all segments of an answer together, in one validator call. Validating segment by segment would show text sooner and cost more calls; FEA-09 compares them.

### Events

Every `data` is one JSON object with `v`, `request_id` and `seq`, which starts at 1 and increases by 1.

| Event | Extra fields | Count |
|---|---|---|
| `status` | `stage: "searching"\|"reflecting"\|"checking"` | 1 or more |
| `voice` | `voice: "krishna"\|"plain"`, `label`, `reason?`, `message?`, `support?` | 0 to 2, only when `voice: "krishna"` was requested. The last one says who answers |
| `citations` | `bundles[]`, `corpus_version`, `ambiguity?: { requested, shown, alternatives[] }` | 0 or 1 |
| `guidance` | `segment_id`, `kind`, `basis: "scripture"\|"commentary"\|"synthesis"\|"none"`, `text`, `passage_ids[]`, `lang`, `ai_generated`, `label?`, `voice` | 0 to 3 |
| `support` | `safety`, `level`, `resources[]`, `text_id` | 0 or 1 |
| `warning` | `code: "LEXICAL_ONLY"\|"GUIDANCE_WITHHELD"\|"GUIDANCE_UNAVAILABLE"\|"PARTIAL_GUIDANCE"\|"SINGLE_TRADITION"\|"NO_RELEVANT_VERSE"\|"SUPPORT_AVAILABLE"`, `notice`, `message` | 0 or more |
| `error` | `code`, `retryable`, `retry_after_s?`, `resets_at?`, `safety`, `support` | 0 or 1, last |
| `done` | `safety`, `outcome: "complete"\|"partial"\|"support"\|"cards_only"\|"no_evidence"` | 0 or 1, last |

`passage_ids` is never empty when `kind` is `explanation`. `GUIDANCE_WITHHELD` means text was generated and failed its checks. `GUIDANCE_UNAVAILABLE` means it could not be generated or checked, because of budget, time or a provider.

`notice` is the name of the notice in `src/shared/notices.ts`, which holds its words in English, Hindi and Hinglish. One code can have several causes, so the page picks its words by `notice`, in its own language, and shows nothing for a name it does not know. `message` holds the same words in the language of the answer. It is empty for notices that are not for readers: `word_search` and `out_of_scope`. `no_verse` comes only when the app looked for a verse and found none, not when a matter shows none by design (ADR-040). `SUPPORT_AVAILABLE` has no `notice`.

`label` in `guidance` is the same for every segment of an answer: "Written by AI" in its language, or the label of the Krishna voice. The two fixed replies, "which chapter?" and "not about the Gita", are written by code: they carry `ai_generated: false` and no `label`.

`SUPPORT_AVAILABLE` also carries `message` and `resources[]`. It is sent once, before `citations`, when the assessment finds distress. It is also sent once when every draft in the Krishna voice was judged unsafe and the plain guide takes over, or when the message is about an addiction. Then `resources` also holds the de-addiction helpline, and the page shows it as a second line. The page shows one line above the answer, in its own words, with the first contact to tap and the others folded; that line stays on the screen while the answer is being written (ADR-031).

With `place: "under"` it comes last, just before `done`, and holds only Tele-MANAS. The page then shows the same words small, under the answer. It is sent after a failed exam or course, or when someone is afraid of a result, and never beside the line above.
`label` in `guidance` is the same for every segment: "Written by AI" in the language of the answer. The three fixed replies, "which chapter?", "not about the Gita" and "what do you mean?" (ADR-040), are written by code: they carry `ai_generated: false` and no `label`.

`SUPPORT_AVAILABLE` also carries `message` and `resources[]`. It is sent once, before `citations`, when the assessment finds distress, or when the matter is a low mood, an addiction or too unclear to read (ADR-040). For alcohol, tobacco and drugs `resources` also holds the de-addiction number. The page shows one line above the answer, in its own words, with the first contact to tap and the others folded; that line stays on the screen while the answer is being written (ADR-031).

| `outcome` | Meaning |
|---|---|
| `complete` | Everything the request called for was delivered, including a reference-only answer |
| `partial` | Some guidance segments were accepted, others were not |
| `cards_only` | Verified verse cards were delivered and no guidance |
| `support` | Support reply |
| `no_evidence` | No verse, and nothing written by the AI |

```text
event: citations
id: 2
data: {"v":1,"request_id":"r_7f3a","seq":2,"corpus_version":"c1","bundles":[{"verse_id":"V0094","ref":"2.47","scheme":"ch13-34"}]}

```

### Stream rules

- **Ordering.** `citations` precedes any `guidance`. Exactly one terminal event, `done` or `error`. After `support`, no `guidance` follows.
- **Finality.** An emitted segment is never edited or withdrawn. A failed segment is never sent.
- **Failed validation.** Regenerate once with the failure reasons if the [deadline](#shared-deadline) and budget allow. If that is not possible or it still fails, withhold the segment and send `GUIDANCE_WITHHELD` or `PARTIAL_GUIDANCE`.
- **Encoding.** JSON on one line, so line breaks inside text are escaped. Clients decode with a streaming UTF-8 decoder and buffer until a blank line, because network chunks can split a Devanagari character or an event.
- **Client transport.** `fetch` with a stream reader. `EventSource` cannot send a POST body.
- **Heartbeat.** Comment line `: hb` while a provider call is open, every 2 s **provisionally**. The experiment missed a disconnect at 10 s and caught it at 200 ms; 2 s itself is untested.
- **Duplicates and gaps.** Ignore a repeated `seq`. On a gap, or a stream that ends without a terminal event, keep received segments and show "This answer was interrupted".
- **Disconnect.** Noticed at the next write, so up to one heartbeat late. A failed write triggers the request's abort signal, which every open and later stage receives; no new provider call starts, nothing more is reserved, no turn is counted, and timers and readers are released. This also holds if the visitor left between two stages. Aborting ends our wait. It does not show that the provider stopped computing or billing, so a cancelled call without a usage report is charged its reservation. Settlement uses `waitUntil`; if it is lost, the reservation stands.
- **Resume.** Not supported, because answers are not stored.
- **Backpressure.** Await each write. At most three small segments are queued.
- **Unknown events or versions.** Ignore unknown event names; reject an unknown `v` with a refresh prompt.
- **Late failure.** After a segment was sent, a failure ends with `done` and `outcome: "partial"` plus a `warning`, not `error`.

## GET /api/verses/:chapter/:verse

| Aspect | Rule |
|---|---|
| Purpose | Resolve a printed reference to verified records |
| Request | Integers; optional `edition`, which must exist |
| Response | `{ v, corpus_version, primary, alternatives[] }` following [verse identity](DATA_MODEL.md#verse-identity) |
| Errors | `INVALID_INPUT`, `VERSE_NOT_FOUND`, `UNAVAILABLE` |
| Guest, limits | No session; address limit only |
| Caching | `public, max-age=3600`, versioned by `corpus_version` ETag |
| Privacy, idempotency, timeout | No personal data; idempotent; 2 s |

Offline browsing uses static chapter files, not this route.

## POST /api/verses/search

| Aspect | Rule |
|---|---|
| Purpose | Keyword and reference search without inference. A verse number gives that verse, and one that does not exist gives nothing. Each verse is listed once. If no word matches, topic names in English, Hindi and Hinglish are tried |
| Request | JSON body `{ v: 1, q, limit? }`; `q` up to 200 characters, `limit` up to 20 |
| Response | `{ v, corpus_version, results: [{ verse_id, ref, scheme, speaker, snippet, attribution }] }` |
| Errors | `INVALID_INPUT`, `RATE_LIMITED`, `UNAVAILABLE` |
| Caching | `Cache-Control: no-store`; never cached by the service worker |
| Privacy | The query stays in the body. See PRV-01 |
| Old route | `GET /api/verses/search` does not exist and returns 404. It is never redirected, because a redirect would keep the text in a URL. The page has no GET search form |
| Idempotency, timeout | Reads only, safe to repeat; 2 s |

## POST /api/verses/report

| Aspect | Rule |
|---|---|
| Purpose | One tap to say that a verse's Hindi looks wrong (ADR-020) |
| Request | `{ v: 1, verse_id, lang: "hi" }` |
| Response | `204` |
| Validation | The verse must exist. No free text, and unknown fields are refused |
| Guest, limits | No session. The address limit, counted apart from chat. A verse counts at most 20 reports a day; more still get `204` |
| Errors | `INVALID_INPUT`, `PAYLOAD_TOO_LARGE`, `RATE_LIMITED`, `UNAVAILABLE` when the report could not be saved |
| Caching, idempotency, timeout | `no-store`; duplicates accepted; 2 s |

## POST /api/feedback

| Aspect | Rule |
|---|---|
| Purpose | Fixed-choice quality signal |
| Request | `{ v: 1, rating, reason?, lang, corpus_version, model_version }` |
| Response | `204` |
| Versions | `corpus_version` and `model_version` are checked for shape and ignored. The server records its own |
| Validation | Enumerated values only. No free text and no request ID, so a row cannot be tied to a message |
| Guest, limits | Valid session cookie; 30 per session-hour, then `RATE_LIMITED` |
| Caching, idempotency, timeout | `no-store`; duplicates accepted; 2 s |

## GET /api/health

Returns `{ v, status: "ok"|"degraded", chat: "available"|"paused" }`. `degraded` means that the verses or the tables chat writes to cannot be read. `chat` is `paused` then, while a cost dispute is open, and when chat is not set up. It is a cheap look and not a release check, which is `npm run check:release`. It makes no inference call and exposes no versions, counts or account details. `no-store`, 1 s timeout, address limit.

## Versioning

Additive fields keep version 1. Removing or changing meaning needs version 2, served alongside version 1 for at least 7 days because installed web apps update late.

## Guided reading (v1)

GET `/api/browse/paths/restless-mind` needs no parameters, cookie or AI call.
A 200 JSON response is public for 3600 seconds. Fields are `v` (1),
`corpus_version` (string), `id` ("restless-mind"), `scholar_review` ("pending")
and `steps` (ordered array). Each step has

- `verse` — the same VerseBundle as the primary verse lookup result, including
  ref, speaker, scheme, translations and attribution. Preserve source credits.
- `prompt` — an object with string keys en, hi and hinglish. Show the selected
  question separately as an editorial reflection pending scholar review.

Open from any included verse by matching verse_id. Follow array order
(6.34, 6.35, 6.26, 6.17) for the question, reply, practice and daily routine.
Use array position for progress. On 503 UNAVAILABLE show retry and leave
the original verse open. Missing steps never produce partial paths.
