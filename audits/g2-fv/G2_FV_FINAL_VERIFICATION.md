# G2-FV final verification

Recommendation: **conditional go for a local foundation merge**.

The new trust boundaries hold. Feedback cannot name a model the server did not sign. One receipt stores one row. Clear does not mint a session or refund a reservation. Migration 0002 keeps the old ledger. The release bundle does not contain the mock or the synthetic screen, and a missing screen is reported as not assessed.

The one condition is the receipt-id sentence. ADR-022, the data model, and the privacy note say the id is removed within two days. `maintain` clears it on the hourly job when `day_utc` is before yesterday. A row can still hold the id more than 48 hours later, and it keeps the id indefinitely if that job never runs. The signature itself is dead after one hour, which this run confirmed from the existing expiry test and from the issue/expiry gap of 3600 seconds. Accept that calendar rule, or change the sentence. Neither choice requires another audit.

## What was traced

Receipts are minted in `issueReceipt` with purpose `feedback:1:<session hash>:<payload>`. The model string is `providers.llm.modelVersion`. The payload has no message. `readReceipt` checks the purpose, the session hash, and `exp`. `saveFeedback` inserts the versions from that object and uses `ON CONFLICT DO NOTHING`. Cards-only, support, and failed generations do not add `feedback_receipt`. That is `turn.ts` after `good.length` is non-zero.

`POST /api/session/clear` checks origin, JSON, the address limit, and the cookie, then returns 204. It does not write and does not set a cookie. The page clears first, remounts search, leaves the language control, and says "unconfirmed" if the POST fails.

`scripts/dev.ts` and `tests/harness.ts` sort every file in `migrations/ops` and apply them. 0002 is only an added nullable column and a partial unique index.

`src/worker/index.ts` sets `screen: null` and does not import `synthetic-screen.ts`. `chatDeps` refuses to run chat without a screen. The acute marker therefore cannot take the screened-support path on the release entry.

## Finding

G2FV-001, low. `d1-ops.ts` `maintain` versus the "within two days" sentences. Not a merge blocker if the condition above is accepted. Not a public-release blocker by itself, because public release is already no-go. The corrective text, if wanted, is to say the id is cleared by the hourly job once the accounting day is before yesterday.

No other new defect.
