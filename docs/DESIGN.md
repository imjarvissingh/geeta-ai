# Design — Geeta AI

Version: 0.5 | Status: the opening and the answer of ADR-035 are live; the reading rooms of ADR-037 are merged and not yet live; not tried by outside readers | Date: 2026-12-31

The owner asked for a page that does not look made by AI, that young people come back to, and that a 60-year-old can use without fear. The Painting look went live on 2026-12-30. The same day the owner compared two next steps and chose Astra's: a golden lotus on dark blue. This page says what the look is, why, and what must not change. Screens and states are in [UX_SPEC](UX_SPEC.md). The decisions are ADR-030, ADR-034, ADR-035 and ADR-037 in [ADR_LOG](ADR_LOG.md).

## The idea

**One quiet place at night: Astra's golden lotus among lights in the dark, with a ring of gold dust behind it.** You open the app there, you ask there, the answer comes there, and you read the Gita there. A real museum painting of Krishna hangs under today's verse.

| What you see | What it means |
|---|---|
| The verses, in Tiro | The Gita's own words |
| Large words: Gelasio in Latin letters, Anek in Hindi | Where you are |
| The plain letters, Anek | Everything else. AI text always starts with its label |
| Gold words and gold buttons | What can be tapped |
| Grey-blue words | Where something comes from |

## The place with the lotus

- It is drawn on the phone itself (`web/src/lotus.ts` and `lotus-shaders.ts`), about 9 KB, with no library and no picture files. The petals follow the curves of Astra's own drawing, so home looks as Astra drew it. There is no figure in it and nothing that could be taken for Krishna.
- **It builds itself while the page loads.** Dust gathers into the ring, threads of light grow into petals, and the flower opens, in step with what really arrives: this page, the letters, today's verse. After four seconds it is open in any case. The words and buttons are there first and never wait.
- **One camera, no cut.** Home is the open flower. While an answer is prepared the camera goes in: the petals draw together, the dust winds into them and the lights stream past. When the answer is there a ring of light goes out, the flower opens again and turns slowly beside the words.
- **Each page is a view of its own.** Today is seen from low down. The book is seen from above, with a ring of 18 lights: the chapter you open turns to the top and shines, and each verse turns the flower a little. In My Gita every saved verse is a light round it.
- **On a phone the flower stays with the words.** In a chapter and beside a card it is behind them from the start. Elsewhere it is above them first. As you read it sinks behind the words and glows on, under a veil that keeps every letter clear.
- **It answers touch:** a finger or a mouse sends a ring through dust, petals and lights, they give way around it, and the view leans a little. Scrolling is never held back, and no permission for motion sensors is asked.
- **It spares the phone:** after 20 quiet seconds it draws half as often, after four minutes it stands still until the next touch. A button stops the movement for good. If a phone cannot keep up, the picture gets less sharp, and then stands still.
- **A still version** for less motion, data saver, little memory, strong system colours, or a browser without WebGL 2.
- **The sound is off** until someone asks for it: a low, slow chord made on the phone.
- In danger there is no lotus, no picture, no sound and no movement beside the helplines.

### What differs from Astra's draft (#30), and why

| Here | Why |
|---|---|
| The lotus goes on through the wait and the answer | The owner missed it there |
| It has depth, grows, turns, and answers a finger | The owner asked for one living place |
| Gelasio in place of Georgia | Android has no Georgia. The two take the same room |
| "My Gita" in place of "Settings" | Saved verses live there |
| Overline and small notes a little larger, letters to tap bolder | Eyes of sixty |
| On a low phone the flower is a little smaller, and Sound and Pause stand at its foot | The last row was half off the screen |
| In the light setting dust is deep gold | It looked like grey smudges |

## The paintings

Four paintings from The Cleveland Museum of Art, all in the public domain, made in Basohli, Bundi, Kangra and the Pahari hills between about 1675 and 1790. Files, sources and rights are in `web/public/art/README.md`, and each one is credited where it hangs. The one for the hour hangs under today's verse, whole and uncut, with its story. The reader can choose another in My Gita.

- **Krishna is always whole.** Only a card and the small pictures to choose from crop a painting. There `place()` in `web/src/art.ts` holds it by what must stay in view, and a test tries that on some 4,600 shapes.
- They are made smaller, never redrawn or recoloured, and no words go on them.
- No AI pictures of Krishna, ever.

## Night and day

Night is the look at every hour: dark blue, cream letters, gold to tap. Day is its light twin: pale morning, dark letters, and the same golden lotus with deep gold dust. The reader picks one under My Gita.

The painting follows the reader's own clock: Mountain from 5, Flute from 11, Monsoon from 16, Ocean from 20. Or it stays the one they pick. Behind the words of a card is the night's own blue.

"Bolder letters" is a choice of its own beside the text size. The verse and the large words keep their one weight.

The helplines page uses the app's letters only if the device has them already (`font-display: optional`), so no line moves while someone is about to tap a number.

## Hero, space, type, glass and light

- One thing leads each screen: the box for a question, or the verse. The rest is smaller and quieter (ADR-041).
- Space comes in steps of 8, 16, 24, 32 and 48 px, type in five sizes. Both are variables at the top of `web/src/styles.css`. Use one of them before you write a number.
- Glass is for the box for a question and the verse that leads, nothing else. On a phone that spares itself it is a solid card.
- One soft light lies behind what leads. The helplines have none of this and stay as they are.

## Movement

- The lotus never leaves. Its camera glides to the next view while the words come from deeper in, from the side, or back out. A chapter's name travels from the list to its page and home again. Lists keep your place.
- The mark over the four places slides to the one you are on. A press is felt at once.
- A verse comes line by line, as it is spoken. While it is on its way its room is kept, so nothing jumps.
- On the page itself only opacity and transform move. Someone who asked their phone for less motion gets still pages. In danger nothing moves at all.

## For someone who fears the phone

- The first screen asks only for the language, each in its own script.
- Then one question and one line. A ready question sits below, for those who would rather tap, another one each day.
- The places are plain words: Ask, Today, Read, My Gita. They stand under the question on the first screen, and stay at the foot of the screen or of the words in the reading rooms. Help stands at the top right of every screen, and Back at the top left.
- The phone's own Back button works everywhere, because each screen has an address.
- Nothing hides behind a swipe or a long press: a verse can be turned with a swipe, and the words Previous and Next do the same. Text comes in three sizes, and the panel can be light with dark letters. A failed question goes back on the line.

## On a computer

The words are on the left. On the right is the lotus, with its lights over the whole screen. The same holds for a phone on its side.

## Reasons to come back

The painting of the hour and a verse for today. Verses you saved. Reading on where you stopped. Hearing a meaning or an answer in the phone's own voice. A card to send to family: a painting with the verse and its credits under it, never the AI's words. No streaks, counts, badges, reminders or endless feeds (UXR-06).

## What must not change without a new decision

1. The AI label stays at the top of each AI answer.
2. The real verse an answer rests on stands under it in full, with its source. Under an answer that names none, the first one the search found stands open, and a line says so (ADR-039). Other verses are folded. If no answer comes, all of them stand open (ADR-031).
3. Helplines are one tap from every screen, and take over the answer in danger: the numbers open the screen, above every other word, and the lotus goes away. 14416 and 112 both show without scrolling on a 320 × 568 phone. No verse and no share button go in there. When someone sounds low but not in danger, it is one line above the answer, with 14416 to tap and the other numbers folded.
4. The credit and the "no scholar has checked this yet" note stay on every Hindi meaning.
5. Krishna is never cut, covered or altered, and each painting keeps its credit.

## Weight

The page with its style sheet inside (10 KB sent), one script (40 KB), then the lotus (9 KB), no library. Only today's verse and the cards need a picture file: a painting of about 80 to 190 KB, chosen for the screen, when it comes near. Typefaces are about 23 to 260 KB, by language and screen. Phones keep both after the first visit.

## Checked so far

- Contrast of text on every panel, dark and light: at least 6 to 1, over the brightest thing that can pass behind an answer too. Held by tests.
- Automated tests of asking, the human check, waiting, failing, clearing, reading, helplines and the paintings (`tests/unit/page.test.ts`, `art.test.ts`, `motion.test.ts`, `styles.test.ts`), on a stand-in for a browser.
- Every screen except the search results looked at in a real browser on a computer, in frames from 320 × 568 to 430 × 860, on a phone's shape turned sideways and at 1280 and 1500 wide, across Hindi, English and Hinglish, dark and light, and the largest text, though not every screen in every mix. The answers in those looks were samples, not the AI's.

## Not checked

A real phone, a screen reader, slow internet, and any reader over 60 or under 25. [UX_SPEC](UX_SPEC.md) lists the full accessibility procedure, which is still to be run.
