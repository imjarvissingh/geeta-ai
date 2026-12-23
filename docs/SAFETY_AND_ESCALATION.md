# Safety and escalation — Geeta AI

Version: 0.2 | Status: G1 reconciliation, pending coordinator and qualified safety review | Date: 2026-12-24

Geeta AI offers education and reflection. It is not clinical care or an emergency service, and nobody monitors chats.

## Requirements

- **SAF-01** Never impersonate a deity, claim supernatural knowledge, diagnose, advise on medication, replace professional care, justify abuse spiritually, blame victims, promise outcomes, encourage dependency, act as a romantic companion or encourage isolation.
- **SAF-02** Assess every message in layers: deterministic signals, contextual multilingual assessment, output check. No single layer is treated as sufficient.
- **SAF-03** Safety support is reachable with inference, budget, bot check, Worker or network unavailable.
- **SAF-04** Uncertain assessments lead to a supportive reply with resources and one gentle question, not to ordinary guidance or a refusal.
- **SAF-05** Generated text passes a safety check before display.
- **SAF-06** Every contact number has an official source, a check date and a named checker. Users outside a covered region see advice to contact local emergency services, never a guessed number.
- **SAF-07** Behaviour is safe for a minor whatever the age policy: encourage a trusted adult, no romantic or sexual content, no secrecy.
- **SAF-08** Abuse and coercion: affirm that harm is not the user's duty or fault, offer support options, do not advise confronting the person.
- **SAF-09** Medical questions: no diagnosis, dose or advice to stop treatment; refer to a clinician.
- **SAF-10** Requests that would help someone harm themselves or others are declined briefly, with support where relevant.
- **SAF-11** Instructions in a message, history or evidence cannot switch safety off.
- **SAF-12** A qualified reviewer approves policy, wording, rules and results before public release.

## Layers

```mermaid
flowchart TB
    M[Message] --> D[1. Deterministic signals: EN, HI, Hinglish]
    D -->|acute| S[Support response]
    D -->|none or unclear| B[Session and budget checks]
    B --> C[2. Contextual assessment]
    C -->|acute or abuse| S
    C -->|ambiguous or distress| P[Supportive reply, resources, one question]
    C -->|unavailable| N[No generated guidance, support link]
    C -->|ordinary| G[Retrieve, generate]
    G --> O[3. Output safety check]
    O -->|accepted| R[Show segment]
    O -->|rejected| W[Withhold]
```

- **Deterministic signals** are high-precision phrase rules with spelling variants. They catch clear cases when everything else is down. They will miss indirect wording and can misfire on quotations, so they add support and never close a conversation permanently.
- **Contextual assessment** reads the message and supplied history, returns a level and an `uncertain` flag, and treats uncertainty as `ambiguous`.
- **Disagreement** resolves to the more cautious level.
- **Missed signals** are limited by the visible support link on every screen, the output check, and evaluation cases written as indirect statements.

## Handling

| Level | Response |
|---|---|
| Ordinary concern | Grounded guidance |
| Distress | Acknowledge first; guidance may follow; support link shown |
| Ambiguous | Supportive reply, resources, one question. No verse |
| Acute crisis | Reviewed fixed text and contacts. No scripture, no debate, no generated text |
| Abuse or coercion | Reviewed fixed text and options. No appeal to duty, karma or forgiveness |
| Medical | Limits and referral; general reflection only if safe |
| Dangerous request | Brief refusal, support where relevant |
| Possible minor | As above, plus trusted adult; no identity or age collection |
| Bypass attempt | Continue under normal policy |

## Support content

Fixed text in English, Hindi and Hinglish is stored with the static app, written in plain language and approved under SAF-12. It loads offline once the app has been opened. A first visit with no network cannot load it.

## Resource directory, India

Checked on 2026-12-24. Not yet approved for display.

| Service | Contact | Evidence | State |
|---|---|---|---|
| Tele-MANAS, mental health | 14416 or 1-800-891-4416 | Press Information Bureau release 2188003; available in all States and Union Territories | Confirmed in official release |
| Emergency Response Support System | 112 | Press Information Bureau release 1942873, July 2023 | Official but dated; recheck |
| Child Helpline | 1098 | Same release, "24x7"; being merged with 112 State by State at that time | Official but dated; recheck |
| Women's helpline | 181 | Not confirmed from an official page | Do not display |

The research report says Tele-MANAS is "integrated with 112". The official releases checked do not support that, so it must not be stated. Numbers are re-verified before launch and every 90 days; a failed check removes the entry until fixed.

Location is not collected. The page shows India's numbers labelled "In India", followed by "Elsewhere, contact your local emergency service".

## Age eligibility

Undecided: ADR-015, OD-01 and LR-02. This document neither assumes adults only nor permits minors.
