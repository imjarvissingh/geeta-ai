#!/usr/bin/env python3
"""Draws Google Play's 1024 x 500 banner from the site's own lotus and letters. No figure is on it."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parent.parent
web = root / "web/public"
banner = Image.new("RGB", (1024, 500), "#060b14")
lotus = Image.open(web / "art/lotus-night.webp").convert("RGBA").resize((560, 560), Image.LANCZOS)
banner.paste(lotus, (468, -22), lotus)
draw = ImageDraw.Draw(banner)
draw.text((64, 170), "Man Ki Geeta", font=ImageFont.truetype(str(web / "fonts/gelasio-latin.woff2"), 70), fill="#fff5e3")
draw.text((66, 268), "मन की गीता", font=ImageFont.truetype(str(web / "fonts/anek-devanagari-400.woff2"), 32), fill="#ffcf8b")
banner.save(root / "docs/play-store/feature-1024x500.png", optimize=True)
