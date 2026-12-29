# Hindi meanings: what a Gita reader should check

Status: waiting for a reader | Date: 2026-12-29 | Source: SRC-16 in [CORPUS_SOURCE_REGISTRY](CORPUS_SOURCE_REGISTRY.md)

The app has a Hindi meaning for 700 of its 701 verses. All 700 were read once by an AI assistant beside Besant's English, and the verses below were checked against the Sanskrit. That reading only finds places to look at. It approves nothing. The questions below are for a person who knows the Gita and reads Sanskrit and Hindi.

Verse numbers are the usual 700-verse numbers, which the app shows first.

## Check these first: the meaning may be off

| Verse | What to look at |
|---|---|
| 11.32 | The Hindi says no warrior will survive "तुम्हें छोड़कर" (except you). "ऋतेऽपि त्वाम्" is widely read as "even without you", meaning they will die even if Arjuna does not fight. The Hindi reading also clashes with the story, where others survive. The source changed this verse to follow Besant. |
| 11.37 | The Hindi calls Brahma the "आदि-रचयिता". In the Sanskrit "आदिकर्त्रे" goes with "ते", so it describes Krishna. |
| 4.32 | "ब्रह्म, सनातन के सामने फैले हुए" is hard to follow. "ब्रह्मणो मुखे" is often read as "in the words of the Veda". The source changed this verse to follow Besant. |
| 2.5 | "अर्थकामान्" is left out. It is read either as "who wish us well" or as "who want wealth". |
| 3.24 | "सङ्करस्य" became "समाज में अव्यवस्था". Besant has "confusion of castes", and 1.41 to 1.43 translate the same idea as mixing of varnas. |
| 9.32 | "पापयोनयः" became "'पाप योनि' के माने गए", that is, *considered* to be of sinful birth. The Sanskrit has no "considered". Decide whether to keep the softer wording and say so. |
| 10.6 | The Hindi names the "four" as Sanaka and the others. Another common reading is four Manus. |
| 1.10 | "अपर्याप्त" and "पर्याप्त" are kept as they are. Commentators disagree on whether Duryodhana calls his army too small or beyond measure, and today's Hindi reader will see only "too small". |
| 7.24 | "साधारण देहधारी" (an ordinary embodied person) says more than "व्यक्तिमापन्नम्". |
| 3.9 | "(परहित)" is added as the meaning of yajna. |
| 12.16, 14.25 | "अपने स्वार्थ के लिए" / "अपने लिए" is added to "giving up all undertakings". |

## Check next: schools read these differently

| Verse | What is open |
|---|---|
| 3.15 | "ब्रह्म" is given as "वेद" in the first line and "परमात्मा" in the second. |
| 13.2 | How the Knower of the Field and Krishna are related. |
| 13.12 | "अनादि मत्परम्" can be divided in two ways. The Hindi takes "अनादि परम ब्रह्म". |
| 15.7 | What it means that the living being is Krishna's "अंश". |
| 15.16 to 15.18 | Who the perishable, the imperishable and the highest person are. |
| 18.66 | What "सब धर्मों को छोड़कर" asks a person to give up. |

## Check with care: words that can hurt or be misused

| Verses | Why |
|---|---|
| 1.41 to 1.43, 4.13, 5.18, 9.32, 18.41 to 18.48 | Caste, birth and women |
| 2.31 to 2.37, 11.33, 11.34, 18.17 | Fighting and killing. 18.17 reads very starkly when shown alone |
| 2.34, 2.37, 3.35, 8.5 to 8.13 | "अपयश मृत्यु से भी बुरा", dying in one's own dharma, and leaving the body. A person in distress may read these alone |
| 16.19, 16.20, 17.10 | Harsh words about groups of people |

## Known limits

- `BG-13-01`, Arjuna's question that opens chapter 13 in 701-verse editions, has no Hindi. The app says so.
- 34 meanings stop in the middle of a sentence, because the sentence runs on into the next verse: 1.20, 1.21, 1.27, 1.28, 1.38, 5.27, 6.20 to 6.22, 6.24, 8.9, 8.12, 10.4, 10.12, 11.26, 11.41, 12.3, 12.6, 12.13, 12.18, 13.5, 13.7 to 13.10, 14.22 to 14.24, 15.3, 16.1, 16.2, 18.36, 18.51 and 18.52. They read as unfinished on a card shown alone.
- 7.29 rightly has "बुढ़ापे और मृत्यु" (old age and death) where Besant prints "birth and death", so the two differ on the same card.

## How to finish the check

1. The reader goes through the lists above, then at least one verse in ten of the rest.
2. A wrong verse is reported to the source as well. A changed text must be marked as changed, because the licence asks for that.
3. Record the reader's name, date and findings here, with their agreement.
4. Only then set `review_status` to `reviewed` in `scripts/build-hindi-meanings.ts` and build the file again. The "not checked" note then goes away.
