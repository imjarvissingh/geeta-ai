# Api Contract — Geeta AI

Version: 0.1 | Status: Draft / baseline | Date: 2026-12-24

## Proposed endpoints
POST /api/chat: message, optional conversation_id, locale; server validates identity, ownership, size and rate. Response: response_id, answer, citations[{source_id,verse_id,commentary_id}], safety_route, corpus_version. Streaming protocol must prevent unverified claims from rendering.
GET /api/verses/{chapter}/{verse}: approved source records. GET /api/conversations and DELETE /api/conversations/{id}: owner only. POST /api/feedback: response_id, category, optional user-approved text. DELETE /api/account: authenticated deletion workflow.
## Errors
400 invalid input, 401 authentication, 403 unauthorized, 404 absent, 429 throttled, 503 provider unavailable. No sensitive details. Idempotency and cancellation defined before implementation.
## Validation
Schema tests, auth/ownership tests, retry/timeout tests and versioning strategy.
