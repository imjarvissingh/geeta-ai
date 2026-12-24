# UX specification — Geeta AI

Version: 0.4 | Status: G2-C correction, pending coordinator review | Date: 2026-12-24

A local interface implements part of this on invented data. What it does not do yet is in the [G2-A report](G2_A_FOUNDATION_REPORT.md#11-known-defects-and-limits) and the [correction report](G2_C_CORRECTION_REPORT.md#13-remaining-verification).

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
| Unclear number | "I was not sure whether that number is a verse", with a button for the possible verse. The words stay in the box | `REFERENCE_UNCLEAR`. Different from a verse that does not exist and from a failure |
| No relevant sources | An honest statement and a link to browse | No invented verse |
| Cards only | Verse cards, and "I could not write guidance this time" | `done` with `cards_only`. A useful result, not an error screen |
| Safety support | Support view | From `support`; focus moves to its heading |
| Message not assessed | "I could not check this message, so I have not answered it. If you need help now, please contact one of these services or someone you trust", with contacts, then the cause | `SAFETY_UNAVAILABLE`. Shown before any cause message; input kept. Wording is a placeholder until SFT-01 |
| Busy | "Many people are asking right now. You can try again in a few seconds" | `BUSY`. Send and "Try again" enabled after `retry_after_s`, also after a clear; never says the day is used up |
| Quota exhausted | "AI guidance is paused until 05:30 IST" with browsing and support | `BUDGET_EXHAUSTED`; 00:00 UTC reset |
| Too many requests | When the visitor can write again | `RATE_LIMITED` |
| Verification needed | The bot check, with the message kept | `VERIFICATION_REQUIRED` |
| Provider outage | Verse cards if available, a retry button, support link | No automatic retry |
| Interrupted | "This answer was interrupted", with what arrived | The stream broke |
| Stopped | "You stopped this answer", with what arrived | The visitor pressed Stop |
| Service not reached | "The service could not be reached", with the not-assessed text | The request failed before any reply, even if the browser says it is online |
| Try again | One button in the message box | A new attempt with every check and limit. Never automatic, never a resumed answer, not offered when it cannot help or after a clear |
| Offline | Browse cached approved verses; chat disabled with a reason; support page if cached; "Messages cannot be checked while you are offline" | Never caches chat. A first visit offline has nothing cached |
| Local history | Off; turning it on explains what is stored and where | PRV-04 |
| Session clearing | One action clears the messages, the message box, the search and its results, errors and feedback. Focus returns to the message box | The language stays. The anonymous session and its limits stay until it expires, and the page says so (ADR-023). A server that does not confirm is reported separately |
| Feedback | Helpful or not, plus one reason from a fixed list; then a confirmation in place of the buttons | No text box. Offered only for answers with generated text |
| Verse search | A short status with the number found; each result opens the full verse with its edition | The status is announced, the list is not |
| Input errors | Message next to the field, linked with `aria-describedby` | Input is preserved, focus moves to the field, nothing is sent, and the message goes when the text is corrected |

Errors for messages whose safety value is `ASSESSED` show the cause and the ordinary support link, without the "not checked" text.

### Offline support page

- The service worker stores the final address `/support` only. `/support.html` maps to it, and links use `/support`. Browsers refuse a redirected cached response for a page load, which is what broke it in Chromium and WebKit.
- Each good online load replaces the stored copy, so a damaged or old one repairs itself.
- Installation counts as successful only if the support page and everything it needs are stored.
- Checked in Chromium, Firefox and WebKit before every release. Real asset hosting is checked again once deployed.

## Accessibility verification

1. Automated axe scan of every state in both themes: no findings of any level.
2. Keyboard-only run of the full flow, checking focus order, visible focus and no traps.
3. Screen reader run with NVDA and VoiceOver, including a streamed answer in Hindi with correct `lang` attributes.
4. 400% zoom and 320 CSS px reflow without loss of content.
5. Contrast at least 4.5:1 for text and 3:1 for controls.
6. `prefers-reduced-motion` respected.
7. Targets at least 24 by 24 CSS px; buttons, links and menus 44 px high.

Automated checks alone do not establish conformance. Status: steps 1, 2 and 7 are automated locally in three browser engines, and 320 px reflow is checked. Step 3, 400% zoom and a full manual run are not executed.
