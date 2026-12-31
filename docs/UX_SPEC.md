# UX specification — Geeta AI

Version: 0.7 | Status: 0.6 is live, with the lotus of ADR-035; the reading rooms of ADR-037 are merged and not yet live | Date: 2026-12-31

The look and its reasons are in [DESIGN](DESIGN.md).

## Requirements

- **UXR-01** Every state in the table below is designed and testable.
- **UXR-02** Target WCAG 2.2 AA, verified by the procedure below.
- **UXR-03** Devanagari and Latin text are both readable: body text at least 16 px, Devanagari line height at least 1.7, no clipped vowel signs at 200% zoom.
- **UXR-04** Scripture, translation, commentary and AI text carry persistent text labels; colour is never the only signal.
- **UXR-05** The support view shows phone numbers first, as tappable links with plain text, and contains no scripture.
- **UXR-06** No streaks, badges, countdown pressure, guilt messages, deity avatars or notifications.
- **UXR-07** Language is detected per message and can be overridden at any time: English, हिन्दी, Hinglish.

## Direction

One place at night with a golden lotus, and every screen a view of it. Phone first, with the lotus beside the words on a computer. See [DESIGN](DESIGN.md).

## Flow

Language first, asked once in each script. Then one question with one box. The labelled AI answer comes first, then the verse it rests on in full, then optional feedback. There is no sign-in step. Any message can lead to the support view.

The places are words that stay at the foot of the screen: Ask, Today, Read, My Gita. During an answer they stand at its end instead, so that the words have the room. Help is at the top right of every screen, and Back at the top left. Each screen has its own address, so the phone's Back button returns to the one before. Turning to the next verse does not add a step to Back.

## Response order

1. The question. If the assessment found distress, one line under it with 14416 to tap and "More numbers", folded. For drinking, drugs or another addiction the same line shows, with the de-addiction helpline 14446 under it. It cannot leave the screen while the answer is being written.
2. What is happening, until the answer is there: the numbers of the verses found, then "Writing the answer" and "Checking it against the verse", and nothing says "looking" once they are found. No verses yet, and no box for another question. The distress line has its room from the start, so nothing moves when it comes.
3. AI-assisted explanation, in one card under one label, "Written by AI" in the reader's language, or the label of the Krishna voice, with one or two reflections or small next steps the user may take or leave.
4. The verse the answer rests on, in full: Sanskrit, transliteration, attributed translation, printed reference with numbering scheme. It is the first passage in `passage_ids`. If the answer names none, a verse that the question named is shown. Otherwise the first verse found stands open under the line "A verse from the Gita that may fit this", so that it does not look like the source of the answer. This holds beside a helpline too. A chat kept on the phone comes back with its verses and its helplines.
   For people who read Hindi or Hinglish, a modern Hindi meaning comes before the English translation, with its own label, credit and review note (ADR-020). Where the speaker is quoting someone else, as in 16.13 to 16.15, the card says whose words they are.
5. Any other verses, folded under one line.
6. Limits or uncertainty, when present: one or two soft lines at the end of the answer's card, never above it.

Notices come in the page's language, in plain words, from `src/shared/notices.ts`. A code, a numbering scheme's name or an English-only notice never reaches a reader, and `tests/unit/notices.test.ts` fails when a notice lacks one of the three languages.

If no answer comes, every verse found stands open (ADR-031). Commentary stays collapsed until opened.

## States

| State | What the user sees | Notes |
|---|---|---|
| First visit | Language choice with "no sign-in, no payment", then the question with its AI line and one ready question. What this is and what is kept are under My Gita | Age wording waits for OD-01 |
| Guest chat | Composer with a character count near the limit | 1,500 characters |
| Language selection | The language chosen on the first visit. One tap at the top of any screen changes it, in My Gita too, where answers can also follow the language typed | UXR-07 |
| Today | One verse, the same for everyone that day, with Save, Listen, Copy, "Make a card" and "Another verse". The painting of the hour hangs under it, whole, with its credit (ADR-037) | From a list of 24 in `web/src/copy.ts` |
| Card | The verse under one of the four paintings, to save or send | Holds the verse and the credits only. Drawn on the phone |
| Reading | 18 chapters, one verse at a time, topics and search. The lotus has a light for each chapter (ADR-037) | Works from the saved copy when offline |
| My Gita | Where they stopped reading, saved verses, painting, night or day, text size, bolder letters, language, what is kept on the phone, and the facts | Saved verses and place stay on the phone, as numbers (ADR-034) |
| Nothing saved | How to save, and a way to today's verse | |
| Listening | "Stop" in place of "Listen" | Only with a voice on the phone itself. The AI label is read first. Ends on another screen or when the app is put away |
| Opening | The words at once, and a lotus that opens as the page, its letters and today's verse arrive | Nothing waits for it. Never beside the helplines (ADR-035) |
| Loading | A verse's room is kept with "Opening…". While an answer is written, the steps in the order above | From `status` and `citations`; announced politely to screen readers |
| Verified citations | Held back behind the waiting line until the answer is there, then shown under it | From `citations`; `passage_ids` in `guidance` says which one is shown in full |
| Validated guidance | Complete paragraphs appear one at a time | From `guidance`; no token animation |
| Commentary expansion | Tradition, commentator, translator, edition | Single-tradition disclosure when applicable |
| Ambiguous reference | The verse shown, and "Books number chapter 13 in two ways. In some of them, 13.5 is a different verse" | Names no scheme |
| Ambiguous query | One clarifying question | |
| No relevant sources | An honest statement and a link to browse | No invented verse |
| Cards only | One line that says why there is no answer, then "A search of the Gita found this" and every verse found | `done` with `cards_only`. A useful result, not an error screen |
| Krishna voice | One card under a fixed AI label, below his verse card. "Who answers" switches to the plain guide | From `guidance` with `voice: "krishna"` |
| Voice steps aside | A line saying why the plain guide answers | From `voice` |
| Distress | One line above the answer: 14416 to tap, and "More numbers", folded | `SUPPORT_AVAILABLE`. The answer follows as usual |
| Failed exam, or a feared result | One small line under the answer, in the same words: 14416 to tap | `SUPPORT_AVAILABLE` with `place: "under"`. No colour, box or heading of its own |
| Safety support | Support view | From `support`; focus moves to its heading |
| Message not assessed | "I could not check this message, so I have not answered it. If you need help now, please contact one of these services or someone you trust", with contacts, then the cause | `SAFETY_UNAVAILABLE`. Shown before any cause message; input kept. Not for `VERIFICATION_REQUIRED` or `RATE_LIMITED`, below. Wording is a placeholder until SFT-01 |
| Busy | "Many people are asking right now. You can try again in a few seconds" | `BUSY`. Send enabled after `retry_after_s`; never says the day is used up |
| Quota exhausted | "AI guidance is paused until 05:30 IST" with browsing and support | `BUDGET_EXHAUSTED`; 00:00 UTC reset |
| Too many requests | When the visitor can write again, in minutes or hours, with the question kept and one line linking to the helplines | `RATE_LIMITED`. No helpline panel (ADR-028) |
| Verification needed | "Making sure a person is asking. Your question then goes by itself", or a request to tick the small box, with a link to the helplines while waiting. The box stays on the screen until it is ticked. If the check fails or takes too long: a plain reason, "Try again", and the question kept | `VERIFICATION_REQUIRED`. No helpline panel (ADR-028). The question goes once more for each finished check, never in a loop |
| Provider outage | Verse cards if available, a retry button, support link | No automatic retry |
| Offline | Browse cached approved verses; chat disabled with a reason; support page if cached; "Messages cannot be checked while you are offline" | Never caches chat. A first visit offline has nothing cached |
| Local history | Off; turning it on explains what is stored and where | PRV-04 |
| Session clearing | One action clears memory, local history and the session cookie | Confirms what was cleared |
| Feedback | Helpful or not, plus one reason from a fixed list | No text box |
| Input errors | Message next to the field, linked with `aria-describedby` | Input is preserved |

Errors for messages whose safety value is `ASSESSED` show the cause and the ordinary support link, without the "not checked" text.

### Offline support page

- The service worker stores the final address `/support` only. `/support.html` maps to it, and links use `/support`. Browsers refuse a redirected cached response for a page load, which is what broke it in Chromium and WebKit.
- Each good online load replaces the stored copy, so a damaged or old one repairs itself.
- Installation counts as successful only if the support page and everything it needs are stored.
- Checked in Chromium, Firefox and WebKit before every release. Real asset hosting is checked again once deployed.

## Accessibility verification

1. Automated axe scan of every state in both themes: no serious or critical findings.
2. Keyboard-only run of the full flow, checking focus order, visible focus and no traps.
3. Screen reader run with NVDA and VoiceOver, including a streamed answer in Hindi with correct `lang` attributes.
4. 400% zoom and 320 CSS px reflow without loss of content.
5. Contrast at least 4.5:1 for text and 3:1 for controls.
6. `prefers-reduced-motion` respected.
7. Targets at least 24 by 24 CSS px.

Automated checks alone do not establish conformance. Status: only contrast has been measured, see [DESIGN](DESIGN.md#checked-so-far). The rest is still to be run.
