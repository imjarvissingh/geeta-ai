# Privacy And Security — Geeta AI

Version: 0.1 | Status: Draft / baseline | Date: 2026-12-24

## Data minimization
Guest chat where feasible; history opt-in; no advertising targeting from conversations; no model training on private chats without separate informed consent. Avoid collecting diagnoses, precise location or identity unless strictly necessary.
## Controls
TLS, encrypted storage, row-level authorization, server-only secrets, redacted logs, rate limits, input size limits, dependency and secret scans. Treat retrieved data and user input as untrusted. Test cross-account access and prompt injection.
## Lifecycle
Document data inventory, processors, residency, retention, export/delete, backups and deletion SLA before launch. Proposed ephemeral guest sessions; retention values require approval. Never store raw sensitive text in analytics.
## Legal review
Determine age eligibility, consent, applicable privacy law and provider terms with qualified review. No claim of compliance before evidence.
