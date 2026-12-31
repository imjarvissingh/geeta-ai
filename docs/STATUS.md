# Status — Geeta AI

Version: 0.5 | Date: 2026-12-30

## Current phase

Production live on Cloudflare Workers since 2026-12-27, and in its present version since 2026-12-30 ([GO_LIVE](GO_LIVE.md)), at <https://geeta-ai.voidjarvis.workers.dev/>, with a public-domain Bhagavad Gita corpus (`SRC-15`, `pd-besant-1922-v1`), real Cloudflare Turnstile (`geeta-ai-prod`), live Vectorize (`geeta-corpus-v1-bge-m3`), and live Cloudflare Workers AI inference. Public repository: <https://github.com/imjarvissingh/geeta-ai>.

| Item | State |
|---|---|
| Application code | What runs is `main` at `267261a`; later work on `main` is listed below and is not live (live Workers AI + Vectorize + D1 + Turnstile; local tests/evals remain deterministic on `MockAIProvider`) |
| Cloudflare resources | Voidjarvis account (`32c81f7d763c3b889c29f6557dfec72c`): Worker `geeta-ai`, Turnstile `geeta-ai-prod` (`0x4AAAAAAHEMfN7IaocXER2W`), D1 `geeta-ai-corpus-2` (`debb7653-af29-4ead-8ada-768f51aea795`, corrected verses, in use), D1 `geeta-ai-corpus` (`a1fa2183-b55d-40b5-b8ea-a0dfe80749e0`, the old verses, kept only for going back to the version of 2026-12-27), D1 `geeta-ai-ops` (`14a4cb64-f3a3-4cc9-96d1-d4ed5c970858`), Vectorize `geeta-corpus-v1-bge-m3` (1024-dim cosine, 701 vectors), Workers AI bound |
| Deployment | Live at <https://geeta-ai.voidjarvis.workers.dev/> and <https://geeta-ai.voidjarvis.workers.dev/support> (`PRODUCTION_ACTIVATION_ENABLED=true`, `PROVIDER_MODE=cloudflare`) |
| Sources in use | 2 (`SRC-16`: Hindi meanings for 594 verses, CC BY 4.0, not checked by a scholar; `SRC-15`: Ancient Sanskrit & Annie Wood Besant 4th ed., 1922, Public Domain — 18 chapters, 701 verses, 1,402 passages, 36 read-only triggers) |
| Live AI models | `@cf/google/gemma-4-26b-a4b-it` (answers, their check and the safety check, ADR-026 and ADR-027), `@cf/baai/bge-m3` (1024-dim embeddings) |
| Evaluation cases | 197 written; 197/197 passing locally against synthetic fixtures & mocked providers |
| Audit findings | 26, each with a disposition in [G1_C_CORRECTION_REPORT](G1_C_CORRECTION_REPORT.md) |

## Merged into main, not live

Every page round the lotus (ADR-037), and another language in one tap, quicker answers to a touch, and one small step after an answer (ADR-038). Also the faults that a phone recording showed (ADR-039). On top of that, one hero, set steps for space and type, glass and one light (ADR-041). Merged with them: a labelled Krishna voice beside his real verse (ADR-024), verses found for a feeling in any wording (ADR-040), unsent questions kept after a dropped connection, Hindi meanings saved for offline reading, the name Man Ki Geeta on the site, and an Android app (ADR-042, [ANDROID](ANDROID.md)). Tested with fixtures, and in part on the live model from a test copy. Real phones and screen readers, and the reviews below, are still to come.

## Remaining Human Sign-Offs

- Formal external legal & age-eligibility counsel review (DPDP Act / minor gating) — human sign-off required outside automated engineering checks.
- Qualified external scripture & clinical safety review (SFT-01 helpline & crisis protocol sign-off) — human sign-off required outside automated engineering checks.

## Log

| Date | Owner | Work | Evidence |
|---|---|---|---|
| 2026-12-24 | Neon | Phase 0 research | [RESEARCH_REPORT](RESEARCH_REPORT.md) |
| 2026-12-24 | Project owner | G0 approval, repository migration | [G0_APPROVAL](G0_APPROVAL.md), commit `201f24d` |
| 2026-12-24 | Claude Code | G1 reconciliation | [G1_RECONCILIATION_REPORT](G1_RECONCILIATION_REPORT.md) |
| 2026-12-24 | Claude Code | G1-F local feasibility | [Pull request 2](https://github.com/imjarvissingh/geeta-ai/pull/2) |
| 2026-12-24 | Grok | G1-R independent audit | [Pull request 3](https://github.com/imjarvissingh/geeta-ai/pull/3) |
| 2026-12-24 | Project owner | Four correction directions | [G1_R_APPROVAL](G1_R_APPROVAL.md) |
| 2026-12-24 | Claude Code | G1-C corrections | [G1_C_CORRECTION_REPORT](G1_C_CORRECTION_REPORT.md) |
| 2026-12-24 | Owner / coordinator | Conditional G1 freeze, PR #1 merged, local-only G2 authorized | [G2_LOCAL_APPROVAL](G2_LOCAL_APPROVAL.md), `defb5bd` |
| 2026-12-27 | Grok Bot | Full G2 local product foundation, tests, 197-case eval runner, and Voidjarvis preview deploy | PR #6, commit `a3ef714` |
| 2026-12-27 | Grok Bot | Production launch: real Turnstile, public-domain corpus (`SRC-15`, 701 verses), `@cf/baai/bge-m3` Vectorize, live Workers AI inference | Branch `feat/production-launch` |
| 2026-12-30 | Claude Code | New version live: corrected verses, Hindi meanings, new look, safety check, warnings, deletion of old records | [GO_LIVE](GO_LIVE.md), pull requests 23, 24, 25 and 32 |

## UXR-02 · Give presses, verses and answers quick feedback

Merged into main, not yet live. Local mock verification only.

## UXR-02 · Today view

The draft keeps the last requested verse on screen when responses arrive out of order. The local test uses mock verses.
