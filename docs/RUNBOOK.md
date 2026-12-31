# Runbook — Geeta AI

Version: 0.3 | Status: G1-C correction, no live service | Date: 2026-12-24

## Incident triage

Identify severity, affected version, scope and owner; collect redacted evidence. For safety or privacy exposure, disable affected feature or rollback promptly via authorized operator; preserve minimal necessary evidence securely. Do not copy raw chat into tickets.
Planned switches, to be built and rehearsed before release: disable generation, disable chat, roll back the Worker, roll back the corpus binding. Browsing and the support page must survive each one.

If guidance stopped because of a budget discrepancy: compare the ledger with the provider's usage, find why the reservation was too small, correct the cost profile or margin, record the reason, then mark the rows `RECONCILED`. Do not reconcile only to restore service. It stops answers for everyone, also on later days, until this is done.

```sh
# The open disputes (read-only)
npx wrangler@4 d1 execute geeta-ai-ops --remote --command "SELECT id, day_utc, pool, reserved, used, reported, datetime(settled_at,'unixepoch') AS settled_utc FROM budget_reservations WHERE discrepancy = 1 AND state <> 'RECONCILED'"
# Close one of them, after the comparison
npx wrangler@4 d1 execute geeta-ai-ops --remote --command "UPDATE budget_reservations SET state = 'RECONCILED', settled_at = unixepoch() WHERE id = '<id>' AND discrepancy = 1"
```

Amounts are in thousandths of a Neuron.

For a personal data breach, start legal review at once. Rule 7 of the DPDP Rules 2025, expected in force about May 2027, requires notice without delay and details to the Board within 72 hours.

## Answer warnings

The hourly job emails the owner from the Worker itself, through Cloudflare's `send_email` binding. The email holds totals and codes, never a question (ADR-025).

| Email | Sent when |
|---|---|
| Answers have stopped | The last 3 questions that needed an answer got none |
| Most answers are failing | More than half of the last 10 to 20 were missed |
| No answers yesterday | At least one question was missed and none was answered, on a day too quiet for the first two |
| Nobody got past the human check | 3 or more refusals in a day and nobody got through. It can be a broken check, or only bots. The `CHECK_` codes below say which |
| The counts cannot be read | The operations database did not answer. Repeats every hour |
| Answers are back | The latest question got an answer after a warning |
| Answers are paused by a cost dispute | A call cost more than was reserved for it. Sent in the next hourly run, then once a day until it is closed as described under incident triage |

"The counts cannot be read" also comes when a counting table lacks a column; `npm run check:release -- ops geeta-ai-ops` says which. A total that has reached its daily cap is written as "at least". A warning repeats after 24 hours if more questions were missed. If the email fails to send, the job tries again the next hour. The job runs inside the Worker, so it cannot report that the whole Worker is down, and it learns nothing while nobody asks.

What the main codes mean:

| Code | First thing to check |
|---|---|
| `REJECTED_` and a verdict | The answer format or the checker changed. Compare the prompt with the validator |
| `REJECTED_NOTHING_USABLE` | The model's reply could not be read as segments |
| `SAFETY_UNAVAILABLE`, `PROVIDER_ERROR`, `VALIDATOR_UNAVAILABLE` | Workers AI status, then the `CF_` number in Cloudflare's error list |
| `RETIRED_410` | The model was retired. Choose another |
| `DEADLINE` | Replies are too slow |
| `BUDGET_EXHAUSTED` | The daily AI limit. It resets at 00:00 UTC |
| `BUDGET_DISCREPANCY` | The ledger is locked. Follow the budget steps above |
| `CHAT_NOT_CONFIGURED` | The deployed Worker lacks a secret, binding or model price |
| `HUMAN_CHECK_DOWN` | Cloudflare Turnstile could not be reached |
| `CHECK_MISSING` | Usually nothing. The page sends a first question before the check has finished, then again with it. Look only if `questions` stays at 0 |
| `CHECK_FAILED` and a word | Cloudflare turned the check down. `INVALID_INPUT_SECRET`: the secret does not belong to the widget on the page. `TIMEOUT_OR_DUPLICATE`: the check was too old or used twice. `INVALID_INPUT_RESPONSE`: a made-up or damaged check, often a bot. `OTHER_ADDRESS`: passed on another site's address |
| `UNHANDLED` | An unexpected error. Reproduce it locally |
| `LEXICAL_ONLY` | Search by meaning failed and word search was used. Answers still work |
| `MATTER_UNREAD` | The AI could not say what a message was about, so its verses were found by the wording alone. Answers still work, with weaker verses |

Read the totals (read-only):

```sh
npx wrangler d1 execute geeta-ai-ops --remote --command "SELECT day_utc, metric, n FROM daily_counts ORDER BY day_utc DESC, metric LIMIT 60"
npx wrangler d1 execute geeta-ai-ops --remote --command "SELECT datetime(hour_start,'unixepoch') AS hour_utc, route, reason, provider_code, n FROM failure_counts ORDER BY hour_start DESC LIMIT 50"
```

Set up once, in this order:

1. In Cloudflare, open Compute, Email Service, Email Routing, Destination Addresses. Add the owner's address, then open the email Cloudflare sends and select Verify email address.
2. Apply `migrations/ops/0002_daily_counts.sql` to `geeta-ai-ops`.
3. Store the same address as the Worker secret `ALERT_TO`. Do not write it in this repository.
4. Deploy with the `ALERT_EMAIL` binding and `ALERT_FROM` from `wrangler.toml`.
5. Ask one question, then check that `daily_counts` has a row and the next hourly log line says `answer_health`.

Without step 1 or 3 the counts still work and the log says why no email went out.

## Recovery

Verify known-good deployment and corpus (`npm run check:release`, [GO_LIVE](GO_LIVE.md)), smoke-test, document affected users and applicable notification obligations with qualified review. Reopen only after corrective tests and approval.

## Maintenance

**Old ledger rows.** `ledger_overdue` in the hourly log counts rows that are still open 30 days after they were settled. They are calls without a cost report, already charged in full, for example because the visitor left. Compare the days with Cloudflare's usage page, then close them together:

```sh
npx wrangler@4 d1 execute geeta-ai-ops --remote --command "SELECT day_utc, pool, COUNT(*) AS n, SUM(used) AS charged FROM budget_reservations WHERE state = 'SETTLED_UNCONFIRMED' GROUP BY day_utc, pool ORDER BY day_utc"
npx wrangler@4 d1 execute geeta-ai-ops --remote --command "UPDATE budget_reservations SET state = 'RECONCILED', settled_at = unixepoch() WHERE state = 'SETTLED_UNCONFIRMED' AND discrepancy = 0 AND day_utc <= '<last day compared>'"
```

**Hindi reports.** Reports for a verse stay until somebody has looked at it. Once its Hindi is corrected or confirmed and that is live, remove them: `DELETE FROM hindi_reports WHERE verse_id = '<id>'`.

Record alert destinations, escalation contacts, rollback commands, backup restore procedure and drills after infrastructure is selected. No live operational contacts or commands verified yet.
