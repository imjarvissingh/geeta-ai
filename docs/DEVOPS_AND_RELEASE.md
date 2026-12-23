# DevOps and release — Geeta AI

Version: 0.2 | Status: G1 reconciliation | Date: 2026-12-24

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

## Release order

Checks pass, evaluation and reviews recorded, owner approval, database backup, migration, deploy, smoke test, observe. Rollback: previous Worker version, or previous corpus binding.

## Operations

Metrics are counts, durations and codes. A switch disables generation while keeping browsing and support. Alerts inform people and are not spending limits.
