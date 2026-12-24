# Geeta AI agent instructions

Read [G0 approval](docs/G0_APPROVAL.md), [status](docs/STATUS.md), [agent governance](docs/AGENTS.md) and the specifications for your task before making changes. Git is canonical.

- Current gate: G2 local foundation only, as authorized in [G2 local authorization](docs/G2_LOCAL_APPROVAL.md). Use synthetic fixtures and mocked providers; no deployment, live inference, remote resource provisioning, paid services or corpus ingestion without separate authorization.
- Preserve accepted decisions. Change them only with a new entry in the [ADR log](docs/ADR_LOG.md).
- Do not edit `docs/G0_APPROVAL.md` or `docs/RESEARCH_REPORT.md`.
- Use requirement IDs from [REQUIREMENTS_TRACEABILITY](docs/REQUIREMENTS_TRACEABILITY.md).
- Run `python3 scripts/check_docs.py` and report its real result. Never report a check that was not run as passed.
- No secrets, private links, real conversations or uncleared scripture text in commits.
