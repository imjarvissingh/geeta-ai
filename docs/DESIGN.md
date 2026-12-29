# Design — Geeta AI

Version: 0.2 | Status: built in a draft, not deployed, not tried by outside readers | Date: 2026-12-30

The owner asked for a page that does not look made by AI, that young people come back to, and that a 60-year-old can use without fear. A first look was rejected as old and AI-made. Three new ones were shown, and the owner chose this one, "Painting", on 2026-12-30. This page says what the look is, why, and what must not change. Screens and states are in [UX_SPEC](UX_SPEC.md). The decision is ADR-030.

## The idea

**A real museum painting, and words on a panel in a colour taken from it.** Nothing else is drawn: no boxes, icons, tiles or ornament. The first screen is the painting, one question and one line to write on. When you ask, the painting comes closer to Krishna and the answer rises from under it.

| What you see | What it means |
|---|---|
| The serif, Tiro Devanagari Hindi | The Gita's own Sanskrit, and nothing else |
| The plain letters, Anek | Everything else. AI text always starts with its label |
| Coloured words | What can be tapped |
| Grey words | Where something comes from |

## The paintings

Four paintings from The Cleveland Museum of Art, all in the public domain, made in Basohli, Bundi, Kangra and the Pahari hills between about 1675 and 1790. Files, sources and rights are in `web/public/art/README.md`, and each one is credited on the screen where it hangs.

- They take turns by the day, and the verse for today and the reading list show the next ones. Settings can keep one. The page does not promise a new painting, because there are four.
- **Krishna is always whole.** `place()` in `web/src/art.ts` holds each painting by what must stay in view. A test tries it on some 4,600 screen shapes, with the slow drift added.
- They are cropped and made smaller. They are never redrawn or recoloured, and no words go on them. On a low screen a painting's own side border shows, and past that the plain colour of the border.
- No AI pictures of Krishna, ever.

Each painting gives the panel its colour: the ocean's dark brown, Krishna's own blue beside the red of the flute painting, the storm cloud, the green-black of the Govardhan border.

## For someone who fears the phone

- The first screen asks only for the language, each in its own script.
- Then one question and one line. One ready question sits below, for those who would rather tap.
- The places are plain words, always in the same order: ask, today's verse, read, settings. Back and Help stay at the top of every other screen.
- The phone's own Back button works everywhere, because each screen has an address.
- Nothing hides behind a swipe or a long press. Text comes in three sizes, and the panel can be light with dark letters. A failed question goes back on the line.

## On a computer

The painting hangs on the left the whole time, nearly uncropped, and the words are on the right. The same holds for a phone on its side.

## Reasons to come back

The painting of the day, a verse for today, and a card to send to family: a painting with the verse and its credits under it, never the AI's words. No streaks, counts, badges, reminders or endless feeds (UXR-06).

## What must not change without a new decision

1. The AI label stays at the top of each AI answer.
2. The real verse an answer rests on stands under it in full, with its source. Other verses are folded. If no answer comes, all of them stand open (ADR-031).
3. Helplines are one tap from every screen, and take over the answer in danger: the numbers open the screen, above every other word, and on a phone the painting goes away. 14416 and 112 both show without scrolling on a 320 × 568 phone. No verse and no share button go in there. When someone sounds low but not in danger, it is one line above the answer, with 14416 to tap and the other numbers folded.
4. The credit and the "no scholar has checked this yet" note stay on every Hindi meaning.
5. Krishna is never cut, covered or altered, and each painting keeps its credit.

## Weight

One script (28 KB sent), one style sheet (4 KB), no library. A phone gets a painting of about 80 to 190 KB, chosen for its screen, after the words are already there. Typefaces are about 23 to 260 KB, by language and screen. Phones keep both after the first visit.

## Checked so far

- Contrast of text on every panel, dark and light: at least 6.4 to 1.
- Automated tests of asking, the human check, waiting, failing, clearing, reading, helplines and the paintings (`tests/unit/page.test.ts`, `tests/unit/art.test.ts`), on a stand-in for a browser.
- Every screen except the search results looked at in a real browser on a computer, in frames from 320 × 568 to 430 × 860, on a phone's shape turned sideways and at 1280 and 1500 wide, across Hindi, English and Hinglish, dark and light, and the largest text, though not every screen in every mix. The answers in those looks were samples, not the AI's.

## Not checked

A real phone, a screen reader, slow internet, and any reader over 60 or under 25. [UX_SPEC](UX_SPEC.md) lists the full accessibility procedure, which is still to be run.
