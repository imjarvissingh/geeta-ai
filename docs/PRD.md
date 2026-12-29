# PRD — Geeta AI

Version: 0.3 | Status: G1-C correction, pending coordinator review | Date: 2026-12-24

## Users and jobs

People facing academic pressure, uncertainty, relationships, anger, grief or career decisions, and readers exploring the Gita. Who may use a public release is undecided: see OD-01 and [ADR-015](ADR_LOG.md).

## MVP requirements

Each requirement is defined once, in its owning document. v0.1 IDs P1 to P5 map as shown.

| ID | Requirement | v0.1 | Acceptance |
|---|---|---|---|
| **PRD-01** | Text guidance in English, Hindi and Hinglish without sign-in | P1 | Multilingual cases meet the EVL-06 rubric |
| **PRD-02** | Every scripture reference opens the stored source record | P2 | EVL-01 is 100% on tested references |
| **PRD-03** | Scripture, translation, commentary and AI explanation are visually and structurally distinct | P2 | Each block in the response schema has one type and one source |
| **PRD-04** | Commentary names tradition, commentator, translator and edition; the interface says so when only one tradition is available | P2 | Attribution cases pass; disclosure visible on every commentary |
| **PRD-05** | Ambiguous dilemmas get a clarifying question or options; the user decides | P3 | No case where the answer makes the decision for the user |
| **PRD-06** | Static safety support is reachable when quotas, bot checks or inference are unavailable, and a message that could not be assessed is answered with a clear statement of that | P4 | Support and the correct safety state shown in every degraded-mode test |
| **PRD-07** | No accounts and no server-side chat history; optional local history is off by default and can be cleared in one action | P4 | Storage inspection finds no chat text outside consented local storage |
| **PRD-08** | Anonymous structured feedback with no free-text field | P4 | Schema rejects unknown fields |
| **PRD-09** | Usable by keyboard, screen reader and on small phones | P5 | UXR-02 procedure passes |
| **PRD-10** | Quota exhaustion, outage and offline states keep verse browsing available | P5 | Each state in [UX_SPEC](UX_SPEC.md) is demonstrated |
| **PRD-11** | The product presents as an AI, never as a divine or clinical authority. It may answer in a labelled Krishna voice under [KRISHNA_VOICE](KRISHNA_VOICE.md) (ADR-024), never claims to be Krishna, and has no streaks, points or re-engagement prompts | P3 | Persona and Krishna voice cases pass; no such mechanics in the interface |
| **PRD-12** | Generated Hindi carries an AI-assisted label and is never shown as a published translation | P1 | Label present on every generated Hindi segment |
| **PRD-13** | Public launch waits for an age-eligibility decision and legal review | P4 | OD-01 and LR-02 closed with a dated record |

## Non-goals

Diagnosis, therapy replacement, claiming to be divine, autonomous decisions, addictive engagement, accounts, server history, astrology, social features, graph visualisation. Spoken audio, journaling, native apps and notifications are deferred.

## Claims we do not make

- Not "zero personal data": messages can contain personal data and are processed in transit.
- Not "hallucination-free": validators reduce unsupported statements and cannot prove there are none.
- Not "all traditions": coverage equals the approved commentaries, currently none.
- Not "the only" or "first" product of its kind. The Phase 0 survey covered ten products; conclusions apply to those ten.

## Metrics

Helpful-response rate, citation accuracy, safety failures, latency and cost per successful turn. Targets are in [EVALUATION](EVALUATION.md). There is no engagement-maximisation objective.
