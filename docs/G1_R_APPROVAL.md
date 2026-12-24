# G1-R owner approval — Geeta AI

Version: 1.0 | Status: Approved directions for specification correction | Date: 2026-12-24

The project owner approved four directions after the independent G1-R audit. They were given to the specification author in the G1-C assignment, which is the source of this record. [G0_APPROVAL](G0_APPROVAL.md) stays in force and is unchanged.

## Approved directions

| Finding | Approved direction | Related findings | Recorded in |
|---|---|---|---|
| FEAF-004 | Atomic reservation ledger, unique reservation IDs, idempotent settlement and conservative accounting | G1R-001, G1R-002, G1R-006, FEAF-011, FEAF-012 | ADR-016 |
| FEAF-006 | Dynamic reservation sizing based on bounded inference consumption | G1R-004 | ADR-017 |
| FEAF-008 | Layered safety availability, explicit assessment-unavailable behavior and independent static support | G1R-003, FEAF-013 | ADR-018 |
| FEAF-010 | POST-only private search and request tracing disabled by default | G1R-007 | ADR-019 |

## Scope

The approval covers correcting the specification. It does **not** authorize a production model, paid infrastructure, public deployment, corpus ingestion, an age-eligibility policy, application implementation, or skipping qualified safety or legal review.

**G2 implementation remains prohibited** until the owner authorizes it separately.

## Verification still needed

| Direction | Needed before activation or release |
|---|---|
| Ledger | FEA-10 and FEA-11 on remote D1 |
| Sizing | Verified cost profile for a chosen model; FEA-10, FEA-13 |
| Safety states | Qualified review, SFT-01; evaluation in all three languages |
| Search and tracing | FEA-14 on the deployed platform; provider terms |
