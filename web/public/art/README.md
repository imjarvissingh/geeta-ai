# The four paintings

All four belong to The Cleveland Museum of Art, whose own page for each one says "Public Domain" and that anyone "can copy, modify, and distribute this work, all without asking permission". The pages were read on 2026-12-29.

| Files | Painting | Made | Page |
|---|---|---|---|
| `ocean-*` | Markandeya Viewing Krishna in the Cosmic Ocean, 1967.241 | Basohli, c. 1680 | https://www.clevelandart.org/art/1967.241 |
| `flute-*` | Krishna Fluting, 2018.157 | Bundi, c. 1675–1700 | https://www.clevelandart.org/art/2018.157 |
| `storm-*` | Krishna summoning the cows, 1989.339 | Pahari kingdoms, c. 1780–90 | https://www.clevelandart.org/art/1989.339 |
| `mountain-*` | Krishna Lifting Mount Govardhan, 2001.45 | Kangra, c. 1780–90 | https://www.clevelandart.org/art/2001.45 |

`scripts/build-art.py` crops the museum's full-size files and saves them smaller. The painted borders at the sides are kept, for low screens. Nothing in a painting is redrawn or recoloured, and none is made by AI. The app's icons are a crop of the first one. The number in a file name is its width.

Phones keep these files. When one changes, give `CACHE_NAME` in `web/public/sw.js` a new number.
