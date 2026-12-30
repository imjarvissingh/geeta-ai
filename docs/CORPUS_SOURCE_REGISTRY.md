# Corpus source registry — Geeta AI

Version: 0.1 | Status: G1 evidence record, no source cleared | Date: 2026-12-24

Rules and status meanings are in [CORPUS_AND_LICENSING](CORPUS_AND_LICENSING.md). IDs SRC-01 to SRC-13 follow the research report. All URLs were accessed on 2026-12-24. No text was imported; content hashes are recorded only after lawful acquisition.

## Summary

| ID | Source | Role | Status | Main blocker |
|---|---|---|---|---|
| SRC-01 | `gita/gita` dataset | None | `BLOCKED` | Bundled modern translations lack clearance |
| SRC-02 | `vedicscriptures/bhagavad-gita-data` | None | `BLOCKED` | GPL-3.0 and modern translations |
| SRC-03 | IIT Kanpur Gita Supersite | None | `BLOCKED` | No permission; restricts automated access |
| SRC-04 | GRETIL Gita files | Proofreading reference only | `BLOCKED` | NonCommercial-ShareAlike or reference-only terms |
| SRC-05 | Besant 1895 | English translation | `EVIDENCE_PENDING` | Title-page inspection, owner sign-off |
| SRC-06 | Telang 1882 | English translation | `EVIDENCE_PENDING` | No printed verse numbers; owner sign-off |
| SRC-07 | Arnold 1885 | None | `DISCOVERED` | Poetic; not suited to verse alignment |
| SRC-08 | Sastry 1901, 2nd edition | Advaita commentary | `EVIDENCE_PENDING` | Death-year confirmation, OCR quality |
| SRC-09 | Govindacharya 1898 | Vishishtadvaita commentary | `RIGHTS_UNCLEAR` | Death year not found |
| SRC-10 | Subba Rau 1906 | Dvaita commentary | `RIGHTS_UNCLEAR` | Death year and scan not found |
| SRC-11 | Purohit Swami 1935 | None | `BLOCKED` | US status unresolved |
| SRC-12 | Sivananda | None | `BLOCKED` | US and commercial status unresolved |
| SRC-13 | Hindi translation gap | Hindi | `DISCOVERED` | Placeholder; see SRC-14 |
| SRC-14 | Tilak, Hindi by Sapre, 1916 | Hindi translation | `EVIDENCE_PENDING` | Edition year, OCR quality, scope decision |
| SRC-15 | Besant with Devanagari text, Natesan 1922 | Sanskrit & English translation | `APPROVED_FOR_INGESTION` | Ingested in `pd-besant-1922-v1` (701 verses, 1,402 passages); external legal/scholarly sign-off remains human review |
| SRC-16 | readgita.com Hindi meanings, 2026 | Hindi meaning beside the verse, outside the corpus | `EVIDENCE_PENDING` | Owner sign-off; check by a Gita reader |

## SRC-04: GRETIL Sanskrit files

- Work / author: Bhagavad Gita; some files include commentaries. Tradition: varies by file.
- Edition: several files. `sa_bhagavadgItA-4comm`, `sa_bhagavadgItA-comm` and `sa_rAmAnuja-bhagavadgItAbhASya` in TEI; `bhagvg_u` (701 verses) and `bhgce__u` (700 verses, based on the BORI edition) as older HTML.
- Source: <https://gretil.sub.uni-goettingen.de/gretil.html>
- Licence evidence: the three TEI headers state "Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International". The two HTML files state "for reference purposes only" and "copyright and terms of usage as for source file".
- Correction to Phase 0: the report described GRETIL as "generally CC-BY". That is wrong for these files.
- Other gaps: the Shankara file covers chapters 1 to 17 only. The four-commentary file names no input source beyond Gaudiya Grantha Mandira.
- Permitted use: private proofreading comparison. Not redistribution in this repository, and not ingestion.
- Jurisdictions: India, US. Attribution: not applicable while blocked.
- Review / approval: evidence read by Claude Code; not approved.
- Unblock: written permission, or an owner decision to accept NonCommercial-ShareAlike terms for a separate data package.

## SRC-05: Annie Besant, *The Bhagavad Gita or The Lord's Song*, 1895

- Author of translation: Annie Besant (1 October 1847 to 20 September 1933). Tradition: Theosophical; a translation, not a traditional commentary.
- Edition: London, Theosophical Publishing Society, 1895.
- Scan: <https://archive.org/details/in.ernet.dli.2015.96466>, Digital Library of India, no rights metadata.
- Related edition: 1896 "New and Revised Edition", <https://archive.org/details/bhagavadgt00besagoog>, marked not in copyright. Its front matter asks users to keep to non-commercial use of the scan files.
- Edition difference: 13.1 begins "These bodies" in 1895 and "This body" in 1896. Do not mix them.
- Numbering: chapter 13 starts at "This body, son of Kunti" and runs to 34 in the 1896 text (700-verse scheme).
- Rights evidence: published before 1931 (US); author died 1933, so India term ended with 1993 and life plus 70 ended with 2003.
- Permitted use proposed: ingestion, display and redistribution with attribution. Not yet granted.
- Attribution: "Trans. Annie Besant, 1895".
- Outstanding: visual check of title and copyright pages, choice of one edition, owner sign-off, OCR proofreading.

## SRC-06: K. T. Telang, *The Bhagavadgita with the Sanatsugatiya and the Anugita*, 1882

- Translator: Kashinath Trimbak Telang (20 August 1850 to 1 September 1893). Series: Sacred Books of the East, volume VIII, editor F. Max Müller (died 1900).
- Edition: Oxford, Clarendon Press, 1882. A second edition followed in 1898.
- Scan: <https://archive.org/details/bhagavadgtwi00tela>, Princeton Theological Seminary Library, marked not in copyright.
- Alignment: prose paragraphs with no verse numbers in the inspected passage. Verse mapping is new editorial work and must be reviewed as such.
- Rights evidence: published 1882; translator died 1893; editor died 1900.
- Permitted use proposed: as SRC-05. Attribution: "Trans. K. T. Telang, 1882".
- Outstanding: title-page check, alignment, owner sign-off.

## SRC-08: A. Mahadeva Sastri, *The Bhagavad-Gita with the Commentary of Sri Sankaracharya*

- Commentator: Shankara (Advaita). Translator: Alladi Mahadeva Sastri, also spelled Sastry.
- Preferred edition: second edition, "revised and improved, with additional notes", Mysore, G. T. A. Printing Works, 1901. Scan: <https://archive.org/details/bhagavadgitawith00maharich>, University of California Libraries, marked not in copyright.
- Do not use: <https://archive.org/details/in.ernet.dli.2015.188915>. It is catalogued as 1897 but is the 1977 Samata Books edition with a modern copyright line.
- An original 1897 first-edition scan was not found.
- Death year: 1926 according to Wikidata and the Theosophy wiki; library catalogues give "d. 1926?". If 1926, the India term ended with 1986.
- Permitted use proposed: ingestion and display with attribution. Attribution: "Advaita Vedanta. Shankara, trans. A. Mahadeva Sastri, 2nd ed., 1901".
- Outstanding: a stronger source for the death year, full scan inspection, OCR quality (the plain text contains no usable Devanagari), owner sign-off.

## SRC-09: A. Govindacharya, *Sri Bhagavad-Gita with Sri Ramanujacharya's Visishtadvaita-Commentary*, 1898

- Commentator: Ramanuja (Vishishtadvaita). Translator: Alkondavilli Govindacharya of Mysore.
- Edition: Madras, Vaijayanti Press, 1898, "All Rights Reserved". Title page confirmed from the scan text.
- Scan: <https://archive.org/details/gita-bhasya>, uploaded to a general collection with no rights metadata.
- Death year: not found. He was still publishing in 1912. If he died after 1965, the work is still in copyright in India.
- US: published before 1931. India: unresolved. Permitted use: none.
- Do not confuse with Bannanje Govindacharya (1936 to 2020).

## SRC-10: S. Subba Rau, *The Bhagavad-Gita: translation and commentaries in English according to Sri Madhwacharya's Bhashyas*, 1906

- Tradition: Dvaita. Edition: Madras, 1906, confirmed by a library catalogue record (<https://relbib.de/Record/1087428564>).
- Scan: none found by catalogue search. Death year: not found.
- Content caution: a bookseller's description says the work follows Raghavendra's exposition and is not a direct translation of Madhva. Attribution must be checked against the preface.
- Do not confuse with T. Subba Row (1856 to 1890). Permitted use: none.

## SRC-14: Tilak, *Gita Rahasya*, Hindi translation by Madhavrao Sapre, 1916

- Author: Bal Gangadhar Tilak (died 1920). Translator: Madhavrao Sapre (June 1871 to April 1926).
- Edition: Pune, catalogued 1916. Scan: <https://archive.org/details/in.ernet.dli.2015.343727>. Its opening pages name Tilak as publisher and include a translator's preface.
- Rights evidence: both authors died before 1966, so the India term appears to have ended with 1986. If the 1916 date is confirmed, it predates 1931 for the US. Later editions, including 1933, need their own check.
- Content: a modern commentary with a Hindi rendering of the verses.
- Outstanding: confirm the edition year from the title page, locate the verse translation section, measure OCR quality (the machine text is poor), decide scope (OD-06).
- Permitted use: none yet. Attribution if approved: "Hindi trans. Madhavrao Sapre, from B. G. Tilak, Gita Rahasya, 1916".

## SRC-15: Besant with Devanagari text, 1922

- Edition: Madras, G. A. Natesan, 1922, catalogued as "with the text in Devanagari and an English translation". Scan: <https://archive.org/details/bhagavadgitaorlo00besa>.
- Reason for interest: the Sanskrit is ancient, and a fresh transcription from an old printed edition avoids SRC-04's terms.
- Outstanding: everything beyond the catalogue entry.
- Text check, 2026-12-29: compared with Sanskrit Wikisource. 13 typing mistakes in the Sanskrit and 7 leftover verse numbers in the English are corrected, and 28 doubtful places are left as printed. See [SANSKRIT_CHECK](SANSKRIT_CHECK.md).

## SRC-16: readgita.com Hindi meanings, 2026

- Work / author: "Bhagavad Gita: all 700 verses as open data", version 1.0.0, field `meaning_hindi`, by Ankita Sharma, published by Sharma Ink. Accessed 2026-12-29.
- What it is: a modern meaning in simple Hindi. The site says it was written from Besant's 1922 English and checked against it. It is not Besant's translation and not a translation made straight from the Sanskrit.
- Source: <https://github.com/anki38/gita-verses-dataset>, commit `234a20162a7ec8f723f9a417a87e589153172a97`; `data/verses.json` SHA-256 `ef691fb3eaa4af76c3a28204110328e9b09d6e025c097a957c9fcaa3e52d8cba`.
- Licence evidence: `LICENSE.md` in the dataset puts the Hindi meanings under CC BY 4.0. The site's terms page names the same dataset, the Hindi meanings and the same licence, and names Ankita Sharma as the copyright holder.
- Jurisdictions: CC BY 4.0 is a worldwide licence from the author, so no copyright term has to be worked out.
- Attribution: "Bhagavad Gita verse data from readgita.com", linked, with the licence.
- Not stated by the source: whether a Gita scholar checked the Hindi, and whether AI helped to write it. The site describes its own proofreading pass in December 2026 and says nine Hindi meanings were corrected to follow Besant's English, 4.32 and 11.32 among them.
- Permitted use proposed: display beside the verse with credit and a label. Not ingestion, not search, not evidence for AI answers.
- Matching: 700 of the app's 701 verses, paired by their Sanskrit and confirmed by Besant's English. Unmatched: `BG-13-01`, Arjuna's opening question in chapter 13, which 700-verse editions leave out. The Hindi of 106 verses is held back, because an AI reading doubted it and no scholar has checked it.
- Outstanding: owner sign-off. No scholar has done the check in [HINDI_REVIEW](HINDI_REVIEW.md).

## Sources kept blocked

SRC-01, SRC-02, SRC-03, SRC-11 and SRC-12 keep the restrictions in the research report. G1 found no evidence to relax them. A permissive code licence on SRC-01 does not license its bundled translations.

## Record template

Source ID; work; author or commentator; translator; tradition; edition; publication details; source URL; access date; copyright evidence; licence or permission; jurisdictions; attribution; permitted use; scan or transcription provenance; SHA-256 when lawfully acquired; review status and reviewer; approval status, approver and date.
