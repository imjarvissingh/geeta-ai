# G1-R independent audit

This directory is an independent review of the Geeta AI G1 specification (`aea519668090dbe51e8ca66f96aa6418b6caba5d`) and the G1-F feasibility harness (`51b90c613b30501c8935df26c9ec5e57f84d678b`). It does not change those branches, and it is not a production implementation.

| File | What it is |
|---|---|
| [G1_R_INDEPENDENT_AUDIT.md](G1_R_INDEPENDENT_AUDIT.md) | Verdict, evidence graph, owner decisions, new findings |
| [FINDINGS_DISPOSITION.md](FINDINGS_DISPOSITION.md) | All 19 FEAF findings |
| [CORRECTION_REQUIREMENTS.md](CORRECTION_REQUIREMENTS.md) | Specification handoff for Claude Code |
| [VALIDATION_EVIDENCE.md](VALIDATION_EVIDENCE.md) | Commands, reproductions, document sources, scan limits |
| [EXECUTION_LEDGER.md](EXECUTION_LEDGER.md) | What was run, skipped, and left untouched |
| [tests/independent.test.ts](tests/independent.test.ts) | New checks. Results in [independent-results.json](independent-results.json) |

GitHub remains canonical. Google Drive was not modified. No Cloudflare resource was created and no live model was called.
