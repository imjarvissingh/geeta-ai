# Typefaces on this page

All are under the SIL Open Font License 1.1. The licence of each is in this folder, and neither reserves its font name.

| Files | Typeface | Made by | Taken from |
|---|---|---|---|
| `anek-*` | Anek Devanagari and Anek Latin | Ek Type | npm `@fontsource-variable/anek-devanagari` 6.0.0 and `@fontsource-variable/anek-latin` 6.0.1 |
| `gelasio-*` | Gelasio | Eben Sorkin | npm `@fontsource/gelasio` 6.0.1 |
| `tiro-verse` | Tiro Devanagari Hindi | Tiro Typeworks | npm `@fontsource/tiro-devanagari-hindi` 6.0.1 |

`scripts/build-fonts.py` makes these files. Anek keeps every letter, because answers and questions can hold any, in two weights cut from the variable typeface. Gelasio is for the large words in Latin letters and takes the same room as Georgia. Tiro holds only what the Sanskrit needs, and the script stops if any of the 701 verses would be drawn differently from the full typeface. Run it again when a verse changes, and give `CACHE_NAME` in `web/public/sw.js` a new number, because phones keep these files.
