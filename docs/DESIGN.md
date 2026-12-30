# Design — Geeta AI

Version: 0.3 | Status: 0.2 is live; what ADR-034 adds is built in a draft, not deployed, not tried by outside readers | Date: 2026-12-30

The owner asked for a page that does not look made by AI, that young people come back to, and that a 60-year-old can use without fear. A first look was rejected as old and AI-made. Three new ones were shown, and the owner chose this one, "Painting", on 2026-12-30. This page says what the look is, why, and what must not change. Screens and states are in [UX_SPEC](UX_SPEC.md). The decisions are ADR-030 and, for themes and movement, ADR-034.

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

- **Krishna is always whole.** `place()` in `web/src/art.ts` holds each painting by what must stay in view. A test tries it on some 4,600 screen shapes, with the slow drift added.
- They are cropped and made smaller. They are never redrawn or recoloured, and no words go on them. On a low screen a painting's own side border shows, and past that the plain colour of the border.
- No AI pictures of Krishna, ever.

## Themes

A theme is a painting with the colours it lends and a light or dark panel. It follows the reader's own clock, or stays the one they pick under My Gita. Each also has the other panel, for someone who always wants light or always dark.

| Theme | When | Panel | Words to tap |
|---|---|---|---|
| Mountain | 5 to 11 | Light, the pale rock | The green of the hill |
| Flute | 11 to 16 | Light, the pink of the lotus | The red ground |
| Monsoon | 16 to 20 | Dark, the cloud | The rose of the lit cows |
| Ocean | 20 to 5 | Dark, the deep water | The leaf |

My Gita shows each theme as it will really look: its painting over its own panel, with its own letters. The colours change together with the painting, once its file is ready. Behind a painting that does not fill its frame, and on a card, is the theme's dark panel, never a loud colour.

"Bolder letters" is a choice of its own beside the text size. The verse keeps its one weight. The language choices are the only words in a box, because they are the first thing anyone taps.

The helplines page uses the app's letters only if the device has them already (`font-display: optional`), so no line moves while someone is about to tap a number.

## Movement

- **One painting is the place.** It stays through the whole visit. A deeper screen brings it closer to Krishna, and Back moves it away again. While an answer is being written it comes slowly nearer.
- The panel slides to its new height, and the words come from deeper in, from the side, or back out. A chapter's name travels from the list to its page and home again. Lists keep your place.
- The mark over the four places slides to the one you are on. A press is felt at once.
- A verse comes line by line, as it is spoken. While it is on its way its room is kept, so nothing jumps.
- Only opacity and transform move. Someone who asked their phone for less motion gets still pages. In danger nothing moves at all.

## For someone who fears the phone

- The first screen asks only for the language, each in its own script.
- Then one question and one line. Ready questions sit below, for those who would rather tap: one on a small phone, two or three where a whole painting still fits above them.
- The places are four plain words that stay at the foot of the screen: Ask, Today, Read, My Gita. Help stands at the top right of every screen, and Back at the top left.
- The phone's own Back button works everywhere, because each screen has an address.
- Nothing hides behind a swipe or a long press: a verse can be turned with a swipe, and the words Previous and Next do the same. Text comes in three sizes, and the panel can be light with dark letters. A failed question goes back on the line.

## On a computer

The painting hangs on the left the whole time, nearly uncropped, and the words are on the right. The same holds for a phone on its side.

## Reasons to come back

The painting of the hour and a verse for today. Verses you saved. Reading on where you stopped. Hearing a meaning or an answer in the phone's own voice. A card to send to family: a painting with the verse and its credits under it, never the AI's words. No streaks, counts, badges, reminders or endless feeds (UXR-06).

## What must not change without a new decision

1. The AI label stays at the top of each AI answer.
2. The real verse an answer rests on stands under it in full, with its source. Other verses are folded. If no answer comes, all of them stand open (ADR-031).
3. Helplines are one tap from every screen, and take over the answer in danger: the numbers open the screen, above every other word, and on a phone the painting goes away. 14416 and 112 both show without scrolling on a 320 × 568 phone. No verse and no share button go in there. When someone sounds low but not in danger, it is one line above the answer, with 14416 to tap and the other numbers folded.
4. The credit and the "no scholar has checked this yet" note stay on every Hindi meaning.
5. Krishna is never cut, covered or altered, and each painting keeps its credit.

## Weight

One script (39 KB sent), one style sheet (5 KB), no library. A phone gets a painting of about 80 to 190 KB, chosen for its screen, after the words are already there. Typefaces are about 23 to 260 KB, by language and screen. Phones keep both after the first visit.

## Checked so far

- Contrast of text on every panel, dark and light: at least 6 to 1, held by a test.
- Automated tests of asking, the human check, waiting, failing, clearing, reading, helplines and the paintings (`tests/unit/page.test.ts`, `art.test.ts`, `motion.test.ts`, `styles.test.ts`), on a stand-in for a browser.
- Every screen except the search results looked at in a real browser on a computer, in frames from 320 × 568 to 430 × 860, on a phone's shape turned sideways and at 1280 and 1500 wide, across Hindi, English and Hinglish, dark and light, and the largest text, though not every screen in every mix. The answers in those looks were samples, not the AI's.

## Not checked

A real phone, a screen reader, slow internet, and any reader over 60 or under 25. [UX_SPEC](UX_SPEC.md) lists the full accessibility procedure, which is still to be run.
