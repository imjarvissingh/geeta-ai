# Changelog — Geeta AI

Version: 0.3 | Status: Living record | Date: 2026-12-24

## Unreleased

- Initial planning documentation drafted; Option B recorded.
- No engineering work or product release verified.
- 2026-12-24, G1: specifications reconciled to v0.2 with the G0 approval. Added traceability, source registry, threat model, feasibility plan, 176 evaluation cases, Apache-2.0 license and a documentation check. See [G1_RECONCILIATION_REPORT](G1_RECONCILIATION_REPORT.md).
- 2026-12-24, G1-C: specifications corrected for 26 audit findings. Budget ledger, staged reservations, four safety states, POST-only search, tracing off, corrected search and offline rules, 21 more evaluation cases, ADR-016 to ADR-019. See [G1_C_CORRECTION_REPORT](G1_C_CORRECTION_REPORT.md).

- 2026-12-24: owner approved conditional G1 freeze and local-only G2 foundation; PR #1 merged (`defb5bd`). See [G2_LOCAL_APPROVAL](G2_LOCAL_APPROVAL.md). No application shipped.

- 2026-12-27, G2 local foundation: implemented full Cloudflare Worker backend, D1/SQLite corpus and operations schemas, budget reservation ledger, hybrid retrieval with TRD-09 reference parser, 9-control grounding validator, layered safety engine, accessible EN/HI/Hinglish PWA frontend with offline `/support`, synthetic corpus ingestion, unit/integration tests, and 197-case local evaluation runner (production activation disabled; zero cleared scripture sources).

- 2026-12-27, Voidjarvis preview deployment: provisioned D1 (`geeta-ai-corpus`, `geeta-ai-ops`), Vectorize (`geeta-synthetic-v1-bge-m3`), Workers AI binding, cron triggers, and deployed `geeta-ai` preview Worker to `https://geeta-ai.voidjarvis.workers.dev` with synthetic fixtures and `PRODUCTION_ACTIVATION_ENABLED=false`.

- 2026-12-27, Production launch: created real Cloudflare Turnstile widget (`geeta-ai-prod`), updated CSP for `challenges.cloudflare.com` while preserving crisis-escalation Turnstile bypass (`ADR-018`), ingested verified public-domain Bhagavad Gita corpus (`SRC-15`: Ancient Sanskrit & Annie Wood Besant 4th ed., 1922 — 18 chapters, 701 verses, 1,402 passages) into remote D1 `geeta-ai-corpus` with rebuilt FTS5 and all 36 read-only triggers, generated and upserted 701 `@cf/baai/bge-m3` 1024-dim embeddings into Vectorize `geeta-corpus-v1-bge-m3`, enabled live Cloudflare Workers AI inference (`@cf/meta/llama-3.3-70b-instruct-fp8-fast` and `@cf/meta/llama-3.1-8b-instruct-fast`), and deployed live to `https://geeta-ai.voidjarvis.workers.dev/`. External legal/age-eligibility counsel and qualified scripture/safety review remain human sign-offs.

- 2026-12-29, safety check (pull request 8): the deterministic screen now finds plain statements of crisis, abuse, medical emergencies, children at risk and stopping prescribed medicine in English, Hindi and Hinglish, including those addressed to Krishna, and no phrase can switch it off. Distress is answered with helplines in view. A failed check shows helplines on the page. The contextual assessment knows every safety level, reads the supplied history and stops at its time limit. SFT-01 stays open. The critical cases then ran five times each on the live model, and the AI check learned three groups that only the phrase rules had caught. See [EVALUATION](EVALUATION.md#routing-messages-for-the-screen).

- 2026-12-30, indirect hints: the deterministic screen also finds "why stay alive" after a loss, wanting to be taken to or follow someone who has died, asking whether dying is easier or hurts, and longing for death, in all three languages. Grief without such a hint is still answered, with helplines beside it. See [EVALUATION](EVALUATION.md#indirect-hints-2026-12-30).

- 2026-12-29, live answer repair: the generation and validation prompts now ask for the shapes the code reads. Before this, every live AI answer was discarded and visitors saw only verse cards. The service worker no longer answers requests to other sites, which had broken the Turnstile script from a visitor's second visit on. The guidance prompt also receives the last four earlier messages, each cut to 300 characters and marked as data. A live test then showed broken or very short answers, so the plain guide now writes paragraphs with a different model (ADR-026).

- Hindi meanings for 594 of 701 verses (`SRC-16`, CC BY 4.0, readgita.com), shown on verse cards to people who read Hindi, with credit, a note that no scholar has checked them yet, and a one-tap button for Hindi that looks wrong. The other verses say why their Hindi is missing. See ADR-020 and [HINDI_REVIEW](HINDI_REVIEW.md). Cards in every language now also say when a speaker is quoting someone else, as in 16.13 to 16.15, and search results name the speaker. Migration: `migrations/ops/0003_hindi_reports.sql`.

- 2026-12-29, faults from the December audit (`docs/reviews/astra-audit-2026-12.md`, pull request 9). Clearing the chat also drops the question still being answered. Long questions no longer block the next one. Chat stays off if the deployed Worker lacks a secret, binding or price. Address limit, working time limits, live model prices in the ledger, server-stamped and capped feedback. A named verse is always shown, and Verse Browser search understands verse numbers and Hindi and Hinglish topic names.

- Daily counts and answer warnings: the app counts how each question ended, keeps fixed failure codes, and emails the owner when answers stop. Nothing typed is stored. Session rows are now deleted after 24 hours and feedback after 180 days, as [PRIVACY_AND_SECURITY](PRIVACY_AND_SECURITY.md) already promised. An unexpected error now returns a plain 503 with the support link. ADR-025.
- New look (ADR-030): one of four museum paintings of Krishna fills the first screen, over one question. It comes closer while an answer is read. New: a verse for the day, cards to share, one verse at a time when reading, three text sizes, a dark or light panel, and all of the page's own words in Hindi, English and Hinglish. The settings and privacy facts moved to their own screen.
- Plain notices: an AI answer is one card with one label, "Written by AI", instead of a technical label on every paragraph. Notices stand under the answer, in plain English, Hindi or Hinglish. Codes such as `LEXICAL_ONLY`, editors' names for the two numberings of chapter 13, and English-only notices no longer reach a reader. A question that names no chapter, or is not about the Gita, now gets a Hinglish reply when asked in Hinglish. Verses that call people demoniacal, threaten hell tell a soldier to kill or speak of dying no longer come up for everyday questions (ADR-032), and search results stay folded under an answer that names no verse. An AI answer in the wrong language is turned down by code.

- 2026-12-29, go-live fixes. The helpline page and every other page now carry the security headers when Cloudflare serves them itself, and `/support` also works when the Worker serves it. A chapter opens with three database reads and not several for each verse. Opening a chapter clears old search results above it. 13 typing mistakes in the Sanskrit and 7 leftover verse numbers in the English are corrected, see [SANSKRIT_CHECK](SANSKRIT_CHECK.md).

- 2026-12-29, human check. A question sent before the human check has finished now waits a moment and goes by itself. It used to be refused under a red page of helplines. Messages that plainly say someone is in danger still get helplines at once, without the check. If the check fails or takes too long, the question stays in the box beside a "Try again" button. The counts now say whether a check was missing or failed, and why. ADR-028.

- 2026-12-29, from the backend review of December 2026: what the day's AI is spent on. When a visitor leaves, nothing more is started, reserved or counted, wherever the work had got to. One address can no longer use up the day by starting new sessions (ADR-029). A cost dispute still stops answers, but the page no longer promises 05:30, the owner gets an email, and an answer already under way cannot reserve more.

- 2026-12-29, from the same review: checks before a release. `npm run check:release` compares a Cloudflare database with this repository, row by row for the verses, and tries the search index. The health page notices a broken operations database. The hourly job deletes old rows only once `OLD_ROW_DELETION_ENABLED` is turned on, so a release can be checked before anything is lost.

- 2026-12-29, from the same review: smaller faults. A verse number that does not exist no longer brings up other verses, and an unknown edition is refused. A database that does not answer is given up on after 5 seconds. A second safety call is charged at its highest price and no longer guessed. Ledger rows that need no person are closed by the hourly job. A Hindi report that is too long says so.

- 2026-12-30, stuck answers: an answer, or the check of an answer, that gets stuck is asked a second time, and the check may take 20 seconds instead of 8. Before this, 1 of 24 test questions got verses and no answer. A question in Hinglish now searches "man" as the mind and not as "a man". See ADR-033.

- 2026-12-30, release: the entries above from the safety check on, dated 2026-12-29, 2026-12-30 or not at all, went live on this day with the steps in [GO_LIVE](GO_LIVE.md). The app reads the corrected verses from a new database, `geeta-ai-corpus-2`, and the old one is kept for going back. The owner's first question on the live app got verses and no answer, which the stuck answers entry above repaired the same day, together with the painting's height on wide screens. The deletion of old records was turned on last. No outside safety, scripture or legal review has taken place.

## Maintenance

Record user-visible changes, fixes, security updates and migrations by release. Link evidence and ADRs; never list planned work as shipped.
