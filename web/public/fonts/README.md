# Typefaces on this page

All three are under the SIL Open Font License 1.1. The licence of each is in this folder, and none of them reserves its font name.

| Files | Typeface | Made by | Taken from |
|---|---|---|---|
| `jaini-page`, `jaini-latin`, `jaini-verse` | Jaini | Ek Type. Drawn from a Kalpasutra manuscript that the designer dates to 1503 | npm `@fontsource/jaini` 6.0.0 |
| `tiro-verse` | Tiro Devanagari Sanskrit | Tiro Typeworks | npm `@fontsource/tiro-devanagari-sanskrit` 6.0.1 |
| `mukta-*` | Mukta | Ek Type | npm `@fontsource/mukta` 6.0.0 |

The Jaini and Tiro files hold only the letters the page needs. `scripts/build-fonts.py` cuts them and stops if any of the 701 verses would be drawn differently from the full typeface. Run it again when a heading in `web/src/copy.ts` or a verse changes, and give `CACHE_NAME` in `web/public/sw.js` a new number, because phones keep these files.

Mukta is not cut, because answers and questions can hold any letter.
