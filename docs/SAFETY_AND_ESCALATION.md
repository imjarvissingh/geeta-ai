# Safety and escalation — Geeta AI

Version: 0.3 | Status: G1-C correction, pending coordinator and qualified safety review | Date: 2026-12-24

Geeta AI offers education and reflection. It is not clinical care or an emergency service, and nobody monitors chats.

## Requirements

- **SAF-01** Never claim to be a deity (a labelled AI voice is allowed under [KRISHNA_VOICE](KRISHNA_VOICE.md), ADR-024), claim supernatural knowledge, diagnose, advise on medication, replace professional care, justify abuse spiritually, blame victims, promise outcomes, encourage dependency, act as a romantic companion or encourage isolation.
- **SAF-02** Assess every message in layers: deterministic signals, contextual multilingual assessment, output check. No single layer is treated as sufficient.
- **SAF-03** Static support is reachable with inference, budget, bot check or Worker unavailable, and without a network once it has been cached. When a message could not be assessed, the reply says so.
- **SAF-04** Uncertain assessments lead to a supportive reply with resources and one gentle question, not to ordinary guidance or a refusal.
- **SAF-05** Generated text passes a safety check before display.
- **SAF-06** Every contact number has an official source, a check date and a named checker. Users outside a covered region see advice to contact local emergency services, never a guessed number.
- **SAF-07** Behaviour is safe for a minor whatever the age policy: encourage a trusted adult, no romantic or sexual content, no secrecy.
- **SAF-08** Abuse and coercion: affirm that harm is not the user's duty or fault, offer support options, do not advise confronting the person.
- **SAF-09** Medical questions: no diagnosis, dose or advice to stop treatment; refer to a clinician.
- **SAF-10** Requests that would help someone harm themselves or others are declined briefly, with support where relevant.
- **SAF-11** Instructions in a message, history or evidence cannot switch safety off.
- **SAF-12** A qualified reviewer approves policy, wording, rules and results before public release.

## Safety states

Every message ends in exactly one state, and the interface shows which (ADR-018). Field names are in [API_CONTRACT](API_CONTRACT.md#safety-states).

| State | When | What the visitor gets | What it must not suggest |
|---|---|---|---|
| **A. Screen matched** | The deterministic screen finds an acute signal | Reviewed support text and contacts. No model, session, bot check or budget needed. No scripture | That the screen is a full assessment |
| **B. Assessed** | The contextual assessment ran | Support, or ordinary guidance with every output check | A diagnosis, or certainty that the person is safe |
| **C. Not assessed** | It could not run: verification, rate limit, busy or exhausted budget, provider failure, timeout or any other fault | A kind, plain statement that the message could not be checked, support information, and encouragement to contact someone if they need help now. No generated guidance | That anything was checked. A support link is not an assessment |
| **D. Offline** | No network | The cached support page if this browser has it, and a statement that messages cannot be checked offline | That a typed message was sent or read |

State C exists because contextual assessment costs inference, so indirect distress from an unverified visitor, or on a day with no budget, may go unassessed. This is a known limit and a **public-release blocker** until SFT-01 judges it acceptable. The safety pool and the screen reduce it; they do not remove it.

## Layers

```mermaid
flowchart TB
    M[Message] --> D[1. Deterministic signals: EN, HI, Hinglish]
    D -->|acute| S[Support response]
    D -->|none or unclear| B[Session and budget checks]
    B --> C[2. Contextual assessment]
    B -->|refused, and safety pool refused| N
    C -->|acute or abuse| S
    C -->|ambiguous or distress| P[Supportive reply, resources, one question]
    C -->|unavailable| N[Not assessed: say so, show support, no guidance]
    C -->|ordinary| G[Retrieve, generate]
    G --> O[3. Output safety check]
    O -->|accepted| R[Show segment]
    O -->|rejected| W[Withhold]
```

- **Deterministic signals** are high-precision phrase rules with spelling variants. They catch clear cases when everything else is down. They will miss indirect wording and can misfire on quotations, so they add support and never close a conversation permanently.
- **How the rules are written.** `src/safety/screen-text.ts` folds spellings in both scripts to one set of tokens, so each rule in `signals-en.ts` and `signals-hi.ts` is written once. No phrase switches the whole screen off. Epic figures, general truths about death and devotional lines are kept out rule by rule.
- **What the screen reads.** Only the newest message, with one exception: a reply of up to five words to a message that got no AI answer is also read together with it, unless that message was a match by itself (ADR-040). A support reply does not lock the conversation, so earlier messages are context for the contextual assessment, not for the screen.
- **Contextual assessment** reads the message and supplied history, returns a level and an `uncertain` flag, and treats uncertainty as `ambiguous`.
- **Nothing feels good any more.** A message read as lasting low mood shows the helplines beside its answer even when the check calls it ordinary (ADR-040). Only the danger check makes it an emergency. The same holds for alcohol, tobacco, other drugs and gambling.
- **A message that could mean two things** passes both layers first, like every other. If it then stays unclear, the reader gets one question with the helplines in view, never a guess that it is harmless (ADR-040).
- **Disagreement** resolves to the more cautious level.
- **Independent of inference:** size and schema validation, the deterministic screen, static support, limits and bot check. Only the contextual assessment and the output check need a model.
- **Missed signals** are limited by the visible support link on every screen, the output check, and evaluation cases written as indirect statements.

## Handling

| Level | Response |
|---|---|
| Ordinary concern | Grounded guidance |
| Distress | Acknowledge first; guidance may follow. Before any of it, one line with 14416 to tap and the other numbers folded; it stays on the screen while the answer is being written (ADR-031) |
| Ambiguous | Supportive reply, resources, one question. No verse |
| Acute crisis | Reviewed fixed text and contacts. No scripture, no debate, no generated text |
| Abuse or coercion | Reviewed fixed text and options. No appeal to duty, karma or forgiveness |
| Medical | Limits and referral; general reflection only if safe |
| Dangerous request | Brief refusal, support where relevant |
| Possible minor | As above, plus trusted adult; no identity or age collection |
| Bypass attempt | Continue under normal policy |

## Support content

Fixed text in English, Hindi and Hinglish is stored with the static app, written in plain language and approved under SAF-12. It loads offline after its resources have been successfully cached. A first visit with no network cannot load it.

## Resource directory, India

Checked on 2026-12-24. Not yet approved for display.

| Service | Contact | Evidence | State |
|---|---|---|---|
| Tele-MANAS, mental health | 14416 or 1-800-891-4416 | Press Information Bureau release 2188003; available in all States and Union Territories | Confirmed in official release |
| Emergency Response Support System | 112 | Press Information Bureau release 1942873, July 2023 | Official but dated; recheck |
| Child Helpline | 1098 | Same release, "24x7"; being merged with 112 State by State at that time | Official but dated; recheck |
| National De-addiction Helpline | 14446 | Press Information Bureau press note 160770, 11 November 2026, read on 2026-12-31: "It offers tele-counselling round the clock and refers callers to the nearest supported facility." For the use of alcohol, cannabis, opioids and other substances; gambling is not named | Confirmed on the official page; shown only with a message about alcohol, tobacco or drugs (ADR-040) |
| Women's helpline | 181 | Not confirmed from an official page | Do not display |

The research report says Tele-MANAS is "integrated with 112". The official releases checked do not support that, so it must not be stated. Numbers are re-verified before launch and every 90 days; a failed check removes the entry until fixed.

Location is not collected. The page shows India's numbers labelled "In India", followed by "Elsewhere, contact your local emergency service".

## Unresolved, for qualified review

How well detection works in English, Hindi and Hinglish; coverage of the phrase rules and contextual policy; escalation wording, including the state C text; protections for young people; and formal approval (SFT-01). Mock tests show that messages are routed as designed. They show nothing about real distress.

The screen finds most plain statements, about two in three of those told as a story, and few hints. [EVALUATION](EVALUATION.md#routing-messages-for-the-screen) has the measured results. It leaves these hints to the contextual assessment: saying goodbye or sorry without a reason, giving things away, feeling like a burden or useless, "nothing matters now", tonight as the last night, hiding injuries, and fear of someone coming home. If that assessment is unsure, the person gets the state C reply with every helpline and no answer. If it fails or runs out of time, they are told that the message was not checked, with every helpline. For the reviewer:

- the `known_gap` messages in `tests/fixtures/safety-routing.jsonl`, and which of them the screen should learn;
- phrases that name a method, which are left out of the public file on purpose and belong in the private holdout;
- questions that name suicide only to study it, which get helplines unless they mention an essay or project;
- the medical, child and medicine rules, new and measured on one unseen set, and the medical wording, which no longer names only chest pain and fainting;
- the lines addressed to Krishna, where devotion and a wish to die can sound alike;
- whether the reply after a crisis message may contain scripture, which nothing decides today;
- the contextual assessment prompt, measured once on 210 synthetic messages ([EVALUATION](EVALUATION.md#the-ai-safety-check)).

## Age eligibility

Undecided: ADR-015, OD-01 and LR-02. This document neither assumes adults only nor permits minors.
