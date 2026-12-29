# Geeta AI independent audit · December 2026

Reviewed main at `6e9e0703c1c3ddbc2512d65ff625beff3f8fb44f`. Findings run from greatest to least user harm. Evidence is local to this revision. **Suspected** identifies consequences or conditions I could not verify. No application changes, live requests, cloud operations or paid inference.

## Evidence and coverage

Node 24.22.3, locked dependencies, `npm test` passed 17 tests across five files. `npm run build:web` passed. For source checks I ran `grep -n`, `git grep -n` and `nl -ba` on the files cited below. Line ranges refer to the audited revision. For the probes below I ran `node --import tsx --input-type=module` with inline scripts, synthetic fixtures and local doubles. The SQLite setup follows `tests/integration/api-corpus-privacy.test.ts:17–37`. No production corpus ingestion.

**Route inventory** from `grep -nE 'path|await|catch' src/worker/router.ts` and the integration tests. All line numbers in this table refer to that router.

| Method and path | Local review |
|---|---|
| GET /api/health | 47–73 reads corpus metadata, no inference |
| POST /api/chat | 96–98 delegates to the orchestrator, the only inference route |
| POST /api/session/clear | 101–105 expires the cookie, no body needed |
| GET and POST /api/verses/search | 31–44 rejects GET with 404. 109–175 bounds POST and queries FTS with no-store |
| GET /api/verses/:chapter/:verse | 177–226 bounds numbers and publicly caches corpus data. Edition is a preference, so an unknown ID still selects a default per src/data/corpus-repo.ts:127–139 |
| POST /api/feedback | 229–281 verifies session and inserts feedback |
| GET /api/browse/chapters, /api/browse/chapters/:chapter, /api/browse/concepts | 285–333 read public corpus data and return 503 on exceptions |

Router lines 76–94 reject mismatched origins and require JSON except for clear. `src/worker/security.ts:39–75,85–111,279–286` strips CORS grants, sets CSP, framing and referrer controls, accepts absent Origin, bounds streamed bytes and issues Secure, HttpOnly, Strict cookies. `src/shared/constants.ts:7–19` sets 16,384 bytes, 1,500 message units, six history items, search length 200 and limit 20. I found no route reading another session's transcript. The shared-device failure below is separate. No tracked .env, .dev.vars or PEM files surfaced in `git ls-files` filtering.

## High harm

### 1. Clear can restore and resend a private question · PRV-04

**Proof.** In a stub DOM I imported web/src/main.ts, fired DOMContentLoaded, enabled history, submitted “demo”, held a ReadableStream open, rejected the clear fetch, then closed the stream. The UI claimed cookie deletion, storage went from empty back to one user turn, and the next mocked POST contained “demo” in history. Lines 505–511 always confirm success. Lines 353–362 commit even after interrupted EOF, 47–50 persist when enabled and 246 resends. A later user on the same open page can inherit context. This test did not show a remote account leak.

**Smallest fix · medium.** Invalidate pending turns on clear with a generation counter, abort the reader, discard stale completions and report cookie deletion only after 204. Test clear during a pending response with storage on and off.

### 2. Follow-up safety and guidance lose prior context · TRD-04

**Proof.** src/worker/chat-orchestrator.ts:342–344,542–546,770–776 prices history for safety and supplies it to both calls. I captured the two request objects sent to a fake AI binding by CloudflareWorkersAIProvider with a unique history marker. Neither contained it. src/ai/provider-port.ts:476–494,532–576 builds both prompts without history. A follow-up like “it happened again” therefore reaches safety without its antecedent. **Suspected** missed classification or inappropriate advice.

**Smallest fix · medium.** Pass bounded, explicitly untrusted context to both stages and price the actual payload. Test a short follow-up whose interpretation depends on the preceding turn.

### 3. Assessment failures lose the support panel during streaming

**Proof.** Source trace through src/worker/chat-orchestrator.ts:548–559 and web/src/main.ts:251–276,331–334. A failed classifier sends an SSE error with safety and support. Only the HTTP error path builds the unassessed panel with phone contacts. The SSE handler shows just “I could not check this message right now.” An invocation failure at lines 509–519 has the same problem.

**Smallest fix · small.** Route both error formats through the same support renderer and test both with identical safety metadata.

### 4. Missing production configuration silently selects development controls · SEC-08

**Proof.** Source trace of src/worker/index.ts:52–68,75–81. A missing signing secret selects a fixed development value. Missing Turnstile configuration or unavailable AI can select the local verifier. Missing AI also selects mock guidance. Siteverify at lines 35–43 checks success alone. **Suspected** production exposure. I did not inspect deployed bindings or attempt access.

**Smallest fix · small.** Restrict development defaults to explicit local mode. Return a controlled unavailable response for affected production routes when required bindings are absent. Validate the expected hostname and any configured action.

### 5. A visitor's inference allowance extends past the guidance limit · SEC-08, CST-02

**Proof.** `git grep -n checkAddressLimit src` found only src/worker/chat-orchestrator.ts:86,229. The Worker dependency object in src/worker/index.ts:75–102 never supplies the check. I sent 11 ordinary “Explain Gita 2.47” turns through routeRequest with one local session and counted 11 safety calls. Turn 11 returned “Hourly guidance turn limit reached” and cards. Attempts are capped at 30, turns at 10. Safety, optional embedding and reservation extension precede turn admission (orchestrator lines 302–325,542,612–620,722–755). Lines 354–379 can use the safety pool when guided admission fails. No address quota spans sessions in this code. **Suspected** shared daily exhaustion by one visitor. External limits and real charges are unknown.

**Smallest fix · medium.** Wire the address limit, check remaining turns before paid retrieval and extension, retain atomic turn admission, and separately bound contextual safety while keeping immediate support available.

### 6. Time limits do not stop waiting for AI or verification · TRD-04

**Proof.** With an already aborted signal the fake binding still received both calls in probe 2. src/ai/provider-port.ts:476–494,521–524,532–576,595–609 ignores cancellation. The timers at src/worker/chat-orchestrator.ts:93–104,538–546,762–779,792–804 signal abort but await the provider directly. The 4/20/8 second ceilings and 40 second overall target in src/shared/constants.ts:23–34 cannot enforce completion. Siteverify has no timeout or exception mapping (src/worker/index.ts:35–43 and orchestrator line 272). web/src/main.ts:235–249,353–369 disables send until the read finishes. **Suspected** prolonged waiting and work continuing after disconnect.

**Smallest fix · medium.** Bound each await by remaining time, propagate cancellation where supported, stop subsequent stages on abort, and treat outstanding charges as unknown. Give verification failures a structured 503 and the client an idle timeout with retry.

### 7. Concurrent corrections can erase a budget overrun · CST-02

**Proof.** In-memory SQLite, OperationsRepository in src/data/ops-repo.ts:149,198–218. With a 100 milli-Neuron reservation, invoke it, settle 10 reliably, then run the following with settle wrapping ops.settle for that same ID and reliable reports.

```js
await Promise.all([settle(140), settle(20)])
```

Final used and reported were **20**, discrepancy **0**, instead of 140 and 1. Both writes computed maxima from a stale read. This can remove the guided hold at lines 51–52. **Suspected** real occurrence because the normal orchestrator settles once per ID (src/worker/chat-orchestrator.ts:481–495).

Control test with Promise.all over 50 distinct 100-unit reservations under a 1,000 cap granted exactly 10. The aggregate at src/data/ops-repo.ts:46–55,270–276 counts either open reserved or settled used once. I found no parallel double charge there. The existing “concurrent” test at tests/unit/ledger.test.ts:19–32 awaits each request in a loop.

**Smallest fix · medium.** Compute maxima and sticky discrepancy from current SQL columns in one atomic update. Test both correction orders and simultaneous initial settlement against the same ID.

### 8. Missing usage can charge too little or hold too much · CST-02

**Proof.** Source trace of src/retrieval/hybrid.ts:41–55,166–191. The embedding timeout races an existing promise. Failure leaves usage absent. src/worker/chat-orchestrator.ts:487–501,620 skips missing embedding usage, allowing an otherwise reliable partial total to settle. Conversely, src/ai/provider-port.ts:451–465 treats token-only reports as unreliable, so src/data/ops-repo.ts:175–191 charges the entire reservation. A failed settlement is swallowed at orchestrator line 491. Scheduled cleanup charges the full hold after the age cutoff on its next run (src/worker/index.ts:105–111, wrangler.toml:59). Users may see busy or paused guidance despite few completed answers.

Pricing is provisional. `grep -n max_tokens src/ai/provider-port.ts` gives 80/550/200 at lines 492,574,607 versus 64/600/180 in src/shared/constants.ts:41–49. src/ai/pricing.ts:68–81 also estimates two draft bytes per token despite its four-byte comment. **Suspected** net billing error in either direction. No actual usage was measured.

**Smallest fix · medium.** Track attempted calls separately from received reports, flag incomplete totals, log settlement failures without content and reconcile uncertain holds. Derive limits from shared model configuration and serialized prompts.

## Moderate harm

### 9. A valid long question blocks subsequent chat

**Proof.** Node validateChatRequest accepted an English message of 1,001 characters. With that same text as one user history item and “next” as message it returned “Invalid history text.” web/src/main.ts:246,360–362 retains the entire question. src/worker/security.ts:150,160–175 enforces 1,000 per history item. Rejected turns never advance history. Six large Hindi items can also exceed the byte limit.

**Smallest fix · small.** Bound each history item and drop oldest turns until serialized UTF-8 fits. Preserve the current question.

### 10. Search can discard an explicit verse or promote irrelevant ones · TRD-08, TRD-09

**Proof.** I ran runHybridRetrieval against synthetic SQLite without semantic search, then with one fake vector match. src/retrieval/hybrid.ts:71–100 applies the topic exclusion before exact resolution. Lines 148–160,179–205 combine FTS, aliases and vector ranks and keep three without a similarity floor.

| Local input | Result |
|---|---|
| Explain Gita 2.47 / गीता २.४७ / Gita 2.47 samjhao | Each resolved 2.47 |
| Gita 2.47 on smartphone distractions | Parsed exact, returned zero cards |
| anger / गुस्सा / gussa / krodh | Each ranked 2.62 then 2.63 |
| not anger but duty | 2.47 followed by both anger cards |
| zzqq with a single 0.00001 similarity match | Returned 2.63 |

src/shared/language.ts:102–110 keeps negation as an OR term. src/data/corpus-repo.ts:349–357 matches individual alias tokens. The mock vector adapter filters nonpositive scores while the real one forwards matches (src/retrieval/vector-port.ts:86–112). **Suspected** frequency and exact rankings in production.

**Smallest fix · medium.** Honor explicit references first, suppress explicitly excluded concepts and calibrate a minimum relevance threshold on multilingual no-answer cases.

### 11. Verse Browser misses aliases and labels outages as empty results

**Proof.** In the same probe corpus.searchFts('krodh',10) returned zero while chat found two. src/worker/router.ts:140–166 uses lexical OR alone. scripts/ingest-public-domain.ts:138–150,158–180 indexes English and Sanskrit separately from concept aliases. Hindi and Hinglish equivalents depend on literal matches in Browse. Router lines 166–174 return JSON 503 on DB errors. web/src/main.ts:571–593 treats missing results as zero and names a synthetic corpus, contradicting web/index.html:110. **Suspected** production recall loss.

**Smallest fix · small.** Check response status before parsing hits, remove the fixture label and reuse alias expansion on empty searches.

### 12. Feedback is mislabeled and retention jobs are incomplete · PRV-01

**Proof.** web/src/main.ts:152–161 sends a fixed mock model version despite wrangler.toml:32. src/worker/security.ts:242–246 accepts arbitrary bounded version strings. src/worker/router.ts:229–274 inserts each valid session submission without a feedback quota. `git grep -n 'DELETE FROM' src` found only src/data/ops-repo.ts:246 for reconciled rows. `git grep -n 'reconcile(' src` found only the definition at line 236. The scheduled handler at src/worker/index.ts:105–111 never purges counters or feedback despite docs/PRIVACY_AND_SECURITY.md:76. **Suspected** retention beyond policy if no outside job exists.

**Smallest fix · medium.** Stamp trusted versions server-side, cap feedback, and schedule bounded deletes for expired records with explicit reconciliation for undisputed closed rows.

### 13. Slow chapter requests can leave a blank or stale screen

**Proof.** Source trace of web/src/main.ts:384–401,465–467 and src/worker/router.ts:307–316. The asynchronous click runs after the outer try completes. Network rejection leaves “Loading chapter” visible. A JSON 503 clears the panel then iterates missing verses. Two responses render in arrival order even if the user switched chapters.

**Smallest fix · small.** Check status and catch inside the click callback, ignore stale responses and offer retry or cached content.

## Lower harm

### 14. Installation downloads every chapter on a metered phone

**Proof.** `npm run build:web` measured 2.98 kB HTML, 2.05 kB CSS and 5.42 kB JS gzipped, excluding the external widget. web/src/main.ts:437 registers the worker. web/public/sw.js:5–20 fetches the full offline file at install. `wc -c dist/web/data/chapters.json` gave 1,138,570 bytes and `gzip -c dist/web/data/chapters.json | wc -c` gave 184,357. This is background traffic. Actual transfer size is **suspected** to vary by encoding.

**Smallest fix · small.** Keep support available offline immediately and offer the full download on request with its size.

### 15. Section selection lacks valid accessibility semantics

**Proof.** `grep -nE 'aria|tab' web/index.html` shows ordinary buttons with aria-selected at lines 36–39. web/src/main.ts:454–465 toggles that unsupported button state and hides panels. **Suspected** failure to announce selection on phones.

**Smallest fix · small.** Keep native buttons, use aria-pressed and aria-controls, then check announcement and focus with a phone screen reader.

## Additional failure and trust checks

- src/worker/chat-orchestrator.ts:307–325,407–416 returns 503 for early operations failures and 429 for attempt limits. Lines 621–630 report corpus failure via SSE. Lines 822–855 retry once only after zero accepted segments with time and budget available. Provider exceptions skip that retry. Lines 895–915 preserve partial guidance or cards when possible.
- src/shared/sse-client.ts:43–54 reports interrupted EOF. A thrown reader error instead shows the generic connection warning at web/src/main.ts:363–365. The stub DOM test in finding 1 exercised interrupted EOF.
- **Suspected** prompt confusion, no demonstrated injection. Source review at src/ai/provider-port.ts:538–574 found evidence and the question concatenated in one user message. No model tools were supplied. web/src/main.ts:28–36,310–317 renders text as textContent. Separate untrusted fields with structured serialization and test evidence attribution with a mocked response (**small**).

## Five fixes to do first

1. Prevent cleared conversations from returning in storage or subsequent requests.
2. Restore bounded context for assessment and guidance.
3. Show support consistently when safety assessment fails.
4. Require production identity and verification bindings before enabling chat.
5. Enforce address and session quotas before expensive work while preserving immediate support.

## What I could not check

Live settings, secrets, external rate rules, CDN headers, real Turnstile outcomes, D1 scheduling and contention, external cleanup, model behavior, actual billing, production verse relevance and Vectorize scores remain unverified. SQLite and mock promises demonstrate local interleavings only. I did not measure a physical phone, screen reader, radio conditions or real network transfer. The four previously reported issues were excluded.
