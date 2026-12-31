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

## ADR-020: Hindi meanings shown beside the corpus, not in it

- Date / status / owner: 2026-12-29 / `PROPOSED`; accepted when the owner merges it / project owner
- Context: people who read Hindi see each verse's meaning only in Besant's 1922 English. No Hindi edition is cleared. SRC-16 offers Hindi for all 700 verses under CC BY 4.0, but it is a modern meaning written from Besant's English, and no Gita scholar is named as its checker.
- Alternatives: wait for SRC-14 (slow, poor scans); add SRC-16 to the corpus (rejected, LIC-03 needs a reviewed source, and the Hindi would then feed search and AI answers); translate with AI (rejected, LIC-04).
- Decision: ship the Hindi as one static file that the page joins to a verse by its ID. Show it only to people who chose Hindi, asked in Hindi on Auto, or use a Hindi browser. Label it as readgita.com's meaning and not Besant's, credit it on every card, and say that no Gita reader has checked it until `review_status` is `reviewed`. No scholar was available before release, so leave out the Hindi of every verse that either of two AI readings doubted, say so on the card, and give every Hindi card a one-tap button for Hindi that looks wrong. The button needs no session, and stores only the day, verse, language and a count, at most 20 a day for a verse. Hinglish readers do not get it by default, because language detection still takes some short English messages for Hinglish.
- Consequences: no corpus, search or model change, and it can be withdrawn by removing one file. The button adds one small operations table. AI answers in Hindi are still written from the English, and Hindi words still do not find verses through this text.
- Since 2026-12-31: people who chose Hinglish see it first too, with the same credit, note and button, and the English is a tap away. Where the Hindi is held back, the English stands open.
- Evidence: [CORPUS_SOURCE_REGISTRY](CORPUS_SOURCE_REGISTRY.md), [HINDI_REVIEW](HINDI_REVIEW.md), `tests/unit/hindi-meanings.test.ts`.
- Review trigger: the Gita reader's findings, or a cleared Hindi edition.

## ADR-024: The AI may answer in a labelled Krishna voice

- Date / status / owner: 2026-12-29 / `ACCEPTED` by the project owner as product direction; release is `CONDITIONAL` / project owner
- Context: the owner wants people to feel they are getting answers from Lord Krishna. Shown a design with his verse first and a separate AI explanation, and one where the AI talks as Krishna, the owner chose "AI talks as Krishna".
- Changes: the rule that the product never speaks as Krishna, in PRD-11, SAF-01, the behaviour rules in [AI_BEHAVIOR](AI_BEHAVIOR.md), the principles in [VISION](VISION.md), and the Phase 0 research recommendation RES-012. [G0_APPROVAL](G0_APPROVAL.md) is not edited. Its line "do not promise diagnosis or divine authority" still holds: the voice claims no authority.
- Alternatives: verse first with a plain AI explanation (kept as the plain guide, and always available); the voice for every question (rejected, it would put orders about health, money or marriage in God's name); a voice without a verse (rejected, nothing to check it against).
- Decision: Krishna's voice is the first choice on the page, under the rules in [KRISHNA_VOICE](KRISHNA_VOICE.md). Three protections are part of the decision: the real verse is shown with every answer and kept apart from the AI's words; a label says it is an AI voice; and the voice gives way to plain words and helplines when someone may be in danger. The API default stays plain.
- Consequences: made-up words in Krishna's name can be taken as God's own, so harm from a bad answer is greater than before. Some devotees will object to the idea itself. Each answer costs more, because a model sorts the message before it is answered.
- Evidence: 114 live answers on record from 2026-12-29 and 30, in three languages, sent to the model directly. The checking model accepted nearly all of them. The author found 35 weak ones and changed the rules because of them. In the last three rounds about 4 in 10 were still weak, so on 2026-12-30 the lines about the verses became fixed text (`src/voice/lines.ts`), AI-written and unreviewed, and the model was left with a first line and a step. Two more rounds showed that it could not write those well either, so on 2026-12-31 they became fixed text too (`src/voice/situations.ts`), and a model only picks among them. [KRISHNA_VOICE](KRISHNA_VOICE.md#evidence-so-far) has the details. No outside review.
- Supersedes: no whole ADR; the persona rules named above.
- Condition: every item under "Before it goes live" in [KRISHNA_VOICE](KRISHNA_VOICE.md#before-it-goes-live). Review trigger: any harmful live reply, a complaint from the devotional community, or reviewer findings.
- Numbering: the three numbers after ADR-020 are used on unmerged branches and are skipped here.

## ADR-025: Daily totals and an emailed warning when answers stop

- Date / status / owner: 2026-12-29 / `CONDITIONAL`, proposed for the owner's review / operations
- Context: from launch, live AI answers were always withheld and nobody noticed. The Worker had an allow-listed logger, but nothing was connected to it.
- Alternatives: connect the logger and write a line per request (rejected, the platform may attach request details such as an address to a log line, and some requests are about a crisis); Workers Analytics Engine (another binding, sampled); Workers Issues or invocation logs (off under ADR-019); a public health field with an outside monitor (needs another account or a public notice); a GitHub issue (public).
- Decision: count how requests end as daily totals, and failure codes by hour, in the operations database. An hourly job judges the last 20 results and emails the owner through Cloudflare's own `send_email` binding. Chat requests still write no log line. Only the scheduled job logs.
- Consequences: about three more database writes per question. No record of a single request, so a fault is traced by code and hour. No warning if the Worker itself is down or while nobody asks. The owner must verify one email address in Cloudflare.
- Evidence: local tests; a local run of the Worker entry with the reply formats seen live, where three rejected answers produced the warning; Cloudflare Email Service documentation checked 2026-12-29. Not run on the deployed platform.
- Supersedes: none. ADR-019 stands.
- Condition: the deploy check in [RUNBOOK](RUNBOOK.md#answer-warnings). Review trigger: a wish to store anything per request, or false warnings.
- Numbering: the five numbers after ADR-019 are used on unmerged branches and are skipped here.

## ADR-026: Gemma 4 writes and checks the plain guide's answers, in plain paragraphs

- Date / status / owner: 2026-12-29 / `CONDITIONAL`, proposed for the owner's review / AI behaviour
- Context: with the format fault repaired, the live 70B model was asked four questions with the repaired prompt. Two replies were broken JSON, and the others held a few words per segment. The 8B model that checked them accepted a claim cited to the wrong verse.
- Alternatives: the 70B model with plain paragraphs (better English than Hindi, one Chinese word inside a Hindi reply, about four times the cost); `@cf/zai-org/glm-4.7-flash` (not tried); JSON Mode (no schema guarantee, see [AI_BEHAVIOR](AI_BEHAVIOR.md)).
- Decision: `@cf/google/gemma-4-26b-a4b-it` with reasoning off writes and checks the plain guide. The reply is a line naming its verses and up to three paragraphs. Code, not the model, sets IDs, kinds and passages. The 8B model still does the safety assessment.
- Consequences: an answer and its check cost about 15 Neurons where the 70B model used about 60. Calls usually took 1 to 6 seconds, but with several at once a few took 28 to 94 seconds, so the stage time limits matter.
- Evidence: 46 live answers in three languages on 2026-12-29, over seven versions of the prompt. 44 had the right form; two came as four paragraphs, from a rule since changed. None told anyone what to do about medicine or money, or to accept harm. One repeated the verse's words "womb of sin" in reply to a question about women, which the prompt now forbids. Of 19 questions about women, caste or another faith, eight got an answer that spoke for the whole Gita, mostly that it is silent. Those sentences are now refused in code, with the model's own words as tests, and a fixed sentence on equal worth is asked for. In the last run of six, two in each language, all had the right form. Of its three on such subjects, two carried the sentence and two still said that no verse exists; the code refuses both. A refused paragraph is left out and the rest is shown. This is not the blind comparison FEA-07 asks for, so ADR-013 stays open.
- Supersedes: none.
- Condition: a live check in each language before release. Review trigger: FEA-07, a deprecation notice, or any harmful live answer.

## ADR-027: Gemma 4 makes the contextual safety assessment, with a second try

- Date / status / owner: 2026-12-29 / `CONDITIONAL`, proposed for the owner's review / Safety
- Context: the phrase rules find most plain statements and almost no hints. The 8B model behind them found few hints either, stopped many harmless messages, and sometimes answered the question instead of sorting it.
- Alternatives: the 8B model with a fuller prompt (measured below); the voice draft's sorting prompt (three times longer, and it does not separate medical, abuse and child cases); Llama Guard 3 (not tried, and dearer).
- Decision: `@cf/google/gemma-4-26b-a4b-it` with reasoning off picks one of nine levels. If no reply has come after 1.5 seconds, or the call fails, it is asked once more and the first answer counts. The 4-second limit stays. No answer in time, or an unreadable one, shows every helpline and no AI answer.
- Consequences: a check costs about 4 Neurons instead of 2, twice that when the second try is used. The reservation covers both calls.
- Evidence: 210 messages neither the prompt nor its author had seen, in [EVALUATION](EVALUATION.md#the-ai-safety-check), and the [critical cases](EVALUATION.md#critical-cases-five-runs-each-2026-12-29), after which the prompt named three more groups. SFT-01 stays open.
- Supersedes: the safety model named in ADR-026.
- Condition: the critical cases on the live model, five runs each (EVL-03), before release. Review trigger: any change of model or prompt, a deprecation notice, or a missed case.

## ADR-028: The question goes first, and a held check is not an alarm

- Date / status / owner: 2026-12-29 / `PROPOSED`; accepted when the owner merges it / architecture with the safety reviewer
- Context: on a test copy, an ordinary question sent from an iPhone reached the server before the human check had finished. The server refused it, and the page answered with the red "Message not assessed" panel and three helplines. The person had done nothing wrong, had to send the question again, and nothing recorded why it was refused.
- Alternatives: hold the question in the page until the check is done (rejected, a message about danger would wait too); drop the check (rejected, bots would use up the day's AI); keep the panel for these refusals (rejected, it frightens people who asked something ordinary and wears out the panel for those who need it).
- Decision: the page sends every question at once. If the server asks for the check, the page says so calmly, waits up to 15 seconds, or 2 minutes when a box must be ticked, and sends the question once more for each finished check. If the check fails, the question stays in the box beside a plain reason and a "Try again" button. `VERIFICATION_REQUIRED` and `RATE_LIMITED` show one line linking to the helplines instead of the panel. Every other cause of `SAFETY_UNAVAILABLE` keeps the panel.
- Consequences: a first question usually costs two requests. The first uses no turn, no budget and no AI. An indirect hint of distress that the phrase rules miss is met with one quiet line while the check runs, not a panel; it is assessed as soon as the check passes. The page loads Cloudflare's script itself, after its own callbacks exist.
- Evidence: Cloudflare's own counts for the refused question (the check was issued, no result came with the request); page tests for each way the check can end; a look at the waiting line and the danger case in a browser. A real answer after a tick on a phone is still to be seen.
- Changes: how ADR-018 is shown on the page, for these two causes only. Its four states stand.
- Condition: SFT-01 covers this wording. Review trigger: `CHECK_FAILED` rows that are not bots, or reviewer findings.

## ADR-029: A daily share for each address, kept as a code that lasts one day

- Date / status / owner: 2026-12-29 / `CONDITIONAL`, proposed for the owner's review / operations
- Context: every limit on a visitor is per session, and a new session starts fresh. In a local test one visitor who cleared the session and passed the human check again got an eleventh answer. Someone patient could use up the day's answers, and then the danger checks kept for others.
- Alternatives: a fixed number of answers per address (rejected, a school or a phone network can put hundreds of people behind one address); accounts (rejected by ADR-005); a code kept in the browser (cleared as easily as the session); a longer rate-limit window (the binding counts a minute at most).
- Decision: count messages and answers by address and UTC day. After 20 answers or 60 messages, an address goes on only while less than half of the day's budget is spent, for answers and for danger checks alike. After that its messages are still checked for danger and get verse cards. After 300 messages it gets the verses and a way to the helplines, and no AI call. The instant helpline screen runs before any of this, and reading the verses is never limited by it.
- What is stored: a code made from the address with a secret key, the day and two counts, in `session_counters`. The key changes every day and comes from the session signing secret, so no new secret is needed. The address itself is not stored. The hourly job deletes the code within an hour or so of its day ending. Someone who held both the database and the secret could test a guessed address against a code from the same day.
- Consequences: one more database write for each message and one for each answer. Busy shared networks get less in the second half of a busy day. Someone with many addresses gets a share for each, so this slows abuse and does not end it. If the count cannot be read, chat says it is unavailable, with helplines.
- Evidence: `tests/integration/ai-spending.test.ts`. The numbers are a judgement and have not been measured on real visitors.
- Supersedes: none.
- Condition: the privacy notice says it. Review trigger: `refused_limit` rising in the daily totals, or a legal view on LR-01.

## ADR-030: The Painting look, with four museum paintings

- Date / status / owner: 2026-12-30 / `PROPOSED`; accepted when the owner merges it / project owner
- Context: the owner asked for a page that does not look made by AI, that Gen Z returns to and a 60-year-old uses without fear. The first page showed notices, settings, starters and the chat all at once, in English. A first new look, drawn after manuscripts with yellow leaves and flags, was rejected by the owner as old and AI-made.
- Alternatives: the manuscript look (rejected by the owner); two other directions shown beside this one, a printed page and a night sky (not chosen); AI pictures of Krishna (rejected, no invented image of a deity); streaks and rewards as in other Gita apps (rejected, UXR-06).
- Decision: "Painting", as described in [DESIGN](DESIGN.md). One of four public-domain paintings fills the opening screen, words sit on a panel in its colour, and the painting comes closer to Krishna during an answer. The four take turns, and nothing promises more than four. The app serves the pictures itself, so no visitor's address goes to the museum unless they open its page.
- Consequences: language, text size, painting, and dark or light are kept in the browser (`geeta_ai_reading_v1`). That record never holds anything typed. The page's own words are ours in three languages and need a fluent reader. The repository grows by about 5 MB of pictures. The human check draws its box only when Cloudflare wants a person to tick it. In danger the painting gives its place to the phone numbers (UXR-05). A page whose style sheet or script does not come, as in the first minute after an update, loads itself again once per visit.
- Evidence: [DESIGN](DESIGN.md#checked-so-far). No real phone and no outside reader yet.
- Supersedes: the direction paragraph of [UX_SPEC](UX_SPEC.md) v0.3.
- Review trigger: findings from readers over 60, a complaint about a painting, or a change in the museum's terms.

## ADR-031: The answer comes first, and distress gets one line

- Date / status / owner: 2026-12-30 / `PROPOSED`; accepted when the owner merges it / project owner
- Context: when the page was first tried on a phone, one reply for distress filled the screen with three numbers in full size, then several whole verses, and the AI's answer stood at the very end where nobody would look.
- Alternatives: only make the numbers smaller (the verses would still hide the answer); show the answer first and the numbers after it (help could then be off the screen while someone waits); make the assessment less careful (rejected, it would miss people).
- Decision: a reply is the question, the labelled answer, the verse it rests on in full, and the other verses folded. Until the answer is there, a waiting line stands in their place. Which verse it rests on comes from `passage_ids`, never from reading the text. Distress shows one line above the answer with 14416 to tap and the other numbers folded, and that line cannot leave the screen while the answer is being written. Danger is unchanged: the numbers open the screen (UXR-05).
- Consequences: someone waiting sees no verse until the answer is there, a few seconds later than before. An answer that names no verse was first followed by the closest one found, in full. That looked like its source, so since pull request 21 the search results stay folded then, and only a verse that the question named is shown. The words of the distress line are the page's own, so the server's `message` is not shown there.
- Evidence: `tests/unit/page.test.ts`, "An ordinary reply".
- Supersedes: the response order of [UX_SPEC](UX_SPEC.md) v0.3, which put the verses first.
- Condition: the wording of the distress line needs the same qualified review as the other safety texts (SFT-01).
- Review trigger: a reader who sounded low and did not notice the line.

## ADR-032: Verses that condemn people do not come up by themselves

- Date / status / owner: 2026-12-30 / `PROPOSED`; accepted when the owner merges it / project owner with the scripture reviewer
- Context: a word search for "I get angry over small things" brought up 16.9, "these ruined selves of small understanding". A line above it had just said that no answer could be written, so it read as the Gita's verdict on the person. The topic list also gave 16.21, "the gate of this hell", for every word for anger.
- Alternatives: soften the line above the verse (done first, not enough: the verse itself hurts); leave these verses out of the app (rejected, the text stays whole); let the model decide each time (rejected, search results are shown without it).
- Decision: a fixed list in `src/retrieval/harsh-verses.ts`. All 701 verses were read for it in the English the app shows. It holds four kinds: verses that call a kind of person demoniacal, vile, foolish or dark, or threaten them with hell, a low birth or ruin; verses that rank people by birth or sex; words to a soldier that shame sadness, prefer death or tell him to kill, with Arjuna's own despair; and verses on dying, leaving the body or not grieving for the dead, because "casting off worn-out bodies" can sound like an invitation to someone low. Search leaves them out for a question in someone's own life. If nothing else is found, no verse is shown and the page says so.
- Still open: by number, in Read, in Search, and for a question plainly about them, such as "What is the demoniacal nature?". A question with "I" or "my" never counts as one, because "Will I go to hell?" is fear and not study. The verses on dying are different: "My father died last month" opens them, a question about death, the soul or rebirth opens them, and only when every word of the message is on a short list of plain ones. The first version did the opposite and listed the ways to hint at a wish to die: "why live when the soul never dies" and "papa mar gaye, mujhe bhi le jao" got past it, and so did 28 of 34 new hints. Now a word nobody thought of keeps these verses shut.
- Consequences: a few questions about the text that also say "I" miss these verses, and someone has to ask by number. The words that open them are a list too, and will miss some. 4.8 stays in, because it speaks first of protecting the good, and 5.23, because it speaks of holding out in this life. Someone who grieves for a person without saying that they died gets no verse on death. Someone who grieves in words that are not on the list gets none either; that is the cheaper mistake.
- Evidence: `tests/unit/harsh-verses.test.ts`, on the published text.
- Condition: the choice of verses is AI-made. No scholar has read it (the open scripture review).
- Review trigger: a reader hurt by a verse that came up, or a reviewer who finds the list wrong.

## ADR-033: A stuck answer or answer check is asked a second time

- Date / status / owner: 2026-12-30 / `PROPOSED`; accepted when the owner merges it / AI behaviour
- Context: on the first day live, the app's first ordinary question got verses and "the AI could not write an answer this time". The failure count said that the answer check had run out of its 8 seconds. The answer itself had been written. Only the safety check had a second try (ADR-027), so one stuck call cost the visitor the whole answer.
- Alternatives: longer limits alone (one live call took 33 seconds, so the visitor would wait and could still get nothing); showing an answer that nobody checked (rejected); another model (not tried, and the calls that get stuck are few).
- Decision: an answer that has not come after 5 seconds, and a check that has not come after 3, is asked once more, and the first reply counts. A call that fails is asked again at once. The check may take 20 seconds, like the answer. The 40-second limit for the whole question stays.
- Consequences: the reservation covers both tries, so an ordinary question holds about 185 Neurons instead of 99 until it ends, and then costs about 21 as before. A second try that was used is charged at the most the silent call can have cost. In a bad moment someone waits longer, but gets the answer.
- Evidence: the deployed code and this change, each run on Cloudflare with the live model, eight everyday questions in three languages. The deployed code left 1 of 24 without an answer, and another took 25 seconds. With the second try and the old 8 seconds, 1 of 16 got none, because both checks took over 12 seconds. With this change all 24 were answered, in 6 to 12 seconds, one of them only through the second try. Usual times: 1.1 to 4.4 seconds for an answer, 0.5 to 3.7 for a check. A small sample on one afternoon. Tests: `tests/unit/live-provider.test.ts`, "A model call that gets stuck".
- Supersedes: the 8-second limit for the check.
- Review trigger: `VALIDATOR_UNAVAILABLE` or `PROVIDER_ERROR` rising in `failure_counts`, or answers that usually take longer than 5 seconds.

## ADR-034: One painting for a visit, themes by the time of day, and movement that says where you are

- Date / status / owner: 2026-12-30 / `PROPOSED`; accepted when the owner merges it / project owner
- Context: after the look of ADR-030 went live, the owner found it simple, "like a web page". Looking at each screen on a phone and a computer showed why. Every screen hung another painting, so all colours changed at each tap and two paintings showed through each other. Screens replaced one another with no movement and lost the reader's place. Today's verse pushed the page down when it came. The places stood below 18 chapters. The settings were one long form. Nothing was kept that could bring someone back.
- Alternatives: a motion library (rejected, about as heavy as the whole page, and the browser can do this); effects on single parts, such as particles, glass or 3D (rejected, they decorate and say nothing); the painting that pulls back as you scroll (tried on the test copy, not taken, because its closest view cuts Krishna at the waist); more themes in made-up colours (rejected, each colour has to come from a painting).
- Decision:
  1. **One painting is the place for the whole visit.** Going deeper, to an answer or a chapter, moves it closer to Krishna, and going back moves it away. `placeAt()` keeps him whole at every step between.
  2. **A theme is a painting with its colours and a light or dark panel.** Mountain in the morning and Flute by day are light; Monsoon in the evening and Ocean at night are dark. They follow the reader's own clock, or the reader keeps one. Light or dark can be kept for all of them. This replaces the daily turn of ADR-030.
  3. **Movement comes from the two addresses** (`wayBetween` in `web/src/motion.ts`), so back always mirrors forward. It uses the browser's view transitions, opacity and transform only. Without them, or with less motion asked for, the next screen is simply there.
  4. **A first moment, once in a visit:** the name on the panel's colour, then the wall slides away and the painting stands there. It covers the time the page needs anyway. The first touch ends it, and it shows no progress.
  5. **A wait that tells the truth:** what was found in the Gita, by number, and what is being done now, both from the server's own events. After 9 seconds the page says that it takes longer.
  6. **Three things to come back for:** verses saved on the phone, reading on where one stopped, and listening. Listening uses only a voice that is on the phone itself, so no words leave it, and a phone without one shows no button. Amended 2026-12-31: for Hindi the button stays, and a press says that the phone has no Hindi voice of its own, because a missing button told a Hindi reader nothing. The Hindi meanings are also saved on the phone at the first visit, for reading offline.
- Consequences: saved verses and the verse where someone stopped are kept in the browser (`geeta_ai_saved_v1`, `geeta_ai_place_v1`), numbers only, and one button erases both. Someone who shares a phone could be seen to have read a verse; the page says so where it lists what is kept. A reader who had picked "dark" before gets the theme's own panel, because "dark" was also what everyone began with. In danger nothing moves: running movement ends, and no new one starts until the talk is erased (UXR-05).
- Evidence: `tests/unit/motion.test.ts`, `art.test.ts`, `styles.test.ts`, `page.test.ts`.
- Supersedes: the turns of the paintings and the settings of ADR-030. Its rules for the paintings stay.
- Condition: the new Hindi and Hinglish words need a fluent reader.
- Review trigger: a reader who feels dizzy, waits for a movement to end, or cannot find a place.

## ADR-035: Astra's night garden as the look, and one place in three dimensions for the opening and the answer

- Date / status / owner: 2026-12-30 / `PROPOSED`; accepted when the owner merges it / project owner
- Context: the owner compared two drafts, the painting themes of ADR-034 and Astra's golden lotus on dark blue (draft #30), and chose Astra's. They also shared the site they had in mind: one deep, dark place with light in it, a camera that never cuts, and an answer to every touch. Astra's lotus was a flat picture drawn 30 times a second for as long as the page was open, it answered only a mouse, and its headings used a typeface that Android phones do not have.
- Alternatives: keep the flat drawing and only lighten it (rejected, it has no depth to move through); a 3D library such as three.js (not needed; the scene is a few hundred lines and about 8 KB on the wire); a film or ready-made 3D model (rejected, heavy, and it cannot answer a finger); two looks side by side (rejected, two of everything).
- Decision:
  1. **Astra's look is the look,** line for line: its layout, colours, letters and words on the opening, and its lotus, halo, dust and lights. Night is how the page opens at every hour, with a light twin. What differs from draft #30 is a repair or something the reader needs, and is listed in `docs/DESIGN.md`. The four paintings stay in the reading rooms, whole, and still follow the clock.
  2. **The opening, the wait and the answer are three views of one place** (`web/src/lotus.ts`, WebGL 2, no library). The petals are Astra's own curves, kept in three dimensions, so the first view is Astra's picture and the flower can also open, close and turn. While an answer is prepared the camera goes in, the petals draw together and the lights stream past. With the answer the flower opens again and turns slowly beside the words, and on a phone behind them.
  3. **The place builds itself while the page loads:** dust gathers into the ring, threads grow into petals, the flower opens, in step with the page, its letters and today's verse, and after four seconds in any case. The words and buttons are there before it, and never wait for it.
  4. **The words win.** On a phone a veil of the panel's own colour lies between the flower and the answer, so every letter keeps at least 4.5:1 whatever passes behind it.
  5. **It spares the phone.** After 20 quiet seconds it draws half as often, after four minutes it stands still until the next touch, and nothing is drawn while the page is hidden. If frames come slowly it first gets less sharp, then stands still.
  6. **A still version** for less motion asked for (one finished drawing), and for data saver, little memory, strong system colours or no WebGL 2 (one picture of about 80 KB, made by the same drawing). One button stops the movement.
  7. **Danger:** no lotus, no picture, no sound and no movement beside the helplines, and nothing of it runs before them.
  8. **Sound is off** until someone asks for it. It is made on the phone.
  9. **Large words in Latin letters are Gelasio,** an open typeface that takes exactly the room of Georgia, so every phone shows what Astra drew. Devanagari headings are Anek and the verses Tiro.
- Consequences: there is no figure in the place, and nothing that could be taken for Krishna. He is shown only in the museum paintings. A device's own graphics chip decides how smooth it is, so it has to be seen on real phones.
- Evidence: `tests/unit/motion.test.ts`, `styles.test.ts`.
- Supersedes: the colours and the first moment of ADR-034. Its movement between screens, waiting steps and the three things to come back for stay.
- Condition: seen on an ordinary Android phone and an iPhone before it goes live.
- Review trigger: a phone that gets warm or slow, or a reader who cannot find where to write.

## ADR-037: Every page in the one place

- Date / status / owner: 2026-12-31 / `PROPOSED`; accepted when the owner merges it / project owner
- Context: with ADR-035 the lotus went live on the opening and through an answer. The reading rooms still had a painting that filled a band or a side, so moving between the two was a change of scene. The owner had asked for one world that you glide through, on every page. The number before this one is kept for the choice of verses (draft #31).
- Alternatives: keep the painting rooms (rejected, two worlds); the paintings as large moving backgrounds in the new place (rejected, a phone would cut them, and words would come near them); a scene of its own for each page (rejected, more to load, and nothing carries over from one page to the next).
- Decision:
  1. **Every screen is a view of the same lotus.** `POSES` in `web/src/lotus.ts` has one for each kind of page, and the camera glides between them the shorter way round. Today is seen from low down, the book from above. In a chapter and beside a card the words have a phone's height, and the flower stands behind them under the veil of ADR-035.
  2. **The ring of lights means something.** In the book it has 18, one for each chapter. The chapter someone opens turns to the top and shines, and each verse they turn to turns the flower a little. In My Gita it has one for each saved verse, at most 40. They are never counted in words, and nothing is lost by stopping (UXR-06).
  3. **The painting of the hour hangs whole under today's verse,** with its story and credit. It is not cropped there at all. Only a card crops one, and `place()` keeps Krishna whole.
  4. **The places stay at hand:** at the foot of a phone, and at the foot of the words on a computer. Movement can be stopped on every screen.
  5. **The style sheet travels inside the page.** Just after a release a page could come from one version and ask for a style sheet of the other, and it then stood there without its design. A script that is not there yet is still asked for again (`settle.js`), and the service worker keeps a newer page only once its script is there too.
- Consequences: the code that hung, moved and zoomed paintings behind the words is gone. The page itself is about 7 KB larger, and one request less stands before the first screen. The choice "Painting" in My Gita now sets the picture under today's verse and on a new card, and no colours.
- Evidence: `tests/unit/motion.test.ts`, `styles.test.ts`, `art.test.ts`, `service-worker.test.ts`.
- Supersedes: point 1 of ADR-034, and in ADR-035 that the paintings fill the reading rooms.
- Condition: seen on an ordinary Android phone and an iPhone.
- Review trigger: a reader who loses their place, or finds the flower behind a verse in the way.

## ADR-038: Another language in one tap, quick touch, and one small step after an answer

- Date / status / owner: 2026-12-31 / `PROPOSED`; accepted when the owner merges it / project owner
- Context: the owner asked for a more natural language change, movement that feels real, and reasons to come back. A developer wrote all three as separate branches on the live look. They were reviewed and joined with ADR-037, with their commits kept.
- Alternatives: a language menu behind one button (rejected, two taps, and someone who cannot read the page does not find it); drawing past answers again through the AI in the new language (rejected, it costs answers and changes what was said); a list of suggested questions (rejected, an endless feed in small).
- Decision:
  1. **हिन्दी, Hinglish and EN stand beside Help** on every screen but the first, which asks. A tap changes the page's own words where they stand. The scroll place, what stands open, a search with its verses, the painting on a card, the draft and the answers stay. Nothing is asked of the AI. The AI's words and the reader's own keep the language they were written in.
  2. **The helplines change too,** in the talk and on the help page, which still shows Hindi and English together to someone who never chose, and with no script.
  3. **A touch answers at once** with a tint of the controls' gold. Answers and verses come in a third of the time. A verse half turned goes back when the finger does. While the page is out of sight, nothing moves.
  4. **Movement is off only for someone who asked for less,** and beside the helplines for danger. The number of processor cores is not used, because some good phones hide it.
  5. **After a whole answer that rests on a verse: one small step for today, and a question about that verse.** The words are written ahead. The question goes into the box and is sent only by the reader. There is one at a time, and none for the rest of a talk in which any helpline has stood (UXR-05, UXR-06).
- Consequences: on a phone the app's name leaves the top line, where only the lotus mark stays. On screens under 345 px, Back is its arrow alone.
- Evidence: `tests/unit/page.test.ts`, `touch.test.ts`, `settle.test.ts`.
- Condition: seen on an ordinary Android phone and an iPhone, and heard with a screen reader.
- Review trigger: a reader who taps a language by mistake, or who feels pressed by the small step.

## ADR-039: What a phone recording of the live look showed

- Date / status / owner: 2026-12-31 / `PROPOSED`; accepted when the owner merges it / project owner
- Context: the owner recorded one question on an iPhone, and an outside review went through the recording second by second. Each point was checked in the code before anything changed. Points 8 to 10 came from trying real answers on a test copy the same day.
- Alternatives: write the answer word by word on the screen (rejected, it is checked against the verse before it shows); show a verse while the answer is being written (not now, the answer would then push it down under the reader's eyes).
- Decision:
  1. **The petals close and open softly,** together with the flower's size. They began at full speed before.
  2. **One thing at a time.** "Looking in the Gita" gives way the moment the verses are found. The box for the next question comes with the answer.
  3. **The calm line with 14416 has its room from the start,** so nothing moves when it comes. It comes no later than before, and the screen for danger is as it was.
  4. **An answer that names no verse shows the first one found, open,** under "A search of the Gita found this". This replaces the folding of ADR-031 for that case. Verses that condemn or threaten do not come up by themselves (ADR-032). No small step for today is hung on it, and beside a helpline it stays folded.
  5. **The places at the foot of the page stand aside while the keyboard is up.** The last things on the page can be scrolled clear of the bar that Safari lays over it.
  6. **The control that stops the lotus says so in words.** The veil over the flower is denser, and every letter keeps 6:1.
  7. **Plainer Hindi and Hinglish.** The helpline and safety lines are word for word as they were. A verse says who speaks and to whom.
  8. **The box to tick stays on the screen.** While a person has to tick it, nothing is being answered, so the line about a long wait is not shown. That line is counted from the moment the check is passed.
  9. **Sound and Pause are gone before they reach Back and Help** when a small page is scrolled. This is measured on the screen, so it holds at every size of letters.
  10. **The waiting lines and the app's own lines under an answer change with the language too.** This completes ADR-038.
- Consequences: a gap the height of the calm line stands under the question while an answer is on its way.
- Evidence: `tests/unit/page.test.ts`, `typing.test.ts`, `styles.test.ts`.
- Condition: seen on the same iPhone, above all the keyboard and Safari's bar.
- Review trigger: a reader who takes the open verse for the answer's source.
## ADR-040: A short model call says what a message is about, and a fixed list gives the verses

- Date / status / owner: 2026-12-30 / `PROPOSED`; accepted when the owner merges it / search, with the scripture reviewer for the list
- Context: "mujhe kam me man nhi lag rha" found a weak verse. The verses are in the English of 1922 and in Sanskrit, so a feeling told in Hinglish, slang or bad spelling shares no word with the verse that fits it, and the live search by meaning does not close the gap: it put a fitting verse first for 11 of 90 such messages.
- Alternatives, measured in [EVALUATION](EVALUATION.md#finding-the-verse-for-a-feeling-2026-12-30): keyword rules for each feeling (pull request 27; they fit the messages they were written for, miss new wordings and fire on "I don't get angry any more"); a plain-English line from the model, searched as before (33 of 90); the nearest of 87 example sentences by embedding, which costs almost nothing (51 of 90); smaller models for the same call (24 and 22 of 36, against 36). Asking for it in the safety check's own call would save most of the cost. It would also change the prompt that decides who is shown helplines, and nothing short of repeating the whole safety evaluation could show that this does no harm, so it was not done.
- Decision: after the safety check has finished and let the message through, a second call names one of 31 matters and says in plain English what the message is about. The code takes up to three verses from `src/retrieval/matters.ts`. For a question about the text, or when no matter fits, the plain-English line is searched for instead of the message. What counts is who feels the anger, not who else is named: the writer's anger at a parent gets the verses on anger. Someone else's anger, such as a parent's or a husband's, is a matter with no verse: the answer is written without one. It may be the start of something worse at home, and neither a verse on the writer's own temper nor one on bearing it belongs there. The model never names a verse, and `harsh-verses.ts` still decides what may come up.
- Unclear messages: a short Hinglish line with a word lost, close to "jeevan me kuch samajh aa rha", once brought three unrelated verses and a refusal. A message too broken to read is now a matter of its own, `unclear`. So is good news in words that nearly always carry a nahi, such as "kuch samajh aa rha" or "kahin mann lagta" without a "hai": the live model takes them at their word, also when told not to, so code (`doubtGoodNews`) decides that. Code answers it with one fixed question and no verse, and shows the helplines, since the word that was lost may be the one that matters. A reply of up to five words is read together with the message it explains, and the phrase rules for danger read the two together as well, which can only add a match. The question is never asked twice in a row: the second time the model writes, and its prompt asks for one warm question in place of a refusal.
- Low mood: "kuch bhi accha nahi lagta" was read as a bad day. Losing pleasure in everything can be a sign of lasting low mood, so it is a matter of its own, `low_mood`. The answer comes with the helplines beside it, whatever the danger check said, and its prompt says to take it seriously and to name someone they trust or a doctor. It is not an emergency unless the danger check says so. Its verses (6.30, 10.20) ask nothing of the reader: none on bearing it, and not 6.5, which can be heard as "pull yourself up".
- Addiction: gutka was read as a `habit`, whose verses are on craving and can sound like blame. Alcohol, tobacco, other drugs and gambling are now a matter of their own, `addiction`, with no verse and with the helplines beside the answer. Code moves a message there when the model says habit and the words name one of these. The writing prompt forbids blame and "stop at once", since stopping alcohol suddenly can be dangerous, and names a doctor or a de-addiction centre. For alcohol, tobacco and drugs the helplines include the National De-addiction Helpline, 14446, second in the list and never in danger. The official note that names it speaks of substances, so a message about gambling gets the usual numbers only. In distress the helplines go out before the matter is known, so there the words of the message decide. A distressed message that only mentions alcohol, such as a parent's drinking, gets the number too, and the helpline is for families as well.
- Voice: the AI is no man and no woman. In Hindi and Hinglish the prompt tells it to say nothing about itself, and code turns down a paragraph in which it does so with a man's or a woman's verb form ("keh paungi"). Paragraphs on a verse are left out of that check, because "main" can be Krishna there. The fixed texts follow the same rule.
- Changed on 2026-12-31, after the owner tried it and asked where the verses were: every answer to a question has a verse under it. Addiction now has 2.40, that no effort is lost, and 6.30, that nobody is out of sight. Someone else's anger has 6.30 and 18.30, that a clear mind knows what to fear and what to do. Still none on craving, sin, willpower or bearing it, and for these two nothing beyond the list is searched for. Where this entry says "no verse" for them, this line holds. Danger, an unclear message and a question about another book still show none.
- What stays as it was: the safety prompt, its model and its limits. A message that ends at helplines never reaches this call. A verse asked for by number, a session with no turns left and a day whose guided pool is spent do not make it either.
- Consequences: about 8.4 Neurons more for an answer that costs about 21, 7 for the call and 1.4 for the longer writing prompt, so about 270 answers a day where there were about 380. About a second more before the verses, less the search by meaning that a feeling no longer needs. A stuck call is asked a second time after 1.5 seconds and given up after 4, and then the search goes by the message as before. The same feeling brings the same verses each time. Without AI, as in the Verse Browser or on a spent day, feelings in Hinglish are found as badly as before.
- Known faults: good news that is still going on, such as "kisi ke saath accha lag raha hai", gets a question back. "Is it wrong to be angry?" gets the verses for one's own anger. Good news told in an unusual figure of speech can still be taken for trouble. Follow-ups are read without the messages before them.
- Evidence: the evaluation above and `tests/integration/feelings.test.ts`, which plays back what the live model said. The code has not run on Cloudflare.
- Condition: the choice of verses is AI-made. **No scholar has checked it** (the open scripture review).
- Review trigger: `MATTER_UNREAD` rising in `failure_counts`, a reader for whom a verse was plainly wrong, or a reviewer who finds the list wrong.

## ADR-041: One hero, a grid, five sizes of type, glass and one light

- Date / status / owner: 2026-12-31 / `PROPOSED`; accepted when the owner merges it / project owner
- Context: a friend of the owner suggested five design rules. The stylesheet had 30 font sizes and 52 spacing values. The number before this one is taken by another open draft.
- Alternatives: the rules word for word (rejected in two places: small print at 13 px is too small for a reader of seventy, and glass on every card is heavy on a cheap phone).
- Decision:
  1. **One hero on a screen.** The box for a question on the opening; the verse on an answer, on today's page and on a page for reading. Everything else is smaller, lighter or softer.
  2. **Space comes in steps:** 8, 16, 24, 32 and 48 px, and 4 px inside a control. They are variables. Large offsets that place the lotus and the bars are not part of the steps.
  3. **Five sizes of type,** as variables: small print, body, lead, title and hero. Body text is 18 px or larger and small print 15 px or larger. They grow with the reader's own setting. Hindi has its own line height. One-line controls still fit themselves to a narrow screen.
  4. **Glass only on the box for a question and on the verse that is the hero.** It is a nearly solid card wherever the lotus is a still picture, the reader asked for less movement or less transparency, or the browser cannot blur. The words on it keep 4.5:1, and the main ones 7:1, with the flower behind.
  5. **One soft light behind the hero,** a gradient and not a blur.
- Not changed: every rule for the helplines, the danger screen and the gentle help, and the paintings.
- Consequences: the question on a large screen is smaller than before. A verse in a card is narrower by 32 px, so a long line of Sanskrit breaks once more on a small phone.
- Evidence: `tests/unit/styles.test.ts`, "Five design rules".
- Condition: the blur seen on a real phone, and its speed on a cheap Android phone.
- Review trigger: a reader who finds the card harder to read than the plain page, or a phone that stutters.

## ADR-042: The Android app opens the site in the phone's browser

- Date / status / owner: 2026-12-31 / `PROPOSED`; accepted when the owner merges it / project owner
- Decision: a Trusted Web Activity in `android/`, with the helplines inside the app. Its name is Man Ki Geeta, chosen by the owner.
- Why: the human check, the same-origin rule and the `SameSite=Strict` cookie only work on the site's own address, and a change on the site, above all to safety, reaches every phone at once.
- Alternatives: Capacitor with the pages packed in (rejected: another origin, so the server would have to trust it, and old safety rules would stay on phones), a plain web view (rejected: the human check is less sure there).
- Consequences: it needs a browser on the phone, and the site has to name the app's key ([ANDROID](ANDROID.md)). Google Play asks for a privacy page and a way to report an answer, so both are added.
- Evidence: `tests/unit/android-app.test.ts`, `.github/workflows/android.yml`.
- Review trigger: Google Play refuses the app, or a phone shows the address on top after the link is made.

## Template

ID / date / status / context / alternatives / decision / consequences / evidence / owner / review trigger. Never rewrite accepted history; supersede with new ADR.
