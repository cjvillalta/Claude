"""make-route.py: the sailing routes of all four halls. Writes prototype/map/route.json (hall one) and route-<hall>.json for the painters, with a guide picture each, and src/data/route.js for the game.
Map pixels: 1080 wide, 10000 tall, y counted from the top. A route starts at the bottom and runs up through five places of 2000 px each.
Hall one's line is set here by hand. The other three are the story thread's own lines (second, third and fourth-hall.json), because each stop also has a place in that hall's hidden picture.
"""

import json, os, numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H, T = 1080, 10000, 2000
OUT = '/mnt/project-files/prototype/map'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# the middle of the channel: (distance up from the bottom, x)
C = [
    (-300, 400),
    (0, 415),
    (200, 440),
    (480, 560),
    (780, 610),
    (1080, 500),
    (1400, 440),
    (1740, 560),
    (2000, 640),
    (2240, 760),
    (2500, 730),
    (2750, 500),
    (3000, 320),
    (3250, 330),
    (3500, 550),
    (3760, 740),
    (4000, 710),
    (4250, 520),
    (4500, 335),
    (4750, 310),
    (5000, 480),
    (5250, 700),
    (5500, 770),
    (5760, 640),
    (6000, 460),
    (6220, 335),
    (6450, 360),
    (6680, 560),
    (6900, 735),
    (7130, 750),
    (7360, 580),
    (7580, 405),
    (7790, 380),
    (8000, 500),
    (8240, 690),
    (8480, 755),
    (8720, 630),
    (8950, 430),
    (9170, 370),
    (9380, 460),
    (9560, 540),
    (9800, 540),
    (10300, 540),
]
WIDE = [
    (-300, 520),
    (0, 520),
    (900, 470),
    (1500, 420),
    (1950, 320),
    (2300, 300),
    (4000, 290),
    (5000, 270),
    (6000, 250),
    (6500, 215),
    (7700, 215),
    (8100, 250),
    (9200, 260),
    (9430, 420),
    (9560, 430),
    (9680, 250),
    (9800, 170),
    (10300, 150),
]
ends = [(170, 1770), (2170, 3770), (4170, 5770), (6170, 7770), (8150, 9470)]
MARKS = [
    dict(
        stop=10,
        id='ogmund',
        x=250,
        y=H - 1790,
        w=430,
        h=380,
        what='a longship locked in the ice, mast bare. It disappears from the map when it is won, so keep the ice under it plain',
    ),
    dict(stop=20, id='geri', x=290, y=H - 3700, w=420, h=380, what='a crag with a wolf den, two eyes in the dark'),
    dict(
        stop=30,
        id='barrowking',
        x=225,
        y=H - 5560,
        w=390,
        h=350,
        what='the great barrow, stone door ajar, cold blue light inside',
    ),
    dict(
        stop=40,
        id='mist',
        x=805,
        y=H - 7640,
        w=410,
        h=390,
        what='a black cliff with a tall spear standing upright on top, warm mist pouring off it',
    ),
    dict(
        stop=50,
        id='fenrir',
        x=540,
        y=H - 9540,
        w=760,
        h=430,
        what='a dark hall inside a ring of tall pale stones like teeth; the river runs out from under it',
    ),
]
# their own house, below the first stop. Last in the list, because the others are counted by boss
VAKA = dict(stop=0, id='vaka', x=778, y=H + 215, w=604, h=392)
HALLS = [('fellsend', None), ('keelroof', 'second'), ('brightholt', 'third'), ('silverdeep', 'fourth')]


def curve(P, u):
    P = np.array(P, float)
    x, y = P[:, 0], P[:, 1]
    h = np.diff(x)
    d = np.diff(y) / h
    m = np.zeros_like(y)
    m[1:-1] = (d[:-1] * h[1:] + d[1:] * h[:-1]) / (h[:-1] + h[1:])
    m[0], m[-1] = d[0], d[-1]
    i = np.clip(np.searchsorted(x, u) - 1, 0, len(h) - 1)
    t = (u - x[i]) / h[i]
    return (
        (2 * t**3 - 3 * t**2 + 1) * y[i]
        + (t**3 - 2 * t**2 + t) * h[i] * m[i]
        + (-2 * t**3 + 3 * t**2) * y[i + 1]
        + (t**3 - t**2) * h[i] * m[i + 1]
    )


def make(hall, book):
    """u: distance up from the bottom of the painting. s: distance sailed"""
    first = book is None
    story = None if first else json.load(open(f'/mnt/project-files/story/{book}-hall.json'))
    ease = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
    if first:
        places = ['shore', 'birch', 'barrows', 'river', 'hall']
        u = np.arange(-300, 10001, 4.0)
        x = curve(C, u)
        w = curve(WIDE, u)
    else:
        places = [p['realm'] for p in story['hall']['places']]
        L = np.array(story['route']['line'], float)
        lu, lx, lw = H - L[:, 1] * H / 5400, L[:, 0] * W / 390, L[:, 2] * W / 390
        u = np.arange(-1100, 9880, 4.0)
        x = np.interp(u, lu, lx)
        w = np.interp(u, lu, lw)
        k = np.ones(9) / 9
        x[4:-4] = np.convolve(x, k, 'valid')
        w = np.maximum(w * 0.94, 150)
    s = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(u)))]
    at = lambda uu: float(np.interp(uu, u, s))
    pos = lambda ss: (float(np.interp(ss, s, x)), H - float(np.interp(ss, s, u)))
    slope = np.gradient(x, u)
    half = w / 2 * np.sqrt(1 + slope**2) ** 0.55
    left, right = x - half, x + half
    wob = lambda seed, amp: amp * (
        np.sin(u / 61 + seed) + 0.6 * np.sin(u / 37 + seed * 2.3) + 0.4 * np.sin(u / 23 + seed * 4.1)
    )
    if first:
        k = ease(1250, 1960, u)
        left = left * k + (-40) * (1 - k)
        left = left + wob(1.3, 7) * k
        right = (
            right + wob(4.2, 7) + 34 * np.sin(u / 150 + 0.8) * (1 - ease(1500, 1950, u))
        )  # at the shore the sea is open to the left, and closes to a river mouth
    else:
        left, right = left + wob(1.3, 7), right + wob(4.2, 7)

    def dry(X, Y, side):
        """the nearest place beside a stop where a cairn stands clear of the water, on the side with more land if it can"""
        best = None
        for sd in (side, -side):
            for dy in (6, -34, 46, -74, 86, -110):
                ys = np.arange(Y + dy - 34, Y + dy + 35, 8)
                edge = (
                    float(np.max(np.interp(H - ys, u, right))) if sd > 0 else float(np.min(np.interp(H - ys, u, left)))
                )
                cx = edge + sd * 50
                if not 60 < cx < W - 60:
                    continue
                cost = (
                    abs(cx - X)
                    + abs(dy) * 0.8
                    + (90 if sd != side else 0)
                    + sum(max(0, 150 - float(np.hypot(cx - c[0], Y + dy - c[1]))) * 5 for c in cairns[-3:])
                )
                if best is None or cost < best[0]:
                    best = (cost, [round(cx), round(Y + dy), sd])
        return best[1]

    def spots(Y, near):
        """where a landmark could stand near a boss: clear of the river and of the cairns, as big as there is room for"""
        out = [(-9999, W / 2, Y - 60, 260, 230)]
        for y in range(int(Y - 330), int(Y + 90), 20):
            for w in range(430, 230, -20):
                h = w * 0.9
                ys = np.arange(y - h, y + 1, 12)
                l, r = float(np.min(bend(ys, left))), float(np.max(bend(ys, right)))
                for x in ((r + 14 + w / 2, W - w * 0.4) if r + 14 + w * 0.9 <= W else ()) + (
                    (l - 14 - w / 2, w * 0.4) if l - 14 - w * 0.9 >= 0 else ()
                ):
                    if any(abs(c[0] - x) < w / 2 + 50 and y - h - 20 < c[1] < y + 100 for c in near):
                        continue
                    out.append((w - 0.4 * abs(y - (Y - 60)), x, y, w, h))
        return out

    where = (
        [at(a) + (at(b) - at(a)) * i / 9 for a, b in ends for i in range(10)]
        if first
        else [at(H - q['y'] * H / 5400) for q in story['route']['stops'][1:]]
    )
    stops, cairns = [], []
    for n, q in enumerate(where):
        X, Y = pos(q)
        stops.append([round(X), round(Y), round(q, 1)])
        U = H - Y
        l, r = float(np.interp(U, u, left)), float(np.interp(U, u, right))
        side = 1 if (first and (n < 10 or n == 49) or l < W - r) else -1
        cairns.append([round((r + 66) if side > 0 else (l - 66)), round(Y + 6), side] if first else dry(X, Y, side))
    bend = lambda y, a: np.interp(H - np.asarray(y, float), u, a)
    lie = at(-120 if first else 148)  # at home the boat lies beside the jetty at Vaka
    home = [round(v, 1) for v in (*pos(lie), lie)]
    if first:
        marks = MARKS
    else:
        marks = []
        for p, q in enumerate(story['hall']['places']):
            n = p * 10 + 9
            Y = stops[n][1]
            best = (0, W / 2, Y - 60, 700, 420) if p == 4 else max(spots(Y, [c for c in cairns if abs(c[1] - Y) < 700]))
            marks.append(
                dict(
                    stop=n + 1,
                    id=q['boss'],
                    x=round(best[1]),
                    y=round(best[2]),
                    w=round(best[3]),
                    h=round(best[4]),
                    what=story['route']['stops'][n + 1]['shows'],
                )
            )
    step = lambda n: slice(None, None, n)
    water = [[round(H - b), round(l), round(r)] for b, l, r in zip(u[step(10)], left[step(10)], right[step(10)])]
    note = (
        'y is counted from the top of the whole 1080 by 10000 painting. '
        + ', '.join(f'{p}.webp is y {H - (i + 1) * T} to {H - i * T}' for i, p in enumerate(places))
        + '. Landmark x, y is the middle of its foot.'
    )
    route = dict(
        size=[W, H],
        tile=T,
        places=places,
        note=note,
        path=[[round(a), round(H - b)] for a, b in zip(x[step(6)], u[step(6)])],
        water=water,
        stops=[q[:2] for q in stops],
        cairns=cairns,
        landmarks=marks,
    )
    json.dump(route, open(f'{OUT}/route{"" if first else "-" + hall}.json', 'w'), indent=None, separators=(',', ':'))
    guide(hall, first, places, u, x, left, right, stops, cairns, marks)
    i = np.arange(0, len(u), 5)
    return dict(
        tiles=[*reversed(places), 'mouth' if first else f'mouth-{hall}'],
        over='over' if first else f'over-{hall}',
        home=home,
        path=[[round(float(x[j]), 1), round(H - float(u[j]), 1), round(float(s[j]), 1)] for j in i],
        water=water,
        stops=stops,
        cairns=cairns,
        marks=[{k: m[k] for k in ('stop', 'id', 'x', 'y', 'w', 'h')} for m in marks] + ([VAKA] if first else []),
    )


def guide(hall, first, places, u, x, left, right, stops, cairns, marks):
    """half size, for whoever paints a stretch or a landmark"""
    Z = 0.5
    tint = [(196, 206, 214), (212, 210, 206), (204, 196, 200), (196, 204, 190), (200, 176, 178)]
    img = Image.new('RGB', (int(W * Z), int(H * Z)))
    d = ImageDraw.Draw(img)
    font = ImageFont.load_default(size=15)
    small = ImageFont.load_default(size=12)
    for p in range(5):
        d.rectangle([0, (H - (p + 1) * T) * Z, W, (H - p * T) * Z], fill=tint[p])
    pts = lambda a, b: [(float(q) * Z, float(r) * Z) for q, r in zip(a, b)]
    d.polygon(pts(left, H - u) + pts(right, H - u)[::-1], fill=(70, 120, 150))
    d.line(pts(x, H - u), fill=(190, 225, 235), width=2)
    for m in marks:
        a, b = (m['x'] - m['w'] / 2) * Z, (m['y'] - m['h']) * Z
        d.rectangle([a, b, a + m['w'] * Z, m['y'] * Z], outline=(190, 40, 40), width=2)
        d.text((a + 6, max(2, b + 4)), m['id'] + ' landmark', fill=(190, 40, 40), font=small)
    for n, (q, c) in enumerate(zip(stops, cairns), 1):
        r = 7
        d.ellipse(
            [q[0] * Z - r, q[1] * Z - r, q[0] * Z + r, q[1] * Z + r],
            fill=(200, 30, 30) if n % 10 == 0 else (250, 250, 250),
        )
        r = 9
        d.ellipse([c[0] * Z - r, c[1] * Z - r, c[0] * Z + r, c[1] * Z + r], outline=(50, 50, 50), width=2)
        d.text((c[0] * Z - 6, c[1] * Z + 10), str(n), fill=(20, 20, 30), font=small)
    for p in range(5):
        Y = (H - (p + 1) * T) * Z
        d.line([0, Y, W, Y], fill=(0, 0, 0))
        d.text((6, Y + 4), f'{places[p]}.webp   y {H - (p + 1) * T} to {H - p * T}', fill=(0, 0, 0), font=font)
    img.save(f'{OUT}/route-guide{"" if first else "-" + hall}.png')


if __name__ == '__main__':
    R = {h: make(h, b) for h, b in HALLS}
    f = f'{ROOT}/src/data/route.js'
    open(f, 'w').write(
        '/* route.js: written by tools/make-route.py. The four rivers in map pixels: 1080 wide, 10000 tall, y from the top.\n   tiles: the painted stretches from the top down. home: where the boat waits before the first stop. path: x, y, distance sailed. water: y, left bank, right bank. stops: x, y, distance sailed. cairns: x, y, side of the river. */\nLF.routes = {\n'
        + ',\n'.join(f'  {h}: ' + json.dumps(r, separators=(',', ':')) for h, r in R.items())
        + '\n};\n'
    )
    print(
        {
            h: (len(r['path']), len(r['stops']), [m['id'] for m in r['marks']], round(r['path'][-1][2]))
            for h, r in R.items()
        },
        os.path.getsize(f) // 1024,
        'KB',
    )
