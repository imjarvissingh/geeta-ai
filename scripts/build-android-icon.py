#!/usr/bin/env python3
"""Cuts the Android icon out of the museum's painting (web/public/art/README.md, 1967.241). Nothing is redrawn.

Usage: python3 scripts/build-android-icon.py <the museum's full-size file>
Phones show the middle two thirds of the square, cut to a circle or another shape. Krishna lies whole inside it.
"""
import sys
from pathlib import Path
from PIL import Image

LEFT, TOP, SIDE = 812, 321, 907  # in the full-size file, 2463 x 3400
OUT = Path(__file__).resolve().parent.parent / "android/app/src/main/res/mipmap-xxxhdpi/ic_painting.webp"

painting = Image.open(sys.argv[1]).convert("RGB")
assert painting.size == (2463, 3400), painting.size
painting.crop((LEFT, TOP, LEFT + SIDE, TOP + SIDE)).resize((432, 432), Image.LANCZOS).save(OUT, quality=92, method=6)
print(OUT, OUT.stat().st_size)
