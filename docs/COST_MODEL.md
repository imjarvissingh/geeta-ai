# Cost model — Geeta AI

Version: 0.2 | Status: G1 reconciliation, prices from documentation, nothing measured | Date: 2026-12-24

Target: INR 0 recurring. No paid service is authorized.

## Requirements

- **CST-01** Stay on Workers Free with no payment method needed. Any upgrade needs owner authorization.
- **CST-02** Application caps stop inference before provider limits.
- **CST-03** Budgets reset at 00:00 UTC, 05:30 IST, matching the provider.
- **CST-04** Public chat stays off if zero spend cannot be guaranteed for the actual account.

## Why the report's figure changed

The report estimated 120 to 155 daily users. Three things changed:

1. Its primary model, `@cf/qwen/qwen3-30b-a3b-fp8`, was retired on 2026-11-20, so the ~157 figure no longer applies.
2. Its turn covered one generation and one embedding. The mandatory controls add a safety assessment and a validator call.
3. Its figure used the whole daily allowance with no retries or margin.

## Formula

```text
Neurons per call = (input tokens × input rate + output tokens × output rate) / 1,000,000
Neurons per turn = safety + generation + validation + embedding
Turns per day    = budget / Neurons per turn
Daily users      = turns per day / turns per user      (assumed 3)
```

Rates for `@cf/google/gemma-4-26b-a4b-it`: 9,091 in, 27,273 out. For `@cf/baai/bge-m3`: 1,075 in.

| Call | Nominal tokens in/out | Neurons | Worst bounded | Neurons |
|---|---|---|---|---|
| Safety assessment | 400 / 40 | 4.73 | 2,000 / 80 | 20.36 |
| Generation | 2,400 / 500 | 35.45 | 2 × 3,800 / 900 | 118.18 |
| Validation | 1,400 / 120 | 16.00 | 2 × 2,600 / 200 | 58.18 |
| Embedding | 80 | 0.09 | 1,500 | 1.61 |
| **Turn** | | **56.27** | | **198.34** |

Token counts are assumptions. Devanagari may use far more tokens per word than English, and reasoning tokens count as output. FEA-13 replaces these numbers.

## Capacity

| Meaning | Budget (Neurons) | Turns/day | Users/day |
|---|---|---|---|
| Theoretical maximum, nominal turns | 10,000 | 177 | 59 |
| **Application capacity, nominal turns** | 8,000 | **142** | **47** |
| Application capacity, all worst-case turns | 8,000 | 40 | 13 |
| Measured | Pending FEA-13 | Pending | Pending |

Plan for **about 40 daily users**, not 120 to 155. Launch messaging must not promise availability beyond that.

## Scenarios

Hypothetical paid cost is shown only for comparison: $0.011 per 1,000 Neurons above 10,000 per day, 30 days, inference only. Workers Paid adds a $5 monthly minimum.

| Scenario | Turns/day | Nominal Neurons/day | Worst Neurons/day | On Free | Hypothetical paid inference per month |
|---|---|---|---|---|---|
| Development | 50 | 2,813 | 9,917 | Fits nominally | $0 |
| 10 users | 30 | 1,688 | 5,950 | Fits | $0 |
| 100 users | 300 | 16,881 | 59,503 | Guidance stops after about 142 turns | $2.27 to $16.34 |
| 1,000 users | 3,000 | 168,805 | 595,025 | Not feasible | $52.41 to $193.06 |
| Abuse | Unlimited attempts | Capped at 8,000 | Capped at 8,000 | Guidance stops; no spend | $0 |

At 1,000 users, fewer than 5% of nominal turns would be served on the free plan.

Local development with `wrangler dev` uses the same daily allowance when it calls Workers AI.

## Other limits

| Resource | Use per turn (estimate) | Free limit | Turns/day allowed |
|---|---|---|---|
| Worker requests | 2 | 100,000/day | 50,000 |
| D1 rows read | 400 | 5M/day | 12,500 |
| D1 rows written | 5 | 100,000/day | 20,000 |
| Vectorize, 1,024 dimensions, 3,500 vectors | 1 query | 30M queried dimensions/month | 859 |
| Vectorize, 768 dimensions, 3,500 vectors | 1 query | 30M queried dimensions/month | 1,185 |

Vectorize formula: `(queries + stored vectors) × dimensions`. Inference is the binding limit. Every allowance is shared with other projects in the account.

## Budget controls

| Control | Rule |
|---|---|
| Guided pool | 8,000 Neurons per UTC day |
| Safety pool | 1,000 Neurons, used only for safety assessment when the guided pool is empty; about 47 worst-case checks at 21 Neurons |
| Unallocated margin | 1,000 Neurons |
| Reservation | 200 Neurons per turn before any inference |
| Settlement | Release the difference between 200 and actual or estimated use |
| Per session, per request | Limits in [TRD](TRD.md#request-limits) |
| Retry | Included in the 200 |
| Exhaustion | Stop new guidance, keep browsing and support |

Reservation is one statement:

```sql
UPDATE budget_counters
SET used = used + :cost
WHERE day_utc = :day AND pool = :pool AND used + :cost <= cap;
```

One changed row means granted. Zero rows, or any error, means refused.

### Race conditions

| Case | Result |
|---|---|
| Many requests at once | SQLite serialises writes, so the cap holds. A local test with 20 threads and 200 attempts granted exactly 40. D1 is tested in FEA-11 |
| Crash after reservation | Budget stays reserved until reset. Safe direction |
| Turn spans 00:00 UTC | Settles against the day it reserved |
| First request of the day | `INSERT OR IGNORE` creates the row, then the update runs |
| Another project uses the account | Provider may fail before our cap. Handled as `QUOTA_EXHAUSTED` |
| Counter disagrees with provider | Provider total is checked daily during beta; lower the cap if ours is under |

## What does not count as a cap

Alerts, dashboards and rate limiting do not stop spend. Cloudflare's documented spend limits cover Workers and Durable Objects usage and do not guarantee a maximum invoice. The control that matters is an account on the Free plan, where excess requests fail.

## Activation gate

The connected Cloudflare access belonged to a different account, so the plan and billing state of the intended project account are **unverified** (OD-02). Until the owner confirms the account is on Workers Free, inference stays off (CST-04).

## Unknowns

Real token counts, reasoning overhead, Vectorize behaviour at the free limit, whether some models need a payment method, CPU per turn, other usage in the account, and human review costs. Reviewer time is not free and is not in the INR 0 figure.
