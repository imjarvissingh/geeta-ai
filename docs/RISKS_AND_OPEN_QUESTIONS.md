# Risks and open questions — Geeta AI

Version: 0.2 | Status: G1 reconciliation | Date: 2026-12-24

## Owner decisions

| ID | Decision | Recommendation | Blocks |
|---|---|---|---|
| **OD-01** | Age eligibility | 18+ by terms for the first release, minor-safe behaviour regardless, after legal advice | Public launch |
| **OD-02** | Which Cloudflare account, and confirmation it is on Workers Free with no paid add-ons | Owner checks the plan page or grants read-only access | Cloud experiments, all inference |
| **OD-03** | Sign-off of specific editions | Besant 1895 first; it is the strongest evidence | Any ingestion |
| **OD-04** | Scripture reviewer and safety reviewer | Appoint both before G2 | Corpus approval, safety approval |
| **OD-05** | What to do if CPU or quality does not fit the free plan | Reduce scope before considering payment | Only if FEA-01, FEA-07 or FEA-13 fails |
| **OD-06** | Whether a modern author, Tilak, is in scope | Use only the verse translation, not the commentary | SRC-14 |

## Legal review

| ID | Question | Blocks |
|---|---|---|
| **LR-01** | Does Rule 8(3) of the DPDP Rules, or Rule 6 log retention, require keeping any chat data once in force, about 13 May 2027? | Public launch plan beyond that date |
| **LR-02** | Obligations for users under 18, and whether an 18+ term is enough | Public launch |
| **LR-03** | Notice wording, processor terms and processing outside India | Public launch |
| **LR-04** | Copyright status by edition and country, including editors' rights and scan terms | Clearance of affected sources |

## Risks

| ID | Risk | Severity | Mitigation | State |
|---|---|---|---|---|
| R-01 | Misquoted or misattributed scripture | High | Text from database, deterministic checks, reviewer | Designed |
| R-02 | Harmful reply to someone in distress | Critical | Layered safety, qualified review, critical cases | Designed, unreviewed |
| R-03 | Unlicensed text published | High | Edition registry, build gate | No source cleared |
| R-04 | Private message exposure | Critical | No storage, canary tests | Designed |
| R-05 | One school presented as "the Gita" | High | Attribution, single-tradition disclosure | Designed |
| R-06 | Free quota supports only about 40 users a day | High | Budget guard, honest capacity | Calculated |
| R-07 | CPU over 10 ms per request | High | FEA-01 first | Unknown |
| R-08 | Model retired at short notice, as already happened | High | Provider interface, monthly check of deprecations | Active |
| R-09 | Validator accepts unsupported claims | High | Measure in FEA-08, extractive fallback | Unknown |
| R-10 | Weak Hindi or Hinglish quality | High | Per-language thresholds, native review | Unknown |
| R-11 | Bots use up the day's guidance | Medium | Turnstile, limits; browsing survives | Residual |
| R-12 | Other projects in the account use the quota | Medium | Dedicated account preferred | Unknown |
| R-13 | No redistributable Sanskrit text found | High | COR-02 | Open |
| R-14 | Support numbers go out of date | High | 90-day check | Designed |

The research report's RSK-01 to RSK-06 remain in that report as evidence.
