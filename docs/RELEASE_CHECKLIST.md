# Release checklist — Geeta AI

Version: 0.3 | Date: 2026-12-24

An unchecked box means not verified. Each check needs a date, an artifact or commit, and a reviewer.

## G2 local foundation entry and subsequent acceptance

- [x] G1 pull request reviewed and merged by the coordinator, 2026-12-24 (`defb5bd`).
- [ ] FEA-01 to FEA-04, FEA-09, FEA-11 and FEA-12 local parts pass on the corrected design.
- [x] Every audit finding has an accepted disposition for conditional specification freeze, 2026-12-24; implementation verification remains open.
- [x] Owner records local-only G2 authorization, 2026-12-24: [G2_LOCAL_APPROVAL](G2_LOCAL_APPROVAL.md).

## G2 local foundation merge

- [ ] Coordinator reviews the [correction report](G2_C_CORRECTION_REPORT.md) and pull request 4.
- [ ] Dependency graph turned on, if free. This is the coordinator's setting.
- [ ] Older Semgrep Guardian findings, whose details could not be opened, resolved by someone with access.

## Cloud and corpus activation gates (not local-foundation entry)

- [ ] OD-02, OD-03 and OD-04 decided as applicable before activation or ingestion.
- [ ] At least one translation is cleared for the specified use before ingestion.
- [ ] Separate owner authorization for cloud resources and live inference.

## Release gate

- [ ] All FEA experiments pass or have an accepted deviation.
- [ ] Every ingested source is `APPROVED_FOR_INGESTION`.
- [ ] EVL-01 to EVL-09 met on the holdout.
- [ ] Scripture review and qualified safety review signed.
- [ ] OD-01 decided; LR-01 to LR-04 answered.
- [ ] Support contacts re-verified within 90 days.
- [ ] Privacy canary, cache and local-history tests pass.
- [ ] WCAG 2.2 AA procedure completed.
- [ ] A reviewed deterministic screen exists; the synthetic one is absent from the release.
- [ ] Screen reader run and a fluent Hindi and Hinglish review of the interface and the reference grammar.
- [ ] Budget admission proven under concurrency on remote D1; no unreconciled discrepancy; account confirmed on Workers Free.
- [ ] The chosen model has a verified cost profile, and measured use stays inside reservations.
- [ ] The not-assessed safety state and its wording are accepted by the safety reviewer.
- [ ] Deployed logs, traces and invocation logs checked with a canary; GET search returns 404.
- [ ] Support page opens offline after caching in Chromium, Firefox and WebKit.
- [ ] Provider data terms and model availability rechecked.
- [ ] Rollback of application and corpus rehearsed.
- [ ] Owner approves release.
