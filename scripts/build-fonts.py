#!/usr/bin/env python3
"""Makes the page's typefaces from the full ones. Needs: pip install fonttools brotli uharfbuzz

  python3 scripts/build-fonts.py <folder with the unpacked @fontsource packages>

anek-*       two weights cut from the variable Anek. Every letter is kept, because answers and questions can hold any.
tiro-verse   only what the Sanskrit verses need, found by shaping all 701 of them, so no joined letter goes missing.
tiro-head-*  the same typeface for the large words: every Latin letter, and the Devanagari of the headings (HEADINGS).
"""
import glob, io, json, re, sys
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib import instancer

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
cut(find("tiro-devanagari-hindi-devanagari-400"), verses, "tiro-verse")
# The large words in web/src/copy.ts and web/index.html. tests/unit/styles.test.ts fails when a heading is not in this list.
HEADINGS = ["गीता", "मन में क्या है?", "आज का श्लोक", "गीता पढ़ें", "आपका कार्ड", "मेरी गीता"]
cut(find("tiro-devanagari-hindi-devanagari-400"), HEADINGS, "tiro-head-devanagari")
latin = "".join(chr(c) for c in [*range(0x20, 0x7F), *range(0xA0, 0x100), 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026])
cut(find("tiro-devanagari-hindi-latin-400"), [c for c in latin] + ["Geeta AI What’s on your mind? Mann me kya hai? Read the Gita"], "tiro-head-latin")
for script in ("latin", "devanagari"):
    for weight in (400, 600):
        font = instancer.instantiateVariableFont(TTFont(find(f"anek-{script}-{script}-wght")), {"wght": weight})
        font.flavor = "woff2"
        font.save(f"{out}/anek-{script}-{weight}.woff2")
