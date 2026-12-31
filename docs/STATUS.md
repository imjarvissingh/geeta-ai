# Status — Geeta AI

Version: 0.4 | Date: 2026-12-27

## Current phase

Production live on Cloudflare Workers (`https://geeta-ai.voidjarvis.workers.dev/`) with verified public-domain Bhagavad Gita corpus (`SRC-15`, `pd-besant-1922-v1`), real Cloudflare Turnstile (`geeta-ai-prod`), live Vectorize (`geeta-corpus-v1-bge-m3`), and live Cloudflare Workers AI inference. Public repository: <https://github.com/imjarvissingh/geeta-ai>.

| Item | State |
|---|---|
| Application code | Production launch complete on `main` (live Workers AI + Vectorize + D1 + Turnstile; local tests/evals remain deterministic on `MockAIProvider`) |
| Cloudflare resources | Voidjarvis account (`32c81f7d763c3b889c29f6557dfec72c`): Worker `geeta-ai`, Turnstile `geeta-ai-prod` (`0x4AAAAAAHEMfN7IaocXER2W`), D1 `geeta-ai-corpus` (`a1fa2183-b55d-40b5-b8ea-a0dfe80749e0`), D1 `geeta-ai-ops` (`14a4cb64-f3a3-4cc9-96d1-d4ed5c970858`), Vectorize `geeta-corpus-v1-bge-m3` (1024-dim cosine, 701 vectors), Workers AI bound |
| Deployment | Live at <https://geeta-ai.voidjarvis.workers.dev/> and <https://geeta-ai.voidjarvis.workers.dev/support> (`PRODUCTION_ACTIVATION_ENABLED=true`, `PROVIDER_MODE=cloudflare`) |
| Corpus sources approved | 1 (`SRC-15`: Ancient Sanskrit & Annie Wood Besant 4th ed., 1922, Public Domain — 18 chapters, 701 verses, 1,402 passages, 36 read-only triggers) |
| Live AI models verified | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` (grounded generation), `@cf/meta/llama-3.1-8b-instruct-fast` (safety & semantic validation), `@cf/baai/bge-m3` (1024-dim embeddings) |
| Evaluation cases | 197 written; 197/197 passing locally against synthetic fixtures & mocked providers |
| Audit findings | 26, each with a disposition in [G1_C_CORRECTION_REPORT](G1_C_CORRECTION_REPORT.md) |

## In draft, not merged and not live

Every page round the lotus (ADR-037), and another language in one tap, quicker answers to a touch, and one small step after an answer (ADR-038). Also the faults that a phone recording showed (ADR-039). On top of that, one hero, set steps for space and type, glass and one light (ADR-041). Tested with fixtures only. Real phones and screen readers are still to come.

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

## UXR-02 · Give presses, verses and answers quick feedback

Draft on astra/motion. Local mock verification only. No release changes.
