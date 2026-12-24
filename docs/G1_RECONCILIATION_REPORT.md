# G1 reconciliation report — Geeta AI

Version: 0.1 | Status: For coordinator review | Date: 2026-12-24 | Author: Claude Code

## Result

The v0.1 drafts now agree with the G0 approval and with each other. All 18 findings have one disposition: 11 resolved in specification, 7 waiting on licensing, measurement, an owner or legal advice. The dispositions are in [REQUIREMENTS_TRACEABILITY](REQUIREMENTS_TRACEABILITY.md#findings).

Nothing was built, deployed, provisioned, purchased or ingested. No G0 decision was changed.

Note, 2026-12-24: this is the G1 record. Its capacity figures and some contracts were later corrected; see [G1_C_CORRECTION_REPORT](G1_C_CORRECTION_REPORT.md).

## Corrections to the research report

The report is unchanged. These points in it should not be relied on:

| Report statement | What G1 found | Evidence |
|---|---|---|
| Qwen3-30B-A3B is the leading model, about 157 users a day | Retired on 2026-11-20; requests return HTTP 410. It is still in Cloudflare's price table | Cloudflare changelog, 2026-11-05 |
| 120 to 155 users a day | About 47 at nominal cost with required controls and margin; plan for 40 | [COST_MODEL](COST_MODEL.md) |
| GRETIL is generally CC-BY | The three licensed Gita files checked are CC BY-NC-SA 4.0; two others say "for reference purposes only" | File headers |
| Sastry 1897 scan | That Internet Archive item is a 1977 reprint with a modern copyright line. Use the 1901 second edition | Scan text |
| 701st verse handled by a flag on 13.1 | The extra verse shifts all of chapter 13 | Comparison of two texts |
| Tele-MANAS is integrated with 112 | Not supported by the official releases checked | PIB releases 2188003 and 1942873 |
| Citation filter protects streamed text | It checks IDs, not meaning | ADR-008 |
| No public-domain Hindi candidate found | Sapre's 1916 Hindi *Gita Rahasya* is a promising lead, not cleared | SRC-14 |
| October 2026 order is a Phase II amendment | Secondary sources describe wording corrections only | [PRIVACY_AND_SECURITY](PRIVACY_AND_SECURITY.md) |
| Record the platform choice as ADR-002 | That number was in use; it is ADR-004 | ADR_LOG |

## New issues found in G1

1. DPDP Rule 8(3) may require one year of retention and so conflict with ephemeral chat from about May 2027 (LR-01).
2. No redistributable Sanskrit text has been identified (COR-02).
3. The 10 ms CPU limit is a real constraint for this pipeline (FEA-01).
4. SQLite's default tokenizer breaks Devanagari words at vowel signs. The specified setting fixed it locally.
5. The leading models are not on Cloudflare's JSON Mode list, so structure must be checked in the Worker.

## Deviations from the assignment's suggestions

| Suggestion | What was done | Reason |
|---|---|---|
| Safety, then abuse and budget checks | Deterministic safety first, contextual safety after budget | The contextual check costs inference; support must not depend on budget |
| Separate `translations`, `commentaries`, `life_situations`, `corpus_versions` tables | Merged as explained in [DATA_MODEL](DATA_MODEL.md#table-notes) | Fewer tables, same information |
| `verse_cross_refs` | Left out | No reviewed data exists |
| `NOTICE` | Not created | Nothing to attribute yet |
| 20 interfaces of varying weight | Nine ports only | The rest are internal functions |

## Method and evidence

- Read all 30 original documents and the G0 approval. The Drive planning mirror was compared read-only: 29 files identical, and the report differs only where the repository removed a private link.
- Cloudflare facts come from public documentation read on 2026-12-24.
- The Cloudflare connection available to the agent belonged to an unrelated account. No project account was inspected and nothing was written.
- Corpus evidence came from catalogue records and scan text. No source text was added to the repository.
- The database schema, numbering map, tokenizer and budget statement were run in local SQLite. The interface definitions passed the TypeScript compiler in strict mode. These check the specification, not Cloudflare behaviour.

## File inventory

- **Unchanged:** `G0_APPROVAL.md`, `RESEARCH_REPORT.md`.
- **Spacing only:** `VISION.md`.
- **Updated:** the other 28 original documents in `docs/`, plus root `README.md` and `AGENTS.md`.
- **Created:** `LICENSE`, `DATA_LICENSE.md`, `scripts/check_docs.py`, `.github/workflows/docs.yml`, and in `docs/`: `REQUIREMENTS_TRACEABILITY.md`, `CORPUS_SOURCE_REGISTRY.md`, `THREAT_MODEL.md`, `FEASIBILITY_PLAN.md`, `G1_RECONCILIATION_REPORT.md`, `evaluation/cases.jsonl`.

## Execution ledger

| Cluster | State |
|---|---|
| Governance and ADRs | Done |
| Product and UX | Done |
| Corpus and licensing | Done; clearance open |
| Architecture, data, retrieval | Done; measurement open |
| API and AI | Done; model selection open |
| Safety, privacy, security | Done; qualified and legal review open |
| Cost and feasibility | Done; experiments not executed |
| Evaluation and operations | Done; cases not executed |
| Validation and handoff | Results in the pull request |

## Gate recommendation

G1: **conditionally ready**, for coordinator review. G2 implementation: **NO-GO, owner authorization required**.
