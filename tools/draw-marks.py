"""draw-marks.py: paints the small things at the stops of the river map for halls two to four.

keelroof: an iron fire basket on a block of ice. brightholt: a lantern hung on a branch, cold and lit. silverdeep: a ladder up out of the rock with a torch tied to it.
Writes assets/map/mark-<name>.png (kept out of the game; tools/pack-map.py puts them on the one sheet) and prints where the flame stands on each.
"""

import math, os, json
from PIL import Image, ImageDraw, ImageFilter, ImageChops

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = f'{ROOT}/tools/marks'
os.makedirs(OUT, exist_ok=True)
Z = 4
INK = (44, 20, 50, 255)


class Art:
    def __init__(s, w, h):
        s.w, s.h = w, h
        s.im = Image.new('RGBA', (w * Z, h * Z), (0, 0, 0, 0))

    def mask(s, pts=None, box=None, line=None, wide=0):
        m = Image.new('L', s.im.size, 0)
        d = ImageDraw.Draw(m)
        if pts:
            d.polygon([(x * Z, y * Z) for x, y in pts], fill=255)
        if box:
            d.ellipse([v * Z for v in box], fill=255)
        if line:
            q = [(x * Z, y * Z) for x, y in line]
            d.line(q, fill=255, width=round(wide * Z), joint='curve')
            r = wide * Z / 2
            for x, y in q:
                d.ellipse([x - r, y - r, x + r, y + r], fill=255)
        return m

    def put(s, m, col):
        (
            s.im.paste(Image.new('RGBA', s.im.size, col), (0, 0), m)
            if col[3] == 255
            else s.im.alpha_composite(
                Image.composite(Image.new('RGBA', s.im.size, col), Image.new('RGBA', s.im.size, (0, 0, 0, 0)), m)
            )
        )

    def shape(s, base, light=None, dark=None, ink=3.2, shift=(5, 4), **k):
        """a shape with an ink line round it, lit from the upper left and dark towards the lower right"""
        m = s.mask(**k)
        if ink:
            s.put(m.filter(ImageFilter.MaxFilter(round(ink * Z) | 1)), INK)
        s.put(m, base)
        for col, dx, dy in ((dark, -shift[0], -shift[1]), (light, shift[0] * 0.8, shift[1] * 0.8)):
            if col:
                s.put(ImageChops.subtract(m, ImageChops.offset(m, round(dx * Z), round(dy * Z))), col)

    def done(s, name):
        im = s.im.resize((s.w, s.h), Image.LANCZOS)
        im.save(f'{OUT}/{name}.png')
        return im


def snow(a, x, y, w, h, body=(246, 242, 255, 255), shade=(190, 176, 220, 255)):
    pts = [
        (x + w * math.cos(t) * (1 + 0.07 * math.sin(t * 5)), y + h * math.sin(t) * (1 + 0.1 * math.sin(t * 3 + 1)))
        for t in (i * math.tau / 40 for i in range(40))
    ]
    a.shape(body, dark=shade, ink=2.4, shift=(2, 5), pts=pts)


# an iron basket on three legs, standing on a block of sea ice
a = Art(210, 226)
ice = [(20, 176), (48, 160), (160, 158), (192, 172), (184, 204), (150, 220), (60, 221), (26, 206)]
a.shape((168, 214, 236, 255), dark=(110, 160, 200, 255), light=(232, 248, 255, 255), shift=(4, 8), pts=ice)
a.shape((222, 243, 252, 255), ink=0, pts=[(26, 176), (50, 163), (158, 161), (186, 172), (150, 186), (62, 188)])
for x in (60, 148):
    a.shape(
        (74, 52, 78, 255),
        light=(130, 100, 126, 255),
        ink=2.6,
        shift=(2, 0),
        line=[(x + (105 - x) * 0.3, 118), (x - (105 - x) * 0.16, 178)],
        wide=8,
    )
a.shape((58, 40, 64, 255), light=(120, 92, 118, 255), ink=2.6, shift=(2, 0), line=[(105, 120), (105, 186)], wide=8)
a.shape(
    (78, 54, 80, 255),
    dark=(46, 28, 54, 255),
    light=(140, 108, 130, 255),
    shift=(9, 3),
    pts=[(34, 62), (176, 62), (166, 98), (142, 126), (68, 126), (44, 98)],
)
for x in (62, 84, 105, 126, 148):
    a.shape((38, 22, 46, 255), ink=0, line=[(x, 78), (105 + (x - 105) * 0.72, 116)], wide=6)
a.shape(
    (104, 74, 98, 255),
    light=(196, 158, 160, 255),
    dark=(66, 42, 70, 255),
    ink=3,
    shift=(0, 3),
    pts=[(26, 56), (184, 56), (182, 74), (28, 74)],
)
a.shape((36, 18, 40, 255), ink=0, pts=[(36, 54), (174, 54), (160, 62), (50, 62)])
for x in (44, 74, 105, 136, 166):
    a.shape((232, 190, 120, 255), ink=0, box=[x - 3.4, 61.6, x + 3.4, 68.4])
for q, col in (
    ([(52, 56), (66, 42), (90, 50), (84, 58)], (92, 58, 62, 255)),
    ([(82, 56), (104, 38), (130, 50), (122, 58)], (74, 44, 54, 255)),
    ([(118, 56), (142, 44), (160, 56)], (92, 58, 62, 255)),
):
    a.shape(col, light=(150, 100, 90, 255), ink=2.2, shift=(3, 3), pts=q)
a.done('basket')

# a bent branch with a horn lantern on it, cold and lit
for lit in (0, 1):
    a = Art(170, 246)
    snow(a, 58, 226, 46, 14)
    a.shape(
        (104, 74, 84, 255),
        dark=(66, 42, 62, 255),
        light=(168, 128, 122, 255),
        shift=(4, 0),
        line=[(58, 226), (52, 176), (56, 120), (48, 66), (58, 28)],
        wide=17,
    )
    a.shape(
        (104, 74, 84, 255),
        dark=(66, 42, 62, 255),
        light=(168, 128, 122, 255),
        shift=(1, 3),
        line=[(52, 62), (84, 44), (122, 48)],
        wide=10,
    )
    a.shape((104, 74, 84, 255), ink=2.6, line=[(56, 34), (40, 14)], wide=7)
    a.shape((104, 74, 84, 255), ink=0, line=[(52, 72), (53, 90)], wide=13)
    a.shape((66, 42, 62, 255), ink=0, line=[(55, 150), (57, 168)], wide=3)
    snow(a, 100, 41, 24, 5.4)
    a.shape((58, 38, 60, 255), ink=1.6, line=[(118, 50), (118, 66)], wide=3.4)
    glass, hi, lo = (
        ((255, 214, 116, 255), (255, 248, 206, 255), (246, 158, 66, 255))
        if lit
        else ((128, 146, 178, 255), (178, 196, 218, 255), (90, 100, 138, 255))
    )
    a.shape(glass, light=hi, dark=lo, shift=(9, 5), pts=[(94, 92), (142, 92), (146, 146), (90, 146)])
    if lit:
        a.shape((255, 246, 200, 255), ink=0, pts=[(118, 100), (127, 122), (124, 138), (112, 138), (109, 122)])
    for q in ([(94, 92), (90, 146)], [(142, 92), (146, 146)], [(110, 92), (108, 146)], [(127, 92), (129, 146)]):
        a.shape((70, 46, 66, 255), ink=0, line=q, wide=4.6)
    a.shape(
        (92, 64, 82, 255),
        dark=(56, 34, 58, 255),
        light=(170, 132, 134, 255),
        shift=(5, 2),
        pts=[(118, 64), (150, 92), (86, 92)],
    )
    a.shape(
        (92, 64, 82, 255),
        dark=(56, 34, 58, 255),
        light=(150, 114, 120, 255),
        shift=(0, 3),
        pts=[(86, 146), (150, 146), (146, 157), (90, 157)],
    )
    snow(a, 110, 78, 15, 4.6)
    a.done('lantern-lit' if lit else 'lantern')

# the top of a ladder, coming up out of the rock, with a torch tied to one side
a = Art(196, 236)
rim = [
    (98 + 86 * math.cos(t) * (1 + 0.06 * math.sin(t * 4 + 1)), 198 + 30 * math.sin(t) * (1 + 0.08 * math.sin(t * 3)))
    for t in (i * math.tau / 30 for i in range(30))
]
a.shape((150, 122, 128, 255), dark=(98, 74, 96, 255), light=(214, 186, 176, 255), shift=(4, 7), pts=rim)
a.shape((30, 14, 36, 255), ink=0, box=[34, 180, 162, 216])
for x0, x1 in ((66, 58), (118, 126)):
    a.shape(
        (176, 122, 78, 255),
        dark=(118, 74, 60, 255),
        light=(232, 184, 124, 255),
        shift=(3.4, 0),
        line=[(x0, 206), (x1, 62)],
        wide=12,
    )
for i, y in enumerate((84, 114, 144, 174)):
    k = (206 - y) / 144
    a.shape(
        (196, 142, 90, 255),
        dark=(130, 84, 64, 255),
        light=(240, 200, 142, 255),
        ink=2.8,
        shift=(0, 2.6),
        line=[(66 - 8 * k - 5, y), (118 + 8 * k + 5, y + (2 if i % 2 else -1))],
        wide=8.6,
    )
a.put(a.mask(box=[36, 196, 160, 220]), (30, 14, 36, 255))
front = [p for p in rim if p[1] > 203]
front.sort()
a.shape(
    (168, 138, 140, 255),
    dark=(104, 80, 100, 255),
    light=(222, 196, 184, 255),
    shift=(2, 6),
    pts=front + [(160, 212), (98, 220), (36, 212)],
)
a.shape(
    (122, 80, 62, 255),
    dark=(76, 46, 50, 255),
    light=(188, 136, 96, 255),
    shift=(3, 0),
    line=[(130, 138), (142, 50)],
    wide=9,
)
a.shape(
    (92, 56, 62, 255),
    dark=(54, 28, 46, 255),
    light=(156, 104, 92, 255),
    shift=(5, 2),
    pts=[(128, 30), (160, 32), (154, 62), (134, 60)],
)
for y in (40, 49):
    a.shape((54, 28, 46, 255), ink=0, line=[(131, y), (156, y + 2)], wide=2.6)
for y in (104, 110, 116):
    a.shape((230, 206, 164, 255), ink=1.6, line=[(120, y + 1), (142, y - 1)], wide=3.6)
a.done('ladder')
print(json.dumps(dict(basket=[105, 58], lantern=[118, 120], ladder=[144, 36])))
