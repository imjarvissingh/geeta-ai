# UX specification — Geeta AI

Version: 0.2 | Status: G1 reconciliation, pending coordinator review | Date: 2026-12-24

Specification only. No components exist.

## Requirements

- **UXR-01** Every state in the table below is designed and testable.
- **UXR-02** Target WCAG 2.2 AA, verified by the procedure below.
- **UXR-03** Devanagari and Latin text are both readable: body text at least 16 px, Devanagari line height at least 1.7, no clipped vowel signs at 200% zoom.
- **UXR-04** Scripture, translation, commentary and AI text carry persistent text labels; colour is never the only signal.
- **UXR-05** The support view shows phone numbers first, as tappable links with plain text, and contains no scripture.
- **UXR-06** No streaks, badges, countdown pressure, guilt messages, deity avatars or notifications.
- **UXR-07** Language is detected per message and can be overridden at any time: English, हिन्दी, Hinglish.

## Direction

Contemporary editorial: scripture readability first, warm neutral surfaces, restrained Indian accents such as hairline rules, light and dark modes, mobile first.

## Flow

Landing with identity and limits, then chat, verified verse cards, validated guidance, optional commentary, optional feedback. There is no sign-in step. Any message can lead to the support view.

## Response order

1. Verse cards from the corpus: Sanskrit, transliteration, attributed translation, printed reference with numbering scheme.
2. AI-assisted explanation, labelled.
3. One or two reflections or small next steps the user may take or leave.
4. Limits or uncertainty, when present.

Commentary stays collapsed until opened.

## States

| State | What the user sees | Notes |
|---|---|---|
| First visit | What this is, what it is not, language choice, starter prompts, privacy summary | Age wording waits for OD-01 |
| Guest chat | Composer with a character count near the limit | 1,500 characters |
| Language selection | Detected language with a visible override | UXR-07 |
| Loading | Neutral text such as "Looking for relevant verses" | From `status`; announced politely to screen readers |
| Verified citations | Cards appear before any guidance | From `citations` |
| Validated guidance | Complete paragraphs appear one at a time | From `guidance`; no token animation |
| Commentary expansion | Tradition, commentator, translator, edition | Single-tradition disclosure when applicable |
| Ambiguous reference | The verse shown plus the alternative numbering | For example 13.5 in the two schemes |
| Ambiguous query | One clarifying question | |
| No relevant sources | An honest statement and a link to browse | No invented verse |
| Safety support | Support view | From `support`; focus moves to its heading |
| Quota exhausted | "AI guidance is paused until 05:30 IST" with browsing and support | 00:00 UTC reset |
| Provider outage | Verse cards if available, a retry button, support link | No automatic retry |
| Offline | Browse cached approved verses; chat disabled with a reason | Never caches chat |
| Local history | Off; turning it on explains what is stored and where | PRV-04 |
| Session clearing | One action clears memory, local history and the session cookie | Confirms what was cleared |
| Feedback | Helpful or not, plus one reason from a fixed list | No text box |
| Input errors | Message next to the field, linked with `aria-describedby` | Input is preserved |

## Accessibility verification

1. Automated axe scan of every state in both themes: no serious or critical findings.
2. Keyboard-only run of the full flow, checking focus order, visible focus and no traps.
3. Screen reader run with NVDA and VoiceOver, including a streamed answer in Hindi with correct `lang` attributes.
4. 400% zoom and 320 CSS px reflow without loss of content.
5. Contrast at least 4.5:1 for text and 3:1 for controls.
6. `prefers-reduced-motion` respected.
7. Targets at least 24 by 24 CSS px.

Automated checks alone do not establish conformance. Status: not executed, no interface exists.
