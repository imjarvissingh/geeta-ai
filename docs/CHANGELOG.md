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

- 2026-12-29, live answer repair: the generation and validation prompts now ask for the shapes the code reads. Before this, every live AI answer was discarded and visitors saw only verse cards. The service worker no longer answers requests to other sites, which had broken the Turnstile script from a visitor's second visit on. The guidance prompt also receives the last four earlier messages, each cut to 300 characters and marked as data. Tests cover all three. Not deployed.
- Not yet merged or deployed, safety check: the deterministic screen now finds plain statements of crisis and abuse in English, Hindi and Hinglish, including those addressed to Krishna, and no phrase can switch it off. Distress is answered with helplines in view. A failed check shows helplines on the page. The contextual assessment knows every safety level, reads the supplied history and stops at its time limit. SFT-01 stays open. See [EVALUATION](EVALUATION.md#routing-messages-for-the-screen).
- 2026-12-29, live answer repair: the generation and validation prompts now ask for the shapes the code reads. Before this, every live AI answer was discarded and visitors saw only verse cards. The service worker no longer answers requests to other sites, which had broken the Turnstile script from a visitor's second visit on. Tests cover both. Not deployed.
- 2026-12-29, Krishna voice (ADR-024): answers can come in a labelled AI voice modelled on Krishna, always beside his real verse, with a plain guide as the alternative. It steps aside for danger, decisions and disputed subjects. Verses where he quotes others are marked as such. Not deployed, not tested on the live models, no outside review.
- Not released: Hindi meanings for 697 of 701 verses (`SRC-16`, CC BY 4.0, readgita.com), shown on verse cards to people who read Hindi, with credit and a note that no Gita reader has checked them for Geeta AI yet. See ADR-020 and [HINDI_REVIEW](HINDI_REVIEW.md).
- Not yet merged or deployed, daily counts and answer warnings: the app counts how each question ended, keeps fixed failure codes, and emails the owner when answers stop. Nothing typed is stored. Session rows are now deleted after 24 hours and feedback after 180 days, as [PRIVACY_AND_SECURITY](PRIVACY_AND_SECURITY.md) already promised. An unexpected error now returns a plain 503 with the support link. ADR-025.
- Not released: Hindi meanings for 689 of 701 verses (`SRC-16`, CC BY 4.0, readgita.com), shown on verse cards to people who read Hindi, with credit and a note that no Gita reader has checked them for Geeta AI yet. See ADR-020 and [HINDI_REVIEW](HINDI_REVIEW.md). Cards in every language now also say when a speaker is quoting someone else, as in 16.13 to 16.15, and search results name the speaker.
- Not released: Hindi meanings for 607 of 701 verses (`SRC-16`, CC BY 4.0, readgita.com), shown on verse cards to people who read Hindi, with credit, a note that no scholar has checked them yet, and a link to report a mistake. The other verses say why their Hindi is missing. See ADR-020 and [HINDI_REVIEW](HINDI_REVIEW.md). Cards in every language now also say when a speaker is quoting someone else, as in 16.13 to 16.15, and search results name the speaker.

## Maintenance

Record user-visible changes, fixes, security updates and migrations by release. Link evidence and ADRs; never list planned work as shipped.
