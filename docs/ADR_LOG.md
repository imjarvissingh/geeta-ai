# ADR log — Geeta AI

Version: 0.3 | Status: G1-C correction, pending coordinator review | Date: 2026-12-24

States: `PROPOSED`, `ACCEPTED`, `CONDITIONAL`, `SUPERSEDED`, `REJECTED`. `CONDITIONAL` means the decision is the working baseline and becomes final when its named condition is met.

Identifier rule: an ADR number is never reused. The research report suggested recording the platform choice as "ADR-002"; that number already belongs to the retrieval decision below, so platform is ADR-004. The text of ADR-001 to ADR-003 is unchanged from v0.1; only dated status notes were added.

## ADR-001: Knowledge scope

Accepted by user: Bhagavad Gita plus authentic traditional commentaries (Option B). Other scriptures outside initial scope.

- Status note 2026-12-24: `ACCEPTED`, reaffirmed in [G0 approval](G0_APPROVAL.md).

## ADR-002: Retrieval architecture

Proposed: hybrid retrieval with relational concept edges, evaluate before graph infrastructure. Reason: simplicity and evidence. Alternatives: vector-only, graph DB. Pending benchmark and approval.

- Status note 2026-12-24: `CONDITIONAL`. G0 approved hybrid RAG as the direction. Condition: FEA-05 shows hybrid retrieval beats the lexical-only baseline on the labelled set. Contract: [KNOWLEDGE_GRAPH](KNOWLEDGE_GRAPH.md).

## ADR-003: Platform

Proposed responsive web first; native app later. Pending audience research.

- Status note 2026-12-24: `CONDITIONAL`. Consistent with the G0 choice of Workers Static Assets. Native apps stay deferred. Condition: coordinator acceptance of G1.

## ADR-004: Cloudflare-native platform

- Date / status / owner: 2026-12-24 / `ACCEPTED` (G0) / project owner
- Context: v0.1 TRD listed Next.js, PostgreSQL, Supabase and Vercel as candidates. The budget target is INR 0 recurring.
- Alternatives: Supabase + Vercel (Postgres and RLS, but accounts are out of MVP and free projects pause); Cloudflare front end with Neon Postgres (cross-vendor latency and operations); lexical-only Cloudflare (weak for feelings expressed in Hinglish).
- Decision: Workers, Workers Static Assets, D1, Vectorize and Workers AI behind provider-neutral interfaces, in one modular-monolith Worker.
- Consequences: no row-level security, 10 ms CPU per request on Workers Free, account-wide quotas shared with every other project in the account.
- Evidence: [COST_MODEL](COST_MODEL.md), G0 approval.
- Review trigger: FEA-01, FEA-03 or FEA-05 fails, or the account proves ineligible (OD-02).

## ADR-005: Guest-first and ephemeral

- Date / status / owner: 2026-12-24 / `ACCEPTED` (G0), with an open legal question / project owner
- Context: v0.1 API and data model assumed accounts, `owner_id` and stored conversations.
- Alternatives: accounts with server history; anonymous server history.
- Decision: no accounts, no account or conversation endpoints, no server-side chat persistence. Optional browser-local history after explicit consent.
- Consequences: messages are still personal data processed in transit. DPDP Rules 2025, rule 8(3) requires a Data Fiduciary to retain personal data and processing logs for at least one year; it is due in force about 13 May 2027 and may conflict with this decision. Not resolved here; see LR-01 in [RISKS](RISKS_AND_OPEN_QUESTIONS.md).
- Evidence: [PRIVACY_AND_SECURITY](PRIVACY_AND_SECURITY.md).
- Review trigger: legal advice on LR-01, or any proposal to add accounts.

## ADR-006: Hindi strategy

- Date / status / owner: 2026-12-24 / `ACCEPTED` (G0) / project owner
- Context: Phase 0 found no cleared Hindi translation.
- Alternatives: delay Hindi until an edition clears; commission a scholar-reviewed open translation (kept as a documented option, not a task).
- Decision: Hindi and Hinglish guidance is generated, grounded in cleared sources and labelled as AI-assisted. Research into an authentic Hindi edition runs in parallel.
- Consequences: generated Hindi is never stored in the corpus or attributed to a translator or commentator.
- Evidence: [CORPUS_AND_LICENSING](CORPUS_AND_LICENSING.md). G1 found one promising edition, SRC-14.
- Review trigger: a Hindi edition reaches `APPROVED_FOR_INGESTION`.

## ADR-007: Software and corpus licences are separate

- Date / status / owner: 2026-12-24 / `ACCEPTED` (G0) / project owner
- Context: public repositories commonly apply a code licence to third-party translations they do not own.
- Alternatives: one licence for everything; MIT for code.
- Decision: Apache-2.0 for software and project documentation; every corpus source carries its own recorded rights.
- Consequences: [DATA_LICENSE](../DATA_LICENSE.md) grants nothing until a source is approved. No `NOTICE` file exists because there is nothing to attribute yet.
- Evidence: [CORPUS_SOURCE_REGISTRY](CORPUS_SOURCE_REGISTRY.md).
- Review trigger: first source reaches approval, or a dependency ships a NOTICE.

## ADR-008: Validate complete segments before display

- Date / status / owner: 2026-12-24 / `ACCEPTED` as a G0 mandatory correction / coordinator
- Context: the report proposed streaming prose through a regex that removes bad verse markers. That lets unsupported claims with valid citations reach the user.
- Alternatives: token streaming with a citation filter (rejected); buffering the whole answer (kept as the degenerate one-segment case).
- Decision: status and verified verse cards are sent first; guidance is sent only as complete segments that passed every validator.
- Consequences: slower first guidance, one or more extra inference calls per turn, lower free capacity.
- Evidence: [API_CONTRACT](API_CONTRACT.md), [AI_BEHAVIOR](AI_BEHAVIOR.md).
- Review trigger: FEA-08 or FEA-09 results.

## ADR-009: Edition-aware verse identity

- Date / status / owner: 2026-12-24 / `CONDITIONAL` / architecture
- Context: editions differ by one opening verse in chapter 13. Where it is numbered, every later reference in that chapter shifts by one, so the report's `canonical_id` plus a flag on 13.1 would mis-cite the rest of the chapter.
- Alternatives: 700-verse canonical ID with a Boolean flag (rejected); separate verse tables per edition (duplicates concept edges).
- Decision: opaque internal verse IDs plus an explicit mapping from each edition's printed label.
- Consequences: every displayed reference names a numbering scheme; ambiguous references are disclosed, not guessed.
- Evidence: [DATA_MODEL](DATA_MODEL.md).
- Condition: FEA-04 confirms query cost. Review trigger: an edition that needs a relation the mapping cannot express.

## ADR-010: Immutable versioned corpus database, separate operational database

- Date / status / owner: 2026-12-24 / `CONDITIONAL` / architecture
- Context: corpus rows never change at runtime; counters and feedback do.
- Alternatives: one database with a `corpus_version` column on every table (more joins, riskier rollback).
- Decision: each corpus version is a complete D1 database, switched by binding. Counters and feedback live in a second database.
- Consequences: rollback is a binding change. The free allowance of 10 databases per account limits retained versions. No sync triggers are needed for full-text search.
- Evidence: [DATA_MODEL](DATA_MODEL.md).
- Condition: FEA-03. Review trigger: corpus exceeds 400 MB.

## ADR-011: Reserve inference budget before spending it

- Date / status / owner: 2026-12-24 / `CONDITIONAL` / architecture
- Context: provider alerts are not spending controls, and concurrent requests can oversubscribe a check-then-spend counter.
- Alternatives: rate-limit binding alone (Cloudflare documents it as approximate and per location); Durable Object counter (another service to operate); AI Gateway limits (see ADR-012).
- Decision: one conditional SQL `UPDATE` in D1 reserves the worst-case turn cost before any inference, then settles down to the estimate.
- Consequences: a crash leaves the larger reservation in place until 00:00 UTC, which is the safe direction.
- Evidence: [COST_MODEL](COST_MODEL.md).
- Condition: FEA-10 and FEA-11. Review trigger: counter contention or a second inference provider.
- Status note 2026-12-24: `SUPERSEDED` by ADR-016 for the counter and ADR-017 for the amount. Reserving before spending is kept.

## ADR-012: No AI Gateway in the MVP

- Date / status / owner: 2026-12-24 / `CONDITIONAL` / architecture
- Context: the assignment allows AI Gateway only if privacy, reliability and cost benefits are established.
- Alternatives: gateway with logging and caching disabled.
- Decision: call Workers AI directly.
- Consequences: gateway logs are enabled by default and hold prompts and responses, so one misconfiguration would store private messages. Losing its analytics is acceptable.
- Evidence: Cloudflare AI Gateway logging documentation, checked 2026-12-24.
- Condition: coordinator acceptance. Review trigger: a second provider is approved.

## ADR-013: Model and embedding selection stays open

- Date / status / owner: 2026-12-24 / `PROPOSED` / coordinator
- Context: `@cf/qwen/qwen3-30b-a3b-fp8`, the report's primary candidate, stopped serving on 2026-11-20 (HTTP 410). The report was dated 2026-12-24.
- Alternatives: listed in [AI_BEHAVIOR](AI_BEHAVIOR.md).
- Decision: none yet. FEA-06 and FEA-07 compare `@cf/google/gemma-4-26b-a4b-it` with `@cf/zai-org/glm-4.7-flash`, and two embedding models.
- Consequences: model IDs live in configuration and are never hard-coded in domain logic.
- Evidence: Cloudflare changelog, 2026-11-05.
- Review trigger: completed comparison, or a deprecation notice for any candidate.

## ADR-014: No R2 in the MVP

- Date / status / owner: 2026-12-24 / `ACCEPTED` as an MVP exclusion (RES-018) / coordinator
- Context: the text corpus fits D1; the report states that R2 needs a payment method.
- Alternatives: R2 for scans or snapshots.
- Decision: exclude R2. Scans are referenced by URL and hash.
- Consequences: no object storage to secure or bill.
- Evidence: RES-018.
- Review trigger: audio or hosted scans are approved.

## ADR-015: Age eligibility

- Date / status / owner: 2026-12-24 / `PROPOSED`, undecided / project owner with legal advice
- Context: under DPDP Act 2023 a child is anyone under 18. Guest access does not remove obligations.
- Alternatives: A, 18+ by terms and notice; B, open to minors with verifiable parental consent; C, open without a gate.
- Decision: none. Engineering recommends A for a first release, with minor-safe behaviour regardless. Public launch is blocked until OD-01 and LR-02 close.
- Consequences: no age verification or identity collection is specified.
- Evidence: [PRIVACY_AND_SECURITY](PRIVACY_AND_SECURITY.md).
- Review trigger: legal advice.

## ADR-016: Reservation ledger with monotonic settlement

- Date / status / owner: 2026-12-24 / `CONDITIONAL`; direction approved by the owner in [G1-R approval](G1_R_APPROVAL.md) / architecture
- Context: the single counter of ADR-011 could not tell reservations apart. Settling twice let use pass the cap unseen, use above a reservation was lost, and cancelled calls were recorded as almost free (FEAF-004). The first ledger proposal kept its first report even when that was zero (G1R-002), and had no rule for an overage or for deleting rows (G1R-001, G1R-006).
- Alternatives: keep the counter (rejected, defects reproduced twice); first report wins (rejected, hides later use); let settlement fail above the cap (rejected, hides real use); Durable Object counter (kept as the fallback if D1 fails FEA-11).
- Decision: one row per turn. Admission is one atomic statement over open reservations plus recorded use. Settlement takes cumulative reports and never lowers recorded use. Missing or zero reports after a call are charged at the reservation. Use above a reservation is recorded in full and stops guidance until a maintainer reconciles it. Closed rows are deleted after 30 days.
- Ambiguity resolved: the audit says a settled ID ignores later settlements and also that use is the maximum reported. Both hold because repeated or lower reports change nothing, while a higher reliable report raises recorded use.
- Consequences: the cap governs admission, not what a provider does afterwards. Unknown use makes the service stop earlier. One unexplained overage pauses guidance for everyone until a person acts.
- Evidence: [COST_MODEL](COST_MODEL.md#budget-controls), [DATA_MODEL](DATA_MODEL.md#budget-ledger), [G1-C report](G1_C_CORRECTION_REPORT.md#targeted-checks).
- Supersedes: ADR-011, the counter.
- Condition: FEA-10, and FEA-11 on remote D1. Review trigger: ledger sums exceed the row budget, or any production discrepancy.

## ADR-017: Reservations sized from the final request, in stages

- Date / status / owner: 2026-12-24 / `CONDITIONAL`; direction approved by the owner / architecture
- Context: 200 Neurons per turn was not a worst case (FEAF-006), and the experiment's estimate did not measure the prompt that was built (G1R-004). The generation prompt is unknown until retrieval ends.
- Alternatives: a larger fixed amount (wasteful, still a guess); one estimate at admission (must guess the evidence size); a tokenizer in the Worker (CPU cost, and tied to one model).
- Decision: reserve safety and embedding first. After retrieval, build the request, price it and extend the reservation before generation and validation. Extend again for the one permitted regeneration. A refused extension means the calls do not run. Enforce byte limits. A model with any unknown cost element is not used.
- Consequences: more D1 writes. Fewer turns can run at once, so `BUSY` is more common. One token per byte is provisional.
- Evidence: [COST_MODEL](COST_MODEL.md#reservation-size).
- Supersedes: ADR-011, the amount.
- Condition: verified cost profile, FEA-10 and FEA-13. Review trigger: model selection (ADR-013) or any use above a reservation.

## ADR-018: Four explicit safety states

- Date / status / owner: 2026-12-24 / `CONDITIONAL`; direction approved by the owner / architecture with the safety reviewer
- Context: the specification said support is never refused, but an indirect signal from a visitor without a session, or with both pools empty, was refused and never assessed. Nothing told the visitor (FEAF-008, raised to HIGH in the audit).
- Alternatives: narrow the promise to a support link (rejected, a link is not an assessment); assess everyone without limits (rejected, bots would drain the budget); keyword screening only (rejected by G0).
- Decision: screen matched, assessed, not assessed, offline. Static support and the screen need no inference, session or budget. When the assessment cannot run, the reply says so. Refusals do not use the guidance allowance (G1R-003).
- Consequences: some indirect distress will still go unassessed, and this is now visible rather than hidden. Whether that is acceptable is not an engineering decision.
- Evidence: [SAFETY_AND_ESCALATION](SAFETY_AND_ESCALATION.md#safety-states).
- Supersedes: none.
- Condition: SFT-01 before public release. Review trigger: reviewer findings, or an age-eligibility decision.

## ADR-019: POST-only private search, tracing off

- Date / status / owner: 2026-12-24 / `CONDITIONAL`; direction approved by the owner / architecture
- Context: search text in the URL was kept by the local trace store even with query redaction on (FEAF-010). `observability.enabled` controls logs, not traces (G1R-007).
- Alternatives: keep GET with redaction (rejected, it failed locally); redirect GET to POST (rejected, the text is already in the URL).
- Decision: `POST /api/verses/search` only. Traces, invocation logs and Workers Issues are explicitly off. Logs use a field allow-list.
- Consequences: searches cannot be bookmarked or shared by link, and debugging has less data.
- Evidence: [PRIVACY_AND_SECURITY](PRIVACY_AND_SECURITY.md#observability), Cloudflare documentation checked 2026-12-24.
- Supersedes: none.
- Condition: FEA-14 on the deployed platform. Review trigger: a request to turn tracing on, or a change in Cloudflare's defaults.

## ADR-020: Contract details settled by the local implementation

- Date / status / owner: 2026-12-24 / `CONDITIONAL`; accepted by the owner subject to independent review of the G2-C corrections / G2-A implementation
- Context: writing the first implementation raised points the frozen contract left open. None changes the meaning of an existing field.
- Alternatives: guess silently (rejected); hold the work until each was answered (rejected, all are additive and reversible).
- Decision: (1) A model request is one finished string plus an output limit. The string that is priced is the string that is sent. (2) A provider's draft and verdicts have type `unknown` until validated. (3) There are two Worker entry files. The release entry has no providers and cannot import mocks, so no setting can turn mocks on. (4) `citations` carries passages and other schemes' numbers. (5) Two warnings are added: `CHAPTER_NEEDED` and `SOURCE_NOT_AVAILABLE`. (6) A reference that does not exist ends an assessed stream with `error`. (7) Generation sees only the history that the safety assessment saw. (8) Explanations may name a verse only if it was cited; other kinds of text may not name one at all.
- Consequences: clients must ignore unknown warnings, which the contract already required. A real provider needs a new entry file and its own review.
- Evidence: [G2-A report](G2_A_FOUNDATION_REPORT.md).
- Review outcome, G2-C: the audit accepted seven points as they are. Point 3 needed a correction: the deterministic screen sat on the mock provider, so it is now injected on its own. Point by point: [correction report](G2_C_CORRECTION_REPORT.md#6-adr-020-point-by-point).
- Supersedes: none.
- Review trigger: the first real provider adapter, or version 2 of the contract.

## ADR-021: Two in-sentence rules in the reference grammar

- Date / status / owner: 2026-12-24 / `CONDITIONAL`; provisionally accepted by the owner, with ambiguity and multilingual regression testing / G2-A implementation
- Context: four evaluation sentences name a verse with no cue, such as "Does 18.66 mean giving up all duties?", and the G1-C grammar missed them (FEAF-009).
- Alternatives: accept any dotted pair in a sentence (rejected, "My CGPA is 7.5" would show a verse); ask a model (rejected, costs inference and cannot be checked); leave them to search (rejected, search cannot find a verse by its number).
- Decision: add the "Asked" and "Preposition" forms. Both need a possible chapter and verse and no measuring word.
- Consequences, as first proposed: all four sentences are read. A sentence such as "Does 2.5 mean anything?" about something else would show a verse; that is visible, labelled and harmless next to a missed reference to a named verse.
- Review outcome, G2-C: the audit rejected that last point, and the owner directed that uncertain intent is asked about. An "Asked" pair is now a reference only when the message also names the text or one of its subjects. Otherwise the reply is `REFERENCE_UNCLEAR`, with the possible verse offered as a button and no verse shown. Hindi and Hinglish asking forms, a lone number, an impossible pair and an unlisted edition were added.
- Evidence: [DATA_MODEL](DATA_MODEL.md#reference-grammar), parser tests in the [G2-A report](G2_A_FOUNDATION_REPORT.md).
- Supersedes: none.
- Condition: fluent Hindi and Hinglish review; TRD-09 stays open. Review trigger: any wrong verse shown for an ordinary number.

## ADR-022: Feedback versions come from a signed receipt

- Date / status / owner: 2026-12-24 / `CONDITIONAL`; direction approved by the owner / G2-C implementation
- Context: `POST /api/feedback` stored whatever model version the browser sent. A made-up name was recorded as fact (G2R-002).
- Alternatives: look the answer up by request ID (rejected, it needs stored answers); trust the browser and check a list of known versions (rejected, still forgeable); use the current server version (rejected, wrong after a release).
- Decision: when generated text was shown, `done` carries `feedback_receipt`: a random ID, the model and corpus versions, the language, and issue and expiry times one hour apart. It is signed with the session key under the purpose `feedback:`, and the signature covers the session hash, which is not sent. The feedback route reads the versions from the receipt only. The receipt ID is unique in the table, so sending it again succeeds and adds nothing; the first rating stands. The ID is removed within two days.
- Consequences: feedback closes with the session. A visitor cannot change a rating. The request format changed before any release, so version 1 is kept.
- Evidence: `tests/integration/turn.test.ts`, [API_CONTRACT](API_CONTRACT.md#post-apifeedback).
- Supersedes: none.
- Condition: independent review; the receipt has not been used on the deployed platform. Review trigger: key rotation, a second signing purpose, or a real model.

## ADR-023: Clearing keeps the session and its limits

- Date / status / owner: 2026-12-24 / `CONDITIONAL`; conflict resolved by the owner / G2-C implementation
- Context: UX_SPEC and the browser review asked for one action that also deletes the session cookie (G2V-001). The cookie carries the hourly limits, so deleting it on request would hand out a new allowance.
- Alternatives: delete the cookie (rejected by the owner); clear the page only (rejected, the owner asked for a protected endpoint); keep a server list of cleared sessions (rejected, it stores more to say less).
- Decision: the page clears itself first. `POST /api/session/clear` then confirms a valid session and changes nothing: no cookie, counter, reservation or budget. There is no stored conversation for it to delete.
- Consequences: the session lasts until it expires, at most one hour, and the page says so. A failed confirmation is reported separately; the page is empty either way.
- Evidence: `tests/integration/turn.test.ts`, `tests/e2e/browser.test.ts`.
- Supersedes: none. It corrects the session-clearing row of UX_SPEC.
- Review trigger: accounts, stored history, or a change to session limits.

## Template

ID / date / status / context / alternatives / decision / consequences / evidence / owner / review trigger. Never rewrite accepted history; supersede with new ADR.
