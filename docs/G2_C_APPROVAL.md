# G2-C correction authorization

Date: 2026-12-24 | Status: Owner and coordinator decisions, local-only

Decisions on the questions raised by the two reviews of the local foundation. They extend [G2_LOCAL_APPROVAL](G2_LOCAL_APPROVAL.md) and do not replace it.

## Decisions

| Topic | Decision |
|---|---|
| ADR-020 | Accepted conditionally, subject to independent review |
| ADR-021 | Accepted provisionally, with ambiguity and multilingual regression testing. Uncertain intent is asked about, not answered with a verse |
| Feedback | The server issues and validates the model version |
| Clearing | A protected endpoint and a full client clean-up, without bypassing abuse or budget controls |
| Dependency graph | Turn on if it is free. The coordinator owns this setting |

## Conflict resolved

The browser review asked that clearing expire the session cookie. The owner decided: clearing must preserve the session identity, request limits, guidance allowance and budget accounting. Deleting the cookie is not an acceptance criterion. No reset that hands out a new allowance may be built.

## Corpus directions

No ingestion is authorized. SRC-15 may be transcribed directly from a historical scan once its rights are cleared. Research into authentic Hindi editions continues. AI-assisted Hindi explanations keep their explicit label. Advaita may be the first cleared tradition, with attribution. The coordinator may publish research artefacts separately.

## Limits

- Authorized: corrections to application source, contracts, tests, local validation, documentation, existing CI, the existing branch and pull request 4.
- Not authorized: merging, direct changes to `main` or the review branches, live inference or embeddings, Cloudflare resources, remote migrations, deployment, paid services, billing changes, model selection, real conversations, ingestion, Drive changes, or repository settings.
- Spending ceiling: INR 0. Workers Free eligibility is still unverified.
