# Corpus and data licensing

The Apache License 2.0 in [LICENSE](LICENSE) covers this project's software and its own documentation. It does **not** license scripture translations, commentaries, transcriptions, scans, datasets or media made by others.

## Current state

One verified public-domain scripture source (`SRC-15`) is approved for ingestion and loaded into the production corpus (`pd-besant-1922-v1`: 18 chapters, 701 verses, 1,402 passages). No copyrighted modern translations or commentaries are included.

## Rules

- Each source is recorded per edition in [docs/CORPUS_SOURCE_REGISTRY.md](docs/CORPUS_SOURCE_REGISTRY.md) with its evidence, jurisdictions, permitted use and status.
- When a source reaches `APPROVED_FOR_INGESTION`, its attribution and terms are added below.
- A work being in the public domain in one country does not make it so everywhere. Reusers must check their own jurisdiction.
- A repository's code licence says nothing about translations bundled with it.

## Approved sources

### SRC-15 — The Bhagavad-Gita (Devanagari Sanskrit & English Translation, Annie Wood Besant, 4th ed., 1922)

- **Original Sanskrit**: Ancient Bhagavad Gita text (Devanagari script), Public Domain worldwide (`PD-old`).
- **English Translation**: Annie Wood Besant (1847–1933), *The Bhagavad-Gita, or The Lord's Song*, 4th edition, 1922, G. A. Natesan & Co., Madras.
  - **Public Domain status**:
    - **United States**: Published in 1922 (pre-1931) — Public Domain.
    - **India**: Author died 20 September 1933 (>60 years post mortem auctoris; copyright expired 1 January 1994) — Public Domain.
    - **Life+70 jurisdictions (UK/EU/etc.)**: Author died 1933 (>70 years p.m.a.; expired 1 January 2004) — Public Domain.
- **Provenance URL**: <https://en.wikisource.org/wiki/Bhagavad-Gita_(Besant_4th)> (Wikimedia Wikisource transcription of the 1922 4th edition; all 18 discourses, 701 verses).
- **Required Attribution**: `Ancient Sanskrit & Trans. Annie Wood Besant, 4th ed., 1922 (Public Domain)`.
- **Corpus Version**: `pd-besant-1922-v1` (mapped to both `ch13-34` 700-verse and `ch13-35` 701-verse numbering schemes; manifest SHA-256 `ddac31f27278f6fe79aae0db4b78fd2fb712f3bc46ada255bba6d8aec0cf3034`).
- **Note on external review**: Formal external legal/age-eligibility counsel and qualified external scripture/safety review remain human sign-offs outside automated engineering checks.

## Synthetic evaluation data

The cases in `docs/evaluation/` were written for this project, contain no real conversations and are covered by the Apache License 2.0.
