# DevOps and release — Geeta AI

Version: 0.3 | Status: G1-C correction | Date: 2026-12-24

## Requirements

- **OPS-01** Documentation checks run on every pull request.
- **OPS-02** Deployment needs recorded owner approval, separate from merge.
- **OPS-03** Application and corpus versions can each be rolled back without data loss.

## Checks

| Check | State |
|---|---|
| Links, requirement IDs, traceability, evaluation manifest, preserved files | **Active now**: `python3 scripts/check_docs.py` |
| Typecheck, unit and integration tests, local evaluation cases, page and Worker build | **In `app.yml`**, on every pull request and on `main` |
| Format, lint, import rules | Not set up yet |
| Dependency and secret scans | When dependencies exist; run the secret scan locally until then |
| Migration test, integration, end to end, accessibility | When a local environment exists |
| Evaluation run against the live model, load test | When a deployed test environment is authorized |

No placeholder jobs are added for checks that cannot run.

## Workflow

`.github/workflows/docs.yml` runs one job: read-only token, action pinned to a commit hash, 5-minute limit, no secrets, no deployment.

`.github/workflows/app.yml` runs the application checks under the same rules, with a 10-minute limit. It installs the exact versions in `package-lock.json` without running package install scripts, and it never calls the live model. The evaluation cases use `MockAIProvider`, so a pass says the app handles each case and not that the live model does.

`tests/integration/live-answer-format.test.ts` covers part of that gap. It runs the real provider against a stand-in that follows our own prompts to the letter, so it fails when a prompt asks for a format that the app throws away.

## Environments

Local first. A preview and production environment, with separate databases and secrets, are created only after authorization. Preview shares the account's free quota, so it uses stubbed inference by default.

Session cookies use the `__Host-` prefix and `Secure`. WebKit does not keep them on `http://localhost`, though Chromium and Firefox do. Test sessions in WebKit over local HTTPS. Do not weaken the cookie (FEAF-019).

### Observability settings

Required in every environment, once a Worker exists. Checked against Cloudflare documentation on 2026-12-24:

```toml
send_metrics = false

[observability]
redact_query_string = true

[observability.logs]
enabled = true
invocation_logs = false

[observability.traces]
enabled = false

[observability.issues]
enabled = false
```

Tracing is off because `traces.enabled` is false. `observability.enabled` alone says nothing about tracing. Cloudflare says it plans to change that, so the trace switch is always written out. What each system may hold is in [PRIVACY_AND_SECURITY](PRIVACY_AND_SECURITY.md#observability).

## Release order

Checks pass, evaluation and reviews recorded, owner approval, database backup, migration, deploy, smoke test, observe. Rollback: previous Worker version, or previous corpus binding.

## Operations

Metrics are counts, durations and codes. Scheduled jobs settle abandoned reservations hourly, check whether people are getting answers, and delete rows past their retention. An email goes to the owner when answers stop; see [RUNBOOK](RUNBOOK.md#answer-warnings). A budget discrepancy stops answers, so it raises that warning too. Closing ledger rows daily, and an alert on rows left unclosed for 30 days, are specified but not built. A switch disables generation while keeping browsing and support. Alerts inform people and are not spending limits.
