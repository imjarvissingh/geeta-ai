# Threat model — Geeta AI

Version: 0.3 | Status: G2-C correction, controls implemented locally in part | Date: 2026-12-24

STRIDE categories: S spoofing, T tampering, R repudiation, I information disclosure, D denial of service, E elevation of privilege. Requirement text is in [PRIVACY_AND_SECURITY](PRIVACY_AND_SECURITY.md) and [TRD](TRD.md). Boundaries B1 to B3 are drawn in [ARCHITECTURE](ARCHITECTURE.md#data-flow-and-trust-boundaries).

## Assets

User messages, trust in scripture text, the free inference budget, safety support availability, secrets, repository integrity.

## Threats

| ID | Threat | Type | Severity | Controls | Requirements | Verification | Residual risk |
|---|---|---|---|---|---|---|---|
| THR-01 | Prompt injection in message or forged `assistant` history | T, E | High | Data delimiting, no tools, output validation | SEC-02, SAF-11, TRD-11 | EVAL injection cases, FEA-08 | Validator can also be misled |
| THR-02 | Malicious or altered corpus | T | High | Approval gate, hashes, second reviewer, comparing index check, no write statement in request code, triggers on ordinary tables against accidents | LIC-03, TRD-02 | Build test with altered file, request-path scan | Reviewer error. The full-text index has no triggers. The D1 binding can write and can drop triggers, so whoever controls the code or account is trusted |
| THR-03 | SQL or FTS injection, and input echoed in database errors | T, I | High | Bound parameters, tokens built from letters, marks and numbers only, error text dropped | SEC-03, PRV-01 | Hostile and NUL strings | Low |
| THR-04 | XSS from model, corpus or query | T, I | High | Text rendering, content security policy | SEC-01, SEC-04 | FEA-14 | Low |
| THR-05 | CSRF and cross-origin use | S | Medium | `Origin` check, strict cookie, no CORS headers | SEC-04 | FEA-14 | Non-browser clients ignore this |
| THR-06 | Session cookie forged, shared or farmed | S, D | Medium | Signed, 1 hour, per-session cap | TRD-13 | FEA-14 | Many sessions remain possible |
| THR-07 | Turnstile token replay or solving service | S, D | Medium | Server verification, single use, hostname check | TRD-13 | FEA-14 | Paid solvers |
| THR-08 | Bots exhaust the daily budget | D | High | Turnstile, limits, attempt counter, global cap | SEC-08, TRD-12 | FEA-11 | A few sessions can still use a day's guidance; browsing and support remain |
| THR-09 | Request amplification through retries or long input | D | High | Byte and token caps, one regeneration, shared deadline, no client auto-retry, 30 attempts per session-hour | TRD-04 | FEA-12 | Low |
| THR-10 | Concurrent requests oversubscribe the budget | D, T | High | Atomic reservation ledger priced from the final request, monotonic settlement, stop on discrepancy | TRD-12 | FEA-10, FEA-11 | A provider can report more than was reserved, once per open turn. Adjacent days can overlap one provider day. Other projects share the quota |
| THR-11 | Cache poisoning or cross-user leakage | I | Critical | `no-store`, no shared mutable state in the Worker | SEC-05 | FEA-14 two-client test | Low |
| THR-12 | Sensitive text in logs or error reports | I | Critical | POST-only search, tracing and invocation logs off, allow-listed log fields, canary string test | PRV-01 | FEA-14 | Deployed platform logging is unverified |
| THR-13 | Provider retains or reuses content | I | High | Zero-retention models only, no gateway | PRV-03 | Terms check at each release | Cannot be tested from outside |
| THR-14 | Dependency compromise | T, E | High | Few packages, lockfile, scan, reviewed updates | SEC-06 | CI scan | New unknown vulnerabilities |
| THR-15 | GitHub Actions supply chain | T, E | High | Hash pinning, read-only token, no secrets, no `pull_request_target` | SEC-06 | Workflow review | Compromise before pinning |
| THR-16 | Secret exposure | I | Critical | Worker secrets, scan, client bundle check | SEC-07 | Secret scan | Human error |
| THR-17 | Service worker caches chat | I | High | Allow-list of static paths | PRV-05 | FEA-14 | Low |
| THR-18 | Local history read on a shared device | I | High | Off by default, warning, clear control | PRV-04 | UI test | Device owner can always read it |
| THR-19 | False citation, altered quotation, or explanation with no evidence | T | High | Required claims, deterministic checks, text from database | TRD-08, EVL-01, EVL-02 | FEA-08 | Unsupported meaning can pass |
| THR-20 | Safety support unavailable during attack or outage | D | Critical | Static page outside the Worker, offline copy after caching, deterministic screen, safety pool, explicit not-assessed state | SAF-03, TRD-14 | FEA-12 | First visit without a network. Indirect distress is not assessed when verification or both pools refuse; needs qualified review |
| THR-21 | Dispute about what the service said | R | Low | Versions recorded per release; no transcripts kept | TRD-02 | Release record | Individual answers cannot be reconstructed, by design |
| THR-22 | Forged or repeated feedback, or feedback that names a model the server never used | S, T | Medium | Signed receipt with its own purpose and expiry, bound to the session; one row per receipt; address limit | PRD-08, PRV-06 | Forged, altered, expired, foreign and repeated receipts | One person can still rate badly on purpose, once per answer |
| THR-23 | Clearing used to get a fresh allowance | D | Medium | The clear route changes no session, counter or budget | TRD-13, SEC-08 | Ten turns with a clear after each | Deleting the cookie in the browser still needs a new bot check |

## Review triggers

Accounts, free-text feedback, a second provider, model tools, uploads, server history, or a change to any trust boundary.
