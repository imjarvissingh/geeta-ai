#!/usr/bin/env python3
"""Crops the four museum paintings and saves them at the sizes the page asks for. Needs: pip install pillow (11.3 or later, for AVIF)

  python3 scripts/build-art.py <folder with the museum's full-size files>

The paintings are only cropped and made smaller. Nothing in them is redrawn or recoloured.
Sources and rights: web/public/art/README.md. Where each one is held on the page: web/src/art.ts.
"""
import glob, sys
from PIL import Image

OUT = "web/public/art"
WIDTHS = (480, 780, 1170, 1510)
# The part inside the painted border, in pixels of the museum's file: left, top, right, bottom.
CROPS = {
    "ocean": ("08_", (470, 470, 1980, 2550), 48),
    "flute": ("09_", (432, 445, 1846, 2978), 50),
    "storm": ("13_", (1180, 140, 3270, 2640), 50),
    "mountain": ("14_", (216, 205, 2290, 3196), 50),
}

for name, (start, box, quality) in CROPS.items():
    painting = Image.open(glob.glob(f"{sys.argv[1]}/{start}*.jpg")[0]).convert("RGB").crop(box)
    print(name, painting.size, end=" ")
    for w in WIDTHS:
        w = min(w, painting.width)
        small = painting.resize((w, round(painting.height * w / painting.width)), Image.LANCZOS)
        small.save(f"{OUT}/{name}-{w}.avif", quality=quality, speed=2)
        small.save(f"{OUT}/{name}-{w}.webp", quality=62, method=6)
    print("done")

# The app's icon is Krishna's leaf from the first painting.
ocean = Image.open(glob.glob(f"{sys.argv[1]}/08_*.jpg")[0]).convert("RGB").crop((978, 468, 1638, 1128))
for name, w in (("icon-512", 512), ("icon-192", 192), ("apple-touch-icon", 180), ("favicon", 64)):
    ocean.resize((w, w), Image.LANCZOS).quantize(200).save(f"web/public/{name}.png", optimize=True)
