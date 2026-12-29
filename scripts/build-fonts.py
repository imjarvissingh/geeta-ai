#!/usr/bin/env python3
"""Cuts the page's typefaces down to the letters it uses. Needs: pip install fonttools brotli uharfbuzz

  python3 scripts/build-fonts.py <folder with the unpacked @fontsource packages>

jaini-page    the page's own Hindi headings (the *Title words in web/src/copy.ts, and the ones named below)
jaini-latin   the same hand for English and Hinglish headings and for numbers
jaini-verse   every Sanskrit verse, for "today" and for cards
tiro-verse    every Sanskrit verse, for reading
mukta-*       kept whole, because AI answers and what people type can hold any letter
Glyphs for the verse files are found by shaping all 701 verses, so no joined letter goes missing.
"""
import glob, io, json, re, shutil, sys
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools import subset

src, out = sys.argv[1], "web/public/fonts"


def find(name):
    return glob.glob(f"{src}/**/{name}-normal.woff2", recursive=True)[0]


def shape(path, texts):
    """Every text drawn: the glyphs used, and where each one lands."""
    font = TTFont(path)
    font.flavor = None
    buf = io.BytesIO()
    font.save(buf)
    hbfont = hb.Font(hb.Face(buf.getvalue()))
    used, drawn, count = set(), [], len(font.getGlyphOrder())
    for t in texts:
        b = hb.Buffer()
        b.add_str(t)
        b.guess_segment_properties()
        # Letters join in steps, so the shapes in between are needed as well as the final ones.
        b.set_message_func(lambda _: used.update(g.codepoint for g in b.glyph_infos if g.codepoint < count) or True)
        hb.shape(hbfont, b)
        used |= {g.codepoint for g in b.glyph_infos}
        drawn.append([(g.codepoint == 0, p.x_advance, p.x_offset, p.y_offset) for g, p in zip(b.glyph_infos, b.glyph_positions)])
    order = font.getGlyphOrder()
    return {order[g] for g in used}, drawn


def cut(path, texts, name):
    keep, drawn = shape(path, texts)
    opt = subset.Options()
    opt.flavor = "woff2"
    opt.layout_features = ["*"]
    opt.layout_closure = False
    opt.hinting = False
    opt.notdef_outline = True
    font = subset.load_font(path, opt)
    s = subset.Subsetter(opt)
    s.populate(unicodes={ord(c) for t in texts for c in t} | {0x200C, 0x200D, 0x25CC}, glyphs=keep)
    s.subset(font)
    subset.save_font(font, f"{out}/{name}.woff2", opt)
    # The cut font has to draw every text exactly as the full one does.
    assert shape(f"{out}/{name}.woff2", texts)[1] == drawn, f"{name}: some letters changed"
    print(name, len(keep), "glyphs")


verses = [re.sub(r"[\u200b\ufeff]", "", v["sanskrit"]["text"]) for v in json.load(open("web/public/data/chapters.json"))["verses"]]
headings = re.findall(r'Title: \{.*?hi: "([^"]+)"', open("web/src/copy.ts", encoding="utf-8").read())
headings += ["गीता", "हिन्दी", "अभी किसी से बात कीजिए"]
cut(find("jaini-devanagari-400"), headings, "jaini-page")
cut(find("jaini-latin-400"), ["".join(map(chr, range(0x20, 0x7F))) + "’‘“”…·"], "jaini-latin")
cut(find("jaini-devanagari-400"), verses, "jaini-verse")
cut(find("tiro-devanagari-sanskrit-devanagari-400"), verses, "tiro-verse")
for script in ("latin", "devanagari"):
    for weight in (400, 600):
        shutil.copy(find(f"mukta-{script}-{weight}"), f"{out}/mukta-{script}-{weight}.woff2")
