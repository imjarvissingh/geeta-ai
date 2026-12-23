# Devops And Release — Geeta AI

Version: 0.1 | Status: Draft / baseline | Date: 2026-12-24

## Environments
Local, preview/staging, production with isolated secrets and private data. Infrastructure changes reviewed; no production credentials in repository or prompts.
## Pipeline
PR -> lint/typecheck/tests/security -> build -> preview -> E2E and AI eval -> approval -> migration/backup check -> deploy -> smoke -> monitor. Use GitHub Actions if GitHub chosen; verify provider permissions and costs.
## Operations
Redacted metrics, provider spend caps, alert thresholds, incident owner, reversible deployments and corpus snapshot rollback. Document restore drill and emergency safety disable switch.
## Gate
No release until source rights, safety, privacy, security, evaluation and user approval are evidenced.
