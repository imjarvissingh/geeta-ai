# Cost model — Geeta AI

Version: 0.3 | Status: G1-C correction, prices from documentation, no provider use measured | Date: 2026-12-24

Target: INR 0 recurring. No paid service is authorized.

## Requirements

- **CST-01** Stay on Workers Free with no payment method needed. Any upgrade needs owner authorization.
- **CST-02** Application caps stop new inference before provider limits. They control admission; they cannot undo use a provider reports afterwards.
- **CST-03** Budgets reset at 00:00 UTC, 05:30 IST. That this matches the provider's own reset is documented, not tested.
- **CST-04** Public chat stays off if zero spend cannot be guaranteed for the actual account, or if the configured model's cost cannot be bounded.

## What each number is

| Kind | Meaning | Where |
|---|---|---|
| Previously calculated | Token guesses multiplied by list prices | [Nominal turn](#nominal-turn) |
| Revised provisional | Byte-length upper estimate used to reserve | [Reservation size](#reservation-size) |
| Local mock | Ledger arithmetic checked against a simulated provider | [G1-C report](G1_C_CORRECTION_REPORT.md#targeted-checks) |
| Measured provider use | **Pending** FEA-10 and FEA-13 | None yet |

## Nominal turn

```text
Neurons per call = (input tokens × input rate + output tokens × output rate) / 1,000,000
Neurons per turn = safety + embedding + generation + validation
```

Rates for `@cf/google/gemma-4-26b-a4b-it`: 9,091 in, 27,273 out. For `@cf/baai/bge-m3`: 1,075 in. This model is an example, not a selection (ADR-013).

| Call | Assumed tokens in/out | Neurons |
|---|---|---|
| Safety assessment | 400 / 40 | 4.73 |
| Embedding | 80 | 0.09 |
| Generation | 2,400 / 500 | 35.45 |
| Validation | 1,400 / 120 | 16.00 |
| **Turn** | | **56.27** |

Devanagari may use far more tokens per word than English, and reasoning tokens count as output.

### Live models

The example rates above are not the live ones. The live models cost more, and the ledger uses these rates since the December 2026 audit (`MODEL_RATES` in `src/ai/pricing.ts`). A model that is not listed there keeps chat off (CST-04).

| Model | Used for | Neurons per million tokens, in / out |
|---|---|---|
| `@cf/google/gemma-4-26b-a4b-it` | Generation, validation (ADR-026) and safety assessment (ADR-027), live since 2026-12-30 | 9,091 / 27,273 |
| `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | Generation until ADR-026 is deployed | 26,668 / 204,805 |
| `@cf/meta/llama-3.1-8b-instruct-fast` | Safety assessment until ADR-027 is deployed | 4,119 / 34,868 |
| `@cf/baai/bge-m3` | Embedding | 1,075 / none |

Checked on 2026-12-29 against the account's own usage totals: four generation calls on 2026-12-28 used 1,596 tokens in and 875 out and were counted by Cloudflare as 221.8 Neurons, which these rates give. The ledger had booked 198.8 for those two questions, all calls included, and Cloudflare counted about 243.

Workers AI often reports tokens without Neurons. The Worker then works the Neurons out from the table, so a finished turn is charged what it cost and not its whole reservation. A chat call that reports nothing still costs its whole reservation, and an embedding call that reports nothing costs its bound. Validation is reserved at the larger model's rate, because a voice may use that model for it.

## Reservation size

There is no fixed reservation. The former 200 Neurons per turn was called a worst case and was not: a legal request was priced at 413 (FEAF-006), and the experiment's own estimate never looked at the prompt it was reserving for (G1R-004).

Each call is priced from the request that will actually be sent:

```text
call bound = (input bytes + overhead) × input rate + maximum billable output × output rate, rounded up
turn bound = sum over the calls being reserved × safety margin
```

- **Input bytes** are the UTF-8 length of the final request: instructions, message, history, evidence, output schema and formatting. The request is built first, then priced.
- **Maximum billable output** includes reasoning or hidden tokens when the model bills them.
- **Overhead** covers chat formatting the provider adds and any minimum charge.
- **Safety margin** is at least 1 and is set from FEA-13 before activation.

One token per byte is a **provisional** estimate. It is not a guarantee for any provider.

### Stages

The generation prompt does not exist until retrieval ends, so the reservation grows with the turn. Each step is granted before its calls start.

| Step | Covers | Largest bound at example rates |
|---|---|---|
| 1. Reserve | Safety assessment, twice in case the first call is slow (ADR-027), what the message is about, twice (ADR-040), and query embedding | 294.8 Neurons |
| 2. Extend | First generation and its validation, each twice in case the first call gets stuck (ADR-033) | 620.5, total 915.3 |
| 3. Extend, only if needed | The one regeneration and its validation, each twice | 620.5, total 1,535.8 |

A message that is only a verse reference reserves the safety assessment alone. The validator is priced from the evidence bytes plus the draft byte limit, because the draft is not written yet. If an extension is refused, the calls it covers do not run and the turn ends with verse cards.

On the live model on 2026-12-30, ordinary questions reserved 184 to 191 Neurons and settled at 18 to 23. The reading of what a message is about came after that measurement: it adds about 61 to what is held and 7 to what is spent. The longer writing prompt adds up to 15 and about 1.4. Together that is two fifths more for each answer (ADR-040). A turn that ends without an answer because a call got stuck is charged its whole reservation, since nobody saw what it cost. Byte limits are in [TRD](TRD.md#request-limits).

### When a model may not be used

The model's cost profile lists its rates, output limit, reasoning behaviour, usage fields and minimum charge. If any entry is unknown, chat stays disabled. Activation also needs, for that model: confirmed availability and price; proof that reported use covers input, output and reasoning; a tokenizer or usage test; and measured reservation accuracy from FEA-10.

## Capacity

| Meaning | Turns/day | Basis |
|---|---|---|
| All turns settle at nominal cost | up to 142 | 8,000 / 56.27, previously calculated |
| Every turn is charged its largest first-attempt bound | 8 | 8,000 / 915.3, provisional |
| As above, always regenerating | 5 | 8,000 / 1,535.8, provisional |
| Measured | Pending FEA-13 | None |

The earlier planning figure of about 40 daily users assumed 142 nominal turns and 3 turns each. It is kept as history. It is **not verified capacity** and must not appear in launch messaging. No replacement figure is given until use is measured.

Open reservations also limit how many turns run at once: about 8 at the largest first-attempt bound, about 32 at the size of the live questions above. Beyond that, visitors see `BUSY`.

## Scenarios

Hypothetical paid cost is shown only for comparison: $0.011 per 1,000 Neurons above 10,000 per day, 30 days, inference only. Workers Paid adds a $5 monthly minimum. The bounds in this table were worked out at 384.1 Neurons a turn, before any call could be asked twice.

| Scenario | Turns/day | Nominal Neurons/day | At largest first-attempt bound | On Free | Hypothetical paid inference per month |
|---|---|---|---|---|---|
| Development | 50 | 2,813 | 19,205 | Fits nominally | $0 to $3.04 |
| 10 users | 30 | 1,688 | 11,523 | Fits nominally | $0 to $0.50 |
| 100 users | 300 | 16,881 | 115,227 | Guidance stops partway through the day | $2.27 to $34.72 |
| 1,000 users | 3,000 | 168,805 | 1,152,270 | Not feasible | $52.41 to $376.95 |
| Abuse | Unlimited attempts | Admission stops at 8,000 | Admission stops at 8,000 | Guidance stops | $0 on Workers Free |

Local development with `wrangler dev` uses the same daily allowance when it calls Workers AI.

## Other limits

| Resource | Use per turn (estimate) | Free limit | Turns/day allowed |
|---|---|---|---|
| Worker requests | 2 | 100,000/day | 50,000 |
| D1 rows read | 800: 392 measured locally for corpus queries, plus about 3 ledger sums over the day's rows | 5M/day | 6,250 |
| D1 rows written | 15 | 100,000/day | 6,600 |
| Vectorize, 1,024 dimensions, 3,500 vectors | 1 query | 30M queried dimensions/month | 859 |
| Vectorize, 768 dimensions, 3,500 vectors | 1 query | 30M queried dimensions/month | 1,185 |

Vectorize formula: `(queries + stored vectors) × dimensions`. Inference is the binding limit. Every allowance is shared with other projects in the account. Ledger sums grow with the day's rows, so many reference-only turns could pass 1,000 rows read per turn. FEA-11 measures it; a stored daily total is the fallback.

## Budget controls

| Control | Rule |
|---|---|
| Guided pool | 8,000 Neurons per accounting day |
| Safety pool | 1,000 Neurons, used only for safety assessment when the guided pool refuses. At least 6 checks of the largest size held at once. A check settles near 4, so about 250 ordinary ones a day |
| Unallocated margin | 1,000 Neurons |
| Ledger | One row per reservation; statements and states in [DATA_MODEL](DATA_MODEL.md#budget-ledger) |
| Per session, per request | Limits in [TRD](TRD.md#request-limits) |
| Per address, per day | After 20 answers or 60 messages, only the first half of each pool. No AI call after 300 messages (ADR-029) |
| Refusal | `BUSY`, `BUDGET_EXHAUSTED` or `UNAVAILABLE`, as defined below |

### What the ledger does and does not promise

| Layer | Statement |
|---|---|
| Admission | A reservation or extension is granted only if open reservations, recorded use and the new amount fit the cap together. This holds under concurrency |
| Accounting | Recorded use never decreases, is counted once per turn, and is never optimistic |
| Unexpected use | If a provider reports more than was reserved, the full amount is recorded, even above the cap. The spending already happened; recording it does not prevent it |
| Stop | That turn is marked as a discrepancy. Guided inference stops for every visitor, on every day, until a maintainer reconciles it. The safety pool keeps working within its own cap |
| Provider bound | Whether use can exceed a reservation at all depends on the model's verified cost profile. Until then, staying under 8,000 is an intention, not a proven property |

Example, reproduced in the audit and again in G1-C: with 7,800 used and 200 reserved, a report of 330 records 8,130 against a cap of 8,000 and stops guidance.

### Settlement rules

| Event | Recorded use |
|---|---|
| All started calls reported use | The reported total for the turn |
| Any started call has no usable report: cancel, timeout, provider error, broken stream, or a report of zero | The whole reservation |
| No call was started | Zero. This is the only path to zero |
| Same report again, or a lower one | No change |
| A higher reliable report later | Raised to it |
| Process dies | The reservation stays held, and is later settled at its full amount |

The safety assessment may start a second call when the first is slow. The one that loses never reports, so the turn is charged the most that call can have cost, and the rest as reported. A chat reply that reports its input and not its output counts as no usable report.

A usage report is always the **cumulative total for the turn**, never an increment. The Worker adds up its calls. If one call has no report but the known part already exceeds the reservation, the known part is reported so the overage is seen.

### Refusals

| Cause | Code |
|---|---|
| Would fit if open reservations closed | `BUSY` with `retry_after_s`, 10 s provisionally |
| Recorded use plus this request exceeds the cap on its own | `BUDGET_EXHAUSTED` with `resets_at` |
| Unreconciled discrepancy, or a ledger error | `UNAVAILABLE` |

Reservations open for more than 5 minutes count as used, not as temporary pressure, because no live request lasts that long.

### Race conditions

| Case | Result |
|---|---|
| Many requests at once | SQLite serialises writes, so admissions cannot share the same headroom. Checked locally; remote D1 is FEA-11 |
| Cap lowered during the day | Nothing is lost; new work is refused until the total fits |
| Another project uses the account | The provider may fail before our cap. Handled as `QUOTA_EXHAUSTED` |
| Our total is below the provider's | Compared daily during beta. Pause guidance and lower the cap by the gap |

### Day boundary

A turn belongs to the day it was reserved, whatever time it finishes. The provider counts use when its calls run. So turns reserved just before 00:00 UTC and just after it draw on two of our days but can land in one provider day: a local test reserved 16,000 Neurons around midnight against a provider allowance of 10,000 (FEAF-011, MEDIUM). A ledger does not remove this. On Workers Free the provider then refuses calls, which is an availability problem and not a cost. A short shutdown before midnight was suggested; it is not adopted because nothing shows it matches the provider's real reset. `DEFERRED_CLOUD`, FEA-10.

## What does not count as a cap

Alerts, dashboards and rate limiting do not stop spend. Cloudflare's documented spend limits cover Workers and Durable Objects usage and do not guarantee a maximum invoice. The control that matters is an account on the Free plan, where excess requests fail.

## Activation gate

The connected Cloudflare access belonged to a different account, so the plan and billing state of the intended project account are **unverified** (OD-02). Until the owner confirms the account is on Workers Free, inference stays off (CST-04).

## Why the report's figure changed

The research report estimated 120 to 155 daily users. Its primary model was retired on 2026-11-20; its turn had no safety or validation call; and it used the whole allowance with no margin.

## Unknowns

Real token counts, reasoning overhead, provider usage fields and whether use can exceed the requested maximum, the provider's reset behaviour, Vectorize at the free limit, whether some models need a payment method, CPU per turn, other usage in the account, and human review costs. Reviewer time is not free and is not in the INR 0 figure.
