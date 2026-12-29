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
| Format, lint, typecheck, unit and contract tests, build, import rules | When application code exists |
| Dependency and secret scans | When dependencies exist; run the secret scan locally until then |
| Migration test, integration, end to end, accessibility | When a local environment exists |
| Evaluation run, load test | When a deployed test environment is authorized |

No placeholder jobs are added for checks that cannot run.

## Workflow

`.github/workflows/docs.yml` runs one job: read-only token, action pinned to a commit hash, 5-minute limit, no secrets, no deployment.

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
