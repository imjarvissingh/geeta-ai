# Design — Geeta AI

Version: 0.4 | Status: 0.2 is live; this page describes the draft of ADR-035, not deployed, not tried by outside readers | Date: 2026-12-30

The owner asked for a page that does not look made by AI, that young people come back to, and that a 60-year-old can use without fear. The Painting look went live on 2026-12-30. The same day the owner compared two next steps and chose Astra's: a golden lotus on dark blue. This page says what the look is, why, and what must not change. Screens and states are in [UX_SPEC](UX_SPEC.md). The decisions are ADR-030, ADR-034 and ADR-035 in [ADR_LOG](ADR_LOG.md).

## The idea

**One quiet place at night: a golden lotus on still water, with a ring of light behind it.** You open the app there, you ask there, and the answer comes there. The rooms for reading have a real museum painting of Krishna.

| What you see | What it means |
|---|---|
| Large words in Tiro Devanagari Hindi, and the verses | The Gita's own typeface, in both scripts |
| The plain letters, Anek | Everything else. AI text always starts with its label |
| Gold words and gold buttons | What can be tapped |
| Grey-blue words | Where something comes from |

## The place with the lotus

- It is drawn on the phone itself (`web/src/lotus.ts` and `lotus-shaders.ts`), about 8 KB, with no library and no picture files. There is no figure in it and nothing that could be taken for Krishna.
- **Three views, one camera.** Home sees the flower from the water. While an answer is prepared the camera rises, the petals draw in and the lights come to it. When the answer is there, you look down on the open flower.
- **It opens with what really arrives:** this page, the letters, today's verse. The ring closes at the same pace. After four seconds it is open in any case. The words and buttons are there first and never wait.
- **It answers touch:** a finger or a mouse sends a ring over the water that lifts the petals, and the view leans a little. Scrolling is never held back, and no permission for motion sensors is asked.
- **It rests** after 24 seconds without a touch, and it is not drawn while the words cover it. A small button stops the movement for good. If a phone cannot keep up, the picture gets less sharp, and then stands still.
- **A still version** for less motion, data saver, little memory, strong system colours, or a browser without WebGL 2.
- **The sound is off** until someone asks for it: a low, slow chord made on the phone.
- In danger there is no lotus, no picture, no sound and no movement beside the helplines.

## The paintings

Four paintings from The Cleveland Museum of Art, all in the public domain, made in Basohli, Bundi, Kangra and the Pahari hills between about 1675 and 1790. Files, sources and rights are in `web/public/art/README.md`, and each one is credited on the screen where it hangs.

- **Krishna is always whole.** `place()` in `web/src/art.ts` holds each painting by what must stay in view. A test tries it on some 4,600 screen shapes, with the slow drift added.
- They are cropped and made smaller. They are never redrawn or recoloured, and no words go on them. On a low screen a painting's own side border shows, and past that the plain colour of the border.
- No AI pictures of Krishna, ever.

## Night and day

Night is the look at every hour: dark blue, cream letters, gold to tap. Day is its light twin: pale morning, dark letters, and the lotus in white and rose. The reader picks one under My Gita.

The painting in the reading rooms follows the reader's own clock: Mountain from 5, Flute from 11, Monsoon from 16, Ocean from 20. Or it stays the one they pick. My Gita shows each as it will really look. Behind a painting that does not fill its frame, and on a card, is the night's own blue.

"Bolder letters" is a choice of its own beside the text size. The verse and the large words keep their one weight.

The helplines page uses the app's letters only if the device has them already (`font-display: optional`), so no line moves while someone is about to tap a number.

## Movement

- The lotus and the painting give way to each other softly. In the reading rooms one painting stays: a deeper screen brings it closer to Krishna, and Back moves it away again.
- The panel slides to its new height, and the words come from deeper in, from the side, or back out. A chapter's name travels from the list to its page and home again. Lists keep your place.
- The mark over the four places slides to the one you are on. A press is felt at once.
- A verse comes line by line, as it is spoken. While it is on its way its room is kept, so nothing jumps.
- On the page itself only opacity and transform move. Someone who asked their phone for less motion gets still pages. In danger nothing moves at all.

## For someone who fears the phone

- The first screen asks only for the language, each in its own script.
- Then one question and one line. Ready questions sit below, for those who would rather tap: one on a small phone, two or three where a whole painting still fits above them.
- The places are four plain words that stay at the foot of the screen: Ask, Today, Read, My Gita. Help stands at the top right of every screen, and Back at the top left.
- The phone's own Back button works everywhere, because each screen has an address.
- Nothing hides behind a swipe or a long press: a verse can be turned with a swipe, and the words Previous and Next do the same. Text comes in three sizes, and the panel can be light with dark letters. A failed question goes back on the line.

## On a computer

The words are on the left. On the right is the lotus, over the whole width of the water, or the painting, nearly uncropped. The same holds for a phone on its side.

## Reasons to come back

The painting of the hour and a verse for today. Verses you saved. Reading on where you stopped. Hearing a meaning or an answer in the phone's own voice. A card to send to family: a painting with the verse and its credits under it, never the AI's words. No streaks, counts, badges, reminders or endless feeds (UXR-06).

## What must not change without a new decision

1. The AI label stays at the top of each AI answer.
2. The real verse an answer rests on stands under it in full, with its source. Other verses are folded. If no answer comes, all of them stand open (ADR-031).
3. Helplines are one tap from every screen, and take over the answer in danger: the numbers open the screen, above every other word, and the lotus goes away. 14416 and 112 both show without scrolling on a 320 × 568 phone. No verse and no share button go in there. When someone sounds low but not in danger, it is one line above the answer, with 14416 to tap and the other numbers folded.
4. The credit and the "no scholar has checked this yet" note stay on every Hindi meaning.
5. Krishna is never cut, covered or altered, and each painting keeps its credit.

## Weight

One script (41 KB sent), one style sheet (7 KB), then the lotus (8 KB), no library. The opening needs no picture file. In the reading rooms a phone gets a painting of about 80 to 190 KB, chosen for its screen, after the words are already there. Typefaces are about 23 to 260 KB, by language and screen. Phones keep both after the first visit.

## Checked so far

- Contrast of text on every panel, dark and light: at least 6 to 1, held by a test.
- Automated tests of asking, the human check, waiting, failing, clearing, reading, helplines and the paintings (`tests/unit/page.test.ts`, `art.test.ts`, `motion.test.ts`, `styles.test.ts`), on a stand-in for a browser.
- Every screen except the search results looked at in a real browser on a computer, in frames from 320 × 568 to 430 × 860, on a phone's shape turned sideways and at 1280 and 1500 wide, across Hindi, English and Hinglish, dark and light, and the largest text, though not every screen in every mix. The answers in those looks were samples, not the AI's.

## Not checked

A real phone, a screen reader, slow internet, and any reader over 60 or under 25. [UX_SPEC](UX_SPEC.md) lists the full accessibility procedure, which is still to be run.
