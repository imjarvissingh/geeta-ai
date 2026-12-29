# Sanskrit text: check against a second source

Date: 2026-12-29 | Status: compared by computer and read by an AI, not checked by any Sanskrit scholar | Text: SRC-15 in [CORPUS_SOURCE_REGISTRY](CORPUS_SOURCE_REGISTRY.md)

All 701 Sanskrit verses in the app were compared, letter by letter, with a second open text. 660 are the same. 13 held a plain typing mistake and are corrected. 27 more verses differ in ways that can be a real difference between editions, so they stay as printed. They are listed below, together with a second place in 2.3. One verse has no counterpart in the second text.

Verse numbers are the usual 700-verse numbers, which the app shows first. In chapter 13 Besant's own numbers are one higher.

## How it was compared

| Source | Use |
|---|---|
| [Sanskrit Wikisource](https://sa.wikisource.org/wiki/भगवद्गीता), all 18 chapter pages, read 2026-12-29 | The second source. Every correction follows it |
| npm package `gitaverse` 1.0.0 (MIT) | Cross-check only. It has no chapter 13 or 16 and lacks some verses |
| npm package `divine-books` 0.5.0 (MIT) | Cross-check only, and weak: around 11.17, 11.18, 11.47, 18.31 and 18.34 its text is not the Gita's |

Left out of the comparison: spaces, line breaks, punctuation, verse numbers, the speaker line, the avagraha (ऽ), and spellings that sound the same, such as ङ्क and ंक, or ॐ and ओं. No text from the second source was copied into the app beyond the letters corrected below.

The check finds places where two texts differ. A mistake that both texts share stays hidden.

`BG-13-01`, Arjuna's opening question in chapter 13, is missing from 700-verse editions, and so from Sanskrit Wikisource. It matches `divine-books` only.

## Corrected

Each wrong form is not a Sanskrit word in its place, and Sanskrit Wikisource has the right one. The list the code uses is in `scripts/corpus-corrections.ts`.

| Verse | Before | Now |
|---|---|---|
| 2.3 | त्यक्त्वोत्तिष्ट | त्यक्त्वोत्तिष्ठ |
| 2.6 | जिजीविषाम: ते | जिजीविषामस्ते |
| 2.41 | व्ययसायात्मिका | व्यवसायात्मिका |
| 2.64 | वियुक्तैस्तुं | वियुक्तैस्तु |
| 4.6 | स्वामधिष्टाय | स्वामधिष्ठाय |
| 6.24 | सङ्कल्पप्रभावान् | सङ्कल्पप्रभवान् |
| 11.23 | लोका प्रव्यथितास् | लोकाः प्रव्यथितास् |
| 12.18 | मानपमानयोः | मानापमानयोः |
| 13.32 | तथाऽऽमा | तथाऽऽत्मा |
| 15.8 | गृहित्वैतानि | गृहीत्वैतानि |
| 16.9 | एतव दृष्टिमवष्टभ्य | एतां दृष्टिमवष्टभ्य |
| 18.51 | नियस्य | नियम्य |
| 18.73 | स्मूतिर्लब्धा | स्मृतिर्लब्धा |

The English of seven verses ended in a leftover verse number, such as "(15)" in 18.14. The number is removed from 3.42, 6.23, 8.20, 9.14, 17.19, 18.14 and 18.32. Besant's words are unchanged.

## Doubtful, left as printed

A person who reads Sanskrit should decide these, best with the 1922 scan open. Some are readings that editions are known to differ on, some are two accepted spellings, and some look like a visarga (ः) left in where joined words usually drop it.

| Verse | In the app | Sanskrit Wikisource |
|---|---|---|
| 2.3 | क्लैव्यं | क्लैब्यं |
| 2.9 | परन्तपः | परन्तप |
| 2.26 | नैनं | नैवं |
| 3.8 | प्रसिध्येत् | प्रसिद्ध्येत् |
| 3.43 | बुध्वा | बुद्ध्वा |
| 4.14 | बद्ध्यते | बध्यते |
| 4.29 | रुध्वा | रुद्ध्वा |
| 5.8 | गच्छन्श्वसन्स्वपन् | गच्छन्स्वपञ्श्वसन् |
| 6.11 | चेलाजिन | चैलाजिन |
| 6.31 | वर्त्तमान | वर्तमान |
| 7.11 | बलवतामस्मि | बलवतां चाहं |
| 9.20 | पूतपापाः | पूतपापा |
| 9.21 | अनुप्रपन्नाः | अनुप्रपन्ना |
| 11.22 | साध्याः, सङ्घाः | साध्या, संघा |
| 11.28 | वीराः | वीरा |
| 11.29 | पतङ्गाः | पतङ्गा |
| 11.34 | व्यथिष्ठाः युद्ध्यस्व | व्यथिष्ठा युध्यस्व |
| 11.43 | प्रभावः | प्रभाव |
| 12.14 | यो मे भक्तः | यो मद्भक्तः |
| 13.17 | धिष्ठितम् | विष्ठितम् |
| 13.20 | कार्यकारण | कार्यकरण |
| 15.2 | शाखाः | शाखा |
| 15.5 | दोषाः | दोषा |
| 15.20 | बुध्वा | बुद्ध्वा |
| 18.25 | अनपेक्ष्य | अनवेक्ष्य |
| 18.26 | कर्त्ता | कर्ता |
| 18.68 | इदं … असंशयम् | इमं … असंशयः |
| 18.72 | प्रणष्टः | प्रनष्टः |

## Rebuilding the verse data

`web/public/data/chapters.json` holds the corrected text, and the corpus database is built from it:

```sh
npx tsx scripts/ingest-public-domain.ts --from-app
```

This writes the database, and the SQL file that loads it, into `.local-data/`, which git ignores. Run without `--from-app` after `scripts/fetch-public-domain.ts`, it starts from Wikisource again and applies the corrections. It stops if a listed mistake is no longer there, so a source that has changed is noticed.

To accept a doubtful reading: add it to `scripts/corpus-corrections.ts` with its source, rebuild from a fresh fetch, and move its row up on this page.

Checked on 2026-12-29: without the corrections, the script gave the same `chapters.json` byte for byte, and the same rows as the live database in every table except the build record. With them, exactly 20 verses changed. Verse and passage IDs stay the same. The stored search vectors were made from the older text and were not remade, as so few letters changed.

The live database refuses edits by design, so corrected text reaches visitors through a new database. The steps are in [GO_LIVE](GO_LIVE.md).
