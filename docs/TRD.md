# TRD — Geeta AI

Version: 0.3 | Status: G1-C correction, pending coordinator review | Date: 2026-12-24

Technical requirements and limits. Design is in [ARCHITECTURE](ARCHITECTURE.md); nothing here is implemented.

## Stack

| Layer | Choice | Decision |
|---|---|---|
| Web | React, TypeScript, Vite, Tailwind; individual shadcn/ui components only where a native element is not enough | ADR-004 |
| Hosting | Workers and Workers Static Assets, one Worker | ADR-004 |
| API | Hono for routing, Zod for runtime validation | ADR-004 |
| Data | D1 with FTS5, two databases | ADR-010 |
| Vectors | Vectorize | ADR-004, subject to FEA-05 |
| Inference | Workers AI behind provider-neutral interfaces | ADR-004, ADR-013 |
| Bot check | Turnstile | ADR-004 |
| Not used | R2, AI Gateway, graph database, accounts, queues, microservices | ADR-005, ADR-012, ADR-014 |

This replaces the v0.1 candidates Next.js, PostgreSQL, Supabase and Vercel (RES-001). Library versions are pinned when code starts, not here.

## Requirements

v0.1 IDs T1 to T5 map to TRD-01 to TRD-05.

| ID | Requirement | Verification |
|---|---|---|
| **TRD-01** | Every request, response and event has a typed, versioned schema validated at runtime | Schema tests, FEA-09 |
| **TRD-02** | Corpus and index builds are reproducible from approved inputs and identified by version and hash | Rebuild gives the same manifest hash |
| **TRD-03** | No accounts and no server-side chat storage; secrets exist only as Worker secrets | Storage inspection, secret scan |
| **TRD-04** | Every provider call has a token cap and at most one bounded retry, runs within one shared request deadline, and ends in a safe fallback | FEA-09, FEA-12 |
| **TRD-05** | Merge is blocked by the checks in [DEVOPS_AND_RELEASE](DEVOPS_AND_RELEASE.md) | CI evidence |
| **TRD-06** | One deployable Worker; modules follow the dependency direction in ARCHITECTURE | Import rule in CI |
| **TRD-07** | Domain logic never names a model or provider | Import rule, provider mock tests |
| **TRD-08** | Scripture, translation and commentary text is read from the corpus database, never from model output | EVL-02 |
| **TRD-09** | Verse identity is independent of printed numbering, displayed references name their scheme, and references in messages follow the documented grammar | Chapter 13 fixtures, EVAL-025 to EVAL-042; unclear numbers are asked about; parser verification pending a fluent Hindi and Hinglish review |
| **TRD-10** | Retrieval combines lexical and semantic signals and still works with lexical alone | FEA-05, FEA-12 |
| **TRD-11** | Guidance reaches the client only as complete segments that passed every validator | FEA-08, FEA-09 |
| **TRD-12** | Before any provider call, its bounded cost is reserved atomically within the daily cap, also under concurrency. Actual use is recorded without understating it, and use above a reservation stops further guidance | FEA-10, FEA-11 |
| **TRD-13** | Guests are limited by Turnstile, session and address | FEA-14 |
| **TRD-14** | Browsing and static support work when inference, quota or the Worker is unavailable, and offline once their resources have been cached | FEA-12 |
| **TRD-15** | Worker CPU stays within the 10 ms per-request limit of Workers Free at P99 | FEA-01 deployed; local timings do not establish it |
| **TRD-16** | Latency is recorded per stage, not as one number | FEA-09, FEA-13 |

## Request limits

Provisional values, held in one configuration module.

| Limit | Value |
|---|---|
| Message length | 1,500 Unicode characters |
| Client-supplied history | 4 messages, 2,000 characters in total |
| Request body | 16,384 bytes, counted on the raw body before parsing |
| Generation request / output | 12,000 bytes / 900 tokens |
| Generated draft | 6,000 bytes; longer output is `INVALID_OUTPUT` |
| Safety assessment request / output | 8,000 bytes / 80 tokens. The message is never truncated; oldest history is dropped first |
| Validator request / output | 18,000 bytes / 200 tokens |
| Guidance segments per answer | 3 |
| Regenerations per answer | 1 |
| Admitted turns per session | 10 per hour |
| Attempts per session | 30 per hour, including refused ones |
| Verse bundles in context | 4 |

These are different measures and are not interchangeable: characters limit what a visitor types, raw bytes limit what the Worker parses, and request bytes limit what a provider is sent. A 1,500-character Hindi message sent as `\u` escapes can exceed 16,384 bytes and is refused with `PAYLOAD_TOO_LARGE`. Browsers send UTF-8, which fits, and the limit is not raised.

Provider limits are in bytes because the Worker has no tokenizer and must be able to enforce them. Output limits are provider parameters. In provider requests, control characters other than line breaks and tabs become spaces. The generation request always keeps instructions, the message and one verse bundle; further bundles, then newest history, are added while they fit. The byte values are provisional until FEA-13.

## Latency targets

Provisional goals, not measurements. Each is reported at P50, P95 and P99.

| Metric | Starts at request received, ends at | Goal at P95 |
|---|---|---|
| First status | `status` event sent | 2 s |
| Verified citations | `citations` event sent | 4 s |
| First validated guidance | first `guidance` event sent | 12 s |
| Total | `done` event sent | 15 s |

Retrieval time, inference time, validation overhead and Worker CPU are recorded separately. "Time to first token" is not a target, because raw tokens are never shown (RES-006).

## Platform facts checked

From Cloudflare documentation on 2026-12-24. All free allowances are shared by the whole account and reset at 00:00 UTC unless stated.

| Service | Free allowance | At the limit |
|---|---|---|
| Workers | 100,000 requests/day; 10 ms CPU and 50 external subrequests per request | Error 1027 or 1102 |
| Static assets | Unlimited requests | Unaffected by Worker quota unless routed through the Worker |
| D1 | 5M rows read and 100,000 written per day; 500 MB per database; 10 databases | Queries fail |
| Vectorize | 30M queried dimensions/month; 5M stored; 1,536 dimensions maximum | Not documented; treat as failure |
| Workers AI | 10,000 Neurons/day | Requests fail |
| Turnstile | 20 widgets; tokens single use, valid 300 s | Not applicable |

Documentation is not proof of behaviour. Each row is tested in [FEASIBILITY_PLAN](FEASIBILITY_PLAN.md).
