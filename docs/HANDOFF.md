# Handoff — Geeta AI

> This page records the state of 2026-12-24. The app has been live since 2026-12-27. For today's state, see [STATUS](STATUS.md).

Version: 0.3 | Date: 2026-12-24

## Latest: G1 freeze and local G2 authorization

- Scope: documentation only. All 26 findings from the feasibility run and the audit have a disposition in [G1_C_CORRECTION_REPORT](G1_C_CORRECTION_REPORT.md).
- State: PR #1 merged at `defb5bd`. Pull requests 2 and 3 remain independent evidence and are not to be merged as application code.
- Open: owner decisions OD-01 to OD-06 and legal questions LR-01 to LR-04 in [RISKS](RISKS_AND_OPEN_QUESTIONS.md).

## Draft of December 31: every page round the lotus, language, touch and a next step

- Built on `267261a`. Decisions: ADR-037 to ADR-039. Tests: `page.test.ts`, `touch.test.ts`, `settle.test.ts`.
- To check before release: an Android phone, an iPhone, and a screen reader when the language changes in a long talk.
- On top of it: five design rules (ADR-041). Test: `styles.test.ts`. To check: the glass on a real phone, and its speed on a cheap one.

## Next assignment

Claude Code may implement the bounded local foundation with synthetic fixtures and mocked providers only. See [G2_LOCAL_APPROVAL](G2_LOCAL_APPROVAL.md). Corrected-design regressions, reference parsing, security triage and all cloud, corpus and qualified-review gates remain open. No live inference or deployment.

## Google Drive

The coordinator synchronizes the approved docs after this transition. Keep the original private research report in Drive and the redacted version in Git.

## Required report format

Task ID; scope; inputs and assumptions; changed files; architecture impact; commands and results; evidence; defects and blockers; next action; commit IDs.

## Rules

The coordinator reviews a report before dependent work starts. Do not repeat a review without a reason.

## UXR-02 · Give presses, verses and answers quick feedback

A reversed swipe could still turn the verse and reduced motion allowed drag transforms and vibration. Tests cover reversal, low memory and visibility. Pause CSS when hidden and settle short animations. Check on physical phones and with screen readers before release.

## UXR-02 · Today view

The regression test delays the first of two requests. On a phone, press Show another verse twice quickly on a slow connection and check that the second choice stays visible.
