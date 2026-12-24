# Runbook — Geeta AI

Version: 0.3 | Status: G1-C correction, no live service | Date: 2026-12-24

## Incident triage

Identify severity, affected version, scope and owner; collect redacted evidence. For safety or privacy exposure, disable affected feature or rollback promptly via authorized operator; preserve minimal necessary evidence securely. Do not copy raw chat into tickets.
Planned switches, to be built and rehearsed before release: disable generation, disable chat, roll back the Worker, roll back the corpus binding. Browsing and the support page must survive each one.

If guidance stopped because of a budget discrepancy: compare the ledger with the provider's usage, find why the reservation was too small, correct the cost profile or margin, record the reason, then mark the rows `RECONCILED`. Do not reconcile only to restore service.

For a personal data breach, start legal review at once. Rule 7 of the DPDP Rules 2025, expected in force about May 2027, requires notice without delay and details to the Board within 72 hours.

## Recovery

Verify known-good deployment and corpus, smoke-test, document affected users and applicable notification obligations with qualified review. Reopen only after corrective tests and approval.

## Maintenance

Record alert destinations, escalation contacts, rollback commands, backup restore procedure and drills after infrastructure is selected. No live operational contacts or commands verified yet.
