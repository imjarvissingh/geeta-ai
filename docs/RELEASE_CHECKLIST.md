# Release checklist — Geeta AI

Version: 0.2 | Date: 2026-12-24

An unchecked box means not verified. Each check needs a date, an artifact or commit, and a reviewer.

## G2 implementation gate

- [ ] G1 pull request reviewed and merged by the coordinator.
- [ ] FEA-01 to FEA-04, FEA-09, FEA-11 and FEA-12 local parts pass.
- [ ] OD-02, OD-03 and OD-04 decided.
- [ ] At least one translation is cleared for the specified use.
- [ ] Owner records G2 authorization.

## Release gate

- [ ] All FEA experiments pass or have an accepted deviation.
- [ ] Every ingested source is `APPROVED_FOR_INGESTION`.
- [ ] EVL-01 to EVL-09 met on the holdout.
- [ ] Scripture review and qualified safety review signed.
- [ ] OD-01 decided; LR-01 to LR-04 answered.
- [ ] Support contacts re-verified within 90 days.
- [ ] Privacy canary, cache and local-history tests pass.
- [ ] WCAG 2.2 AA procedure completed.
- [ ] Budget cap proven under concurrency; account confirmed on Workers Free.
- [ ] Provider data terms and model availability rechecked.
- [ ] Rollback of application and corpus rehearsed.
- [ ] Owner approves release.
