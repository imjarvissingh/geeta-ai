# Corpus and licensing — Geeta AI

Version: 0.2 | Status: G1 reconciliation, pending coordinator review | Date: 2026-12-24

This document holds the rules. Per-source evidence and status are in [CORPUS_SOURCE_REGISTRY](CORPUS_SOURCE_REGISTRY.md).

## Requirements

- **LIC-01** Rights are recorded for one specific edition and one specific scan or transcription, never for "the translation" in general.
- **LIC-02** Rights clearance and text quality clearance are separate gates with separate sign-offs.
- **LIC-03** The ingestion build fails unless every source it reads is `APPROVED_FOR_INGESTION`.
- **LIC-04** Generated text is never stored in the corpus, labelled as a translation or attributed to a commentator.
- **LIC-05** Software and corpus licences stay separate, as set out in [DATA_LICENSE](../DATA_LICENSE.md).
- **LIC-06** A reviewer inspects the scan's title page, copyright page and any later additions. Catalogue metadata is not evidence.
- **LIC-07** The terms of a digital transcription are checked separately from the age of the underlying text.
- **LIC-08** Sites that restrict automated access are not worked around. IIT Kanpur Gita Supersite stays blocked until written permission exists.

## Status model

```mermaid
stateDiagram-v2
    [*] --> DISCOVERED
    DISCOVERED --> EVIDENCE_PENDING
    EVIDENCE_PENDING --> RIGHTS_UNCLEAR
    EVIDENCE_PENDING --> BLOCKED
    EVIDENCE_PENDING --> CLEARED_FOR_SPECIFIED_USE
    RIGHTS_UNCLEAR --> EVIDENCE_PENDING
    BLOCKED --> EVIDENCE_PENDING
    CLEARED_FOR_SPECIFIED_USE --> QA_PENDING
    QA_PENDING --> APPROVED_FOR_INGESTION
    QA_PENDING --> EVIDENCE_PENDING
```

| Transition | Who decides | Evidence |
|---|---|---|
| To `CLEARED_FOR_SPECIFIED_USE` | Project owner, with legal advice where the registry says so | Complete registry record, named uses and jurisdictions |
| To `QA_PENDING` | Corpus engineer | Lawfully acquired file and SHA-256 |
| To `APPROVED_FOR_INGESTION` | Scripture reviewer | Quality checklist below |

G1 sets no source to a cleared state. An engineering agent can assemble evidence but does not grant clearance.

## Why age alone is not enough

G1 checks found four concrete examples:

- An Internet Archive item catalogued as Sastry **1897** is a **1977** Samata Books reprint with a modern publisher's note and a copyright line.
- Besant's **1895** and **1896** London editions differ in wording. The 1896 edition is marked "New and Revised".
- The GRETIL Gita files that carry an explicit licence use **CC BY-NC-SA 4.0**, not CC BY as the report assumed. The older ones say "for reference purposes only".
- The critical edition of the Bhishma Parva was edited by S. K. Belvalkar, who died in 1967. An editor's rights under India's life-plus-60 term could run to the end of 2027.

## Jurisdictions

A public repository and website are reachable worldwide. Minimum review: India (life plus 60 years, Copyright Act 1957, section 22) and the United States (publication before 1931 as of 2026). The UK and EU (life plus 70) are recorded where dates allow. LR-04 covers sign-off.

## Quality checklist

1. Chapter and verse boundaries match the printed edition, including where the edition prints no verse numbers.
2. Sanskrit is compared with a second independent witness; every difference is recorded.
3. Unicode is NFC. Devanagari is stored as text, not converted at runtime.
4. Speaker lines, colophons and commentary boundaries are marked.
5. OCR is proofread in full for scripture and translation; commentary has a sampled error rate at or below 1 per 1,000 words.
6. A second person checks at least 10% of records.

## Hindi strategy

Until a Hindi edition is approved: show verified Sanskrit where available, ground guidance in approved English translations, and label Hindi and Hinglish explanations "AI-assisted explanation, not a published translation". In Hindi: "एआई की सहायता से तैयार व्याख्या, प्रकाशित अनुवाद नहीं".

From SRC-16, Hindi readers also see a modern Hindi meaning on each verse card, credited and labelled as not Besant's translation. It sits outside the corpus (ADR-020), so the rules above for guidance and labels do not change.

Research continues independently. SRC-14, Madhavrao Sapre's Hindi edition of Tilak's *Gita Rahasya*, is the strongest lead so far. It contains a verse-by-verse Hindi rendering. Tilak's commentary is modern, so using anything beyond the translation raises a scope question (OD-06).

A scholar-reviewed open Hindi translation remains an option for later. It is not an approved task.

## Commentary neutrality

Advaita, Vishishtadvaita, Dvaita and other readings are kept distinct and attributed. While only one tradition is approved, every commentary view says: "This is one classical reading, from the Advaita tradition. Others read this verse differently." The wording follows whichever tradition is approved. The product is not described as multi-tradition until at least two are.
