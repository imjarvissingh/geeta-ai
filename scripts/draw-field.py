#!/usr/bin/env python3
"""Draws the field picture on the Ask screen: two armies' flags, and the empty chariot between them (Gita 1.21).

Plain shapes only, no person or deity. Prints an SVG, which is pasted between the FIELD marks in web/index.html:
  python3 scripts/draw-field.py --write
"""
import random, re, sys

INK, LAAL, NEEL, WHITE, HARA = "var(--f-ink)", "var(--f-laal)", "var(--f-neel)", "var(--f-white)", "var(--f-hara)"
W, H, GROUND = 420, 190, 168
rnd = random.Random(121)


def n(x):
    return f"{x:.1f}".rstrip("0").rstrip(".")


def flag(x, top, w, h, colour, kind):
    """A pennant flying to the right from the pole at x."""
    if kind == "point":
        d = f"M{n(x)} {n(top)}q{n(w*.45)} {n(-h*.12)} {n(w)} {n(h*.52)}q{n(-w*.5)} {n(h*.1)} {n(-w)} {n(h*.48)}z"
    else:  # swallow-tailed
        d = (f"M{n(x)} {n(top)}q{n(w*.5)} {n(-h*.14)} {n(w)} {n(h*.1)}l{n(-w*.3)} {n(h*.38)}l{n(w*.3)} {n(h*.42)}"
             f"q{n(-w*.5)} {n(-h*.16)} {n(-w)} {n(h*.1)}z")
    return f'<path class="flag" fill="{colour}" d="{d}"/>'


def army(side, colours):
    """Back row to front row; tallest at the screen's edge, lower towards the open ground."""
    out = []
    for row, (count, base) in enumerate([(5, 46), (5, 66), (4, 88)]):
        for i in range(count):
            t = (i + .5) / count
            reach = 146 - row * 6
            x = t * reach + rnd.uniform(-5, 5) + (0 if side == "l" else 6)
            x = x - 12 if side == "l" else W - x + 2
            top = base + t * 34 + rnd.uniform(-9, 7)
            out.append((x, top, row, i))
    svg = []
    for x, top, row, i in out:
        c = colours[(i * 2 + row) % len(colours)]
        w, h = (25, 19) if row == 0 else (30, 22) if row == 1 else (34, 25)
        svg.append(f'<path class="pole" d="M{n(x)} {n(top-6)}V{GROUND}"/>')
        svg.append(flag(x, top - 2, w, h, c, "point" if (i + row) % 3 else "tail"))
    # A row of round shields closes each army, as in Pahari battle scenes.
    for i in range(7):
        r = 13
        x = i * 19 - 4 if side == "l" else W - i * 19 + 4
        y = GROUND - 8 + (i % 2) * 3
        fill = colours[(i + 1) % 2]
        svg.append(f'<circle cx="{n(x)}" cy="{y}" r="{r}" fill="{fill}" stroke="{INK}" stroke-width="2"/>')
        svg.append("".join(f'<circle cx="{n(x+dx)}" cy="{y+dy}" r="1.7" fill="{WHITE}"/>' for dx, dy in ((-4, -4), (4, -4), (-4, 4), (4, 4))))
    return f'<g class="army army-{side}">{"".join(svg)}</g>'


def chariot():
    """The chariot seen from behind, with nobody in it."""
    x = W / 2
    g = []
    g.append(f'<path class="pole" d="M{x} 40V70"/>')
    g.append(flag(x, 38, 38, 22, LAAL, "tail"))
    # canopy
    g.append(f'<path fill="{LAAL}" d="M{x-34} 90q4 -22 34 -26q30 4 34 26z"/>')
    g.append(f'<path fill="{WHITE}" d="M{x-38} 89h76v6h-76z"/>')
    g.append("".join(f'<circle cx="{n(x-33+i*11)}" cy="98" r="3.4" fill="{NEEL}"/>' for i in range(7)))
    # posts
    g.append(f'<path fill="{INK}" d="M{x-31} 95h4v44h-4zM{x+27} 95h4v44h-4z"/>')
    # seat back
    g.append(f'<path fill="{NEEL}" d="M{x-34} 128q34 -15 68 0v22h-68z"/>')
    g.append(f'<path fill="none" stroke="{WHITE}" stroke-width="2" d="M{x-28} 132q28 -11 56 0v12h-56z"/>')
    g.append(f'<path fill="{INK}" d="M{x-44} 150h88v5h-88z"/>')
    # wheels, nearly edge on
    for s in (-1, 1):
        wx = x + s * 46
        g.append(f'<ellipse cx="{wx}" cy="146" rx="8" ry="23" fill="{WHITE}" stroke="{INK}" stroke-width="4"/>')
        g.append(f'<path stroke="{INK}" stroke-width="2" d="M{wx} 125v42M{wx-6} 137l12 18M{wx+6} 137l-12 18"/>')
        g.append(f'<ellipse cx="{wx}" cy="146" rx="2.6" ry="5" fill="{INK}"/>')
    return f'<g class="rath">{"".join(g)}</g>'


svg = (
    f'<svg class="field" viewBox="0 30 {W} {H - 30}" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">'
    f'<path fill="{HARA}" d="M-900 {GROUND-1}H1320V{H}H-900z"/>'
    + army("l", [LAAL, INK, WHITE, NEEL]) + army("r", [NEEL, LAAL, WHITE, HARA]) + chariot() + "</svg>"
)

if "--write" in sys.argv:
    path = "web/index.html"
    page = open(path, encoding="utf-8").read()
    page = re.sub(r"(<!-- FIELD -->).*?(<!-- /FIELD -->)", lambda m: m[1] + svg + m[2], page, flags=re.S)
    open(path, "w", encoding="utf-8").write(page)
else:
    print(svg)
