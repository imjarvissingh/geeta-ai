# Design — Geeta AI

Version: 0.1 | Status: built in a draft, not deployed, not tried by outside readers | Date: 2026-12-29

The owner asked for a page that does not look made by AI, that young people come back to, and that a 60-year-old can use without fear. This page says what the look is, why, and what must not change. Screens and states are in [UX_SPEC](UX_SPEC.md). The decision is ADR-028.

## One rule to read by

**A yellow leaf is the Gita. A white page is the app or the AI.** Nothing the AI writes is ever put on yellow, and no verse is ever put on white. In dark mode the leaf stays yellow and the page turns to aubergine. Words say the same thing as the colour every time (UXR-04).

| Colour | Job |
|---|---|
| Haldi yellow | The Gita's own text |
| Rubric red | Who is speaking. Scribes used red ink for the same job |
| Blue | What can be pressed |
| White, or aubergine in the dark | The app and the AI |

## Where it comes from

- **The leaf** is a pothi page: wide, square-cornered, with double red rules at the sides and a round hole for the string.
- **The headings** are set in Jaini, a typeface drawn from a manuscript of 1503.
- **The picture** on the first screen is the moment before the Gita begins: flags of two armies, and an empty chariot between them (1.21). It is drawn from plain shapes by `scripts/draw-field.py`. There is no god and no person in it. When someone starts to write, the armies draw back.

No AI pictures of Krishna, no stock lotus or om, no gradients, sparkles or emoji.

## For someone who fears the phone

- The first screen asks only for the language, in three big tiles, each in its own script.
- Then one question, one box, one button. Four ready questions sit below for those who do not want to type.
- Four places at the bottom, each with a word under its picture. Help is at the top of every screen.
- The phone's own Back button works everywhere, because each screen has an address. Screens also have a Back button in words.
- Nothing hides behind a swipe or a long press. One verse shows at a time, with Next and Previous.
- Text comes in three sizes. A failed question goes back into the box.
- "Nothing can break here. No login, no money" is on the first screen, and is true.

## Reasons to come back

A verse for today, the same for everyone, and a card to send to family. The card holds only the Gita's words and their credit, never the AI's. No streaks, counts, badges, reminders or endless feeds (UXR-06).

## What must not change without a new decision

1. The AI label stays at the top of each AI answer.
2. A real verse with its source comes before any answer.
3. Helplines are one tap from every screen, and take over the answer in danger. No verse and no share button go in there.
4. The credit and the "no scholar has checked this yet" note stay on every Hindi meaning.

## If the AI later speaks as Krishna

The owner has chosen that direction, and it is a separate draft. The page then says "Ask Krishna", settings offer who answers, and his label sits where the AI label sits now. The colours do not change: his real words stay on yellow, and the AI's words in his voice stay on white.

## Weight

One script, one style sheet, no library. The page draws before the typefaces arrive. Verse typefaces load only where a verse is shown. Phones keep the typefaces after the first visit.

## Checked so far

- Contrast of text on every background, both themes: at least 4.5 to 1.
- Automated tests of asking, waiting, failing, clearing, reading and helplines (`tests/unit/page.test.ts`), on a stand-in for a browser.
- Pictures of the screens at 390 and 320 pixels wide, with the largest text, from a print renderer.

- The main screens in a real browser on the test copy, 500 pixels wide, dark, in English and Hindi. It showed four faults, now fixed: the page jumped down after the language choice, the first screen was too tall, a faint hint in the search box, and loose lines in the helpline heading.

## Not checked

A real phone, a screen reader, slow internet, and any reader over 60 or under 25. [UX_SPEC](UX_SPEC.md) lists the full accessibility procedure, which is still to be run.
