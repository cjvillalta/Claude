"""draw-map.py [hall] [stretches]: draws a hall's river map out of the painted places, so the map and the fights look like one country.

The course comes from prototype/map/route.json (hall one) and route-<hall>.json. Snow, ice and water are drawn here; trees, wrecks, rocks and the rest are the painters' own roadside pieces, set along the banks away from cairns, names and landmarks.
A place that isn't painted yet borrows another's pieces, dyed the same way as in the game (src/data/looks.js).
Writes assets/map/<stretch>.webp, 1620 by 3000 for 1080 by 2000 map pixels. A stretch the art thread has painted itself (art/map/<stretch>.webp) always wins: tools/pack-map.py puts it on top.
"""

import json, os, subprocess, sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
K = 1.5
W, H, T = 1080, 10000, 2000
LAST = 5
MOUTH = 1000
OVER = 1000  # the mouth is what lies below the first cairn, half a stretch tall
HALL = sys.argv[1] if len(sys.argv) > 1 else 'fellsend'
FIRST = HALL == 'fellsend'
R = json.load(open(f'/mnt/project-files/prototype/map/route{"" if FIRST else "-" + HALL}.json'))
MOUTHS, OVERS = ('mouth', 'over') if FIRST else (f'mouth-{HALL}', f'over-{HALL}')
PLACES = [*reversed(R['places']), MOUTHS]
s = open(f'{ROOT}/src/data/places.js').read()
P = json.loads(s[s.index('{', s.index('LF.places')) : s.rindex('}') + 1])
rgb = lambda h: np.array([int(h[i : i + 2], 16) for i in (1, 3, 5)], np.float32)
# light snow, snow in shade, ice at the edge, water at the edge, deep water, light from the upper left, dusk at the lower right
LOOK = dict(
    shore=('#f3f6fb', '#c3cfe6', '#dff4f8', '#4fa3b4', '#23657f', '#fff4e4', '#c9cdf2'),
    birch=('#f8ecf0', '#d9c1dc', '#eef4fa', '#5a9fb4', '#2b6684', '#ffeedd', '#d8c2ee'),
    barrows=('#ece4f2', '#bba9d2', '#e4ecf8', '#6c98b8', '#33608a', '#fdeaf0', '#c4b4ea'),
    river=('#d5dfe0', '#9db1b8', '#cfe6e2', '#64aaa4', '#2c6a74', '#f6f4e4', '#aebfd8'),
    hall=('#f2dcd2', '#cba4a8', '#f4e4e2', '#7ba0a8', '#40667c', '#ffe6cc', '#cfa6c4'),
)
LOOK |= dict(
    landfast=('#eef7fb', '#b4d4e8', '#e4f8fc', '#4a9cb8', '#1c5876', '#fff2e0', '#b9cdf0'),
    waves=('#dff2ec', '#94cfc4', '#e0fbf2', '#3fa294', '#145a5c', '#f4fbe8', '#a4c8dc'),
    seafloor=('#d8d4bc', '#9c9a80', '#d4dcc4', '#5c9484', '#26584e', '#f4ecc8', '#a8b4b4'),
    queue=('#d9e4e6', '#9cb2bc', '#d8ecee', '#5c94a4', '#28586c', '#eef4f0', '#a4b4cc'),
    keelroof=('#cfe2e6', '#8cb4c4', '#d4f0f0', '#3f9498', '#144c5c', '#e8f4e4', '#94b0d0'),
    eaves=('#e6e2ec', '#a8a0bc', '#dcdce8', '#5c7c98', '#2a4460', '#fbe8dc', '#a89cc8'),
    lanterns=('#ccd8e4', '#8098b4', '#c8dce8', '#4c7c98', '#1e4460', '#ffe8c4', '#8494bc'),
    hush=('#f2f4fa', '#c0c8dc', '#e8eef8', '#7c98b8', '#44607f', '#f8f4f4', '#b4bcdc'),
    moonroad=('#c8d0ec', '#7c88bc', '#ccd8f4', '#5474ac', '#243c70', '#eef0ff', '#7c84c0'),
    brightholt=('#e8dcc0', '#b0a07c', '#e4e4d0', '#64907c', '#2c5448', '#fff0c4', '#a89c90'),
    tollgate=('#c4ac98', '#84685a', '#c8b8a8', '#5c8088', '#28444e', '#ffe4c0', '#806478'),
    forges=('#8c98b0', '#505c74', '#94a4bc', '#44708c', '#1a3450', '#d4dcf4', '#585c84'),
    scales=('#a8b4c4', '#647488', '#b4c8d8', '#4c84a0', '#1c4460', '#e4ecf8', '#606c94'),
    windings=('#d8a868', '#905c34', '#dcb888', '#508488', '#204850', '#ffe0a0', '#84503c'),
    silverdeep=('#e8c474', '#a47830', '#ecd8a0', '#4c8c94', '#1c4c5c', '#fff0b8', '#946838'),
)
LOOK[MOUTHS] = LOOK[R['places'][0]]
LOOK[OVERS] = LOOK[R['places'][4]]
idx = lambda name: (
    -1 if name == OVERS else PLACES.index(name)
)  # what lies over the last hall is above the top of the map
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def noise(h, w, cell, seed, y0=0):
    """soft random hills; rows follow the whole map so stretches meet without a seam"""
    rng = np.random.default_rng(seed)
    gh, gw = int((H + T) * K / cell) + 4, int(w / cell) + 4
    g = rng.random((gh, gw)).astype(np.float32)
    y = (np.arange(h) + y0) / cell
    x = np.arange(w) / cell
    yi, xi = np.floor(y).astype(int), x.astype(int)
    fy, fx = (y - yi)[:, None], (x - xi)[None]
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    a = g[yi][:, xi]
    b = g[yi][:, xi + 1]
    c = g[yi + 1][:, xi]
    d = g[yi + 1][:, xi + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


wy, wl, wr = (
    np.array(v, np.float64)[::-1]
    for v in (zip([11600, -40, 700], [11050, -40, 640], [10650, -40, 578], *R['water']) if FIRST else zip(*R['water']))
)


SPRING = (
    345 if FIRST else R['stops'][49][1] - 90
)  # the river comes out from under the hall at Fellsend, which stands over it on posts


def banks(y):
    L, Q = np.interp(y, wy, wl), np.interp(y, wy, wr)
    k = np.clip((np.asarray(y, float) - SPRING) / 60, 0, 1)
    k = np.sqrt(1 - (1 - k) ** 2)
    m = (L + Q) / 2
    h = (Q - L) / 2
    dry = np.asarray(y) < SPRING
    return np.where(dry, m + 90, m - h * k), np.where(dry, m - 90, m + h * k)


def inland(y0, w, h):
    """how far every spot of a stretch is from the nearest bank: more than 0 in the water, less on land. Measured straight across, so a sharp bend has no steps in it"""
    pad = 170
    ys = np.arange(y0 - pad, y0 + h / K + pad + 8, 8.0)
    L, Q = banks(ys)
    ok = Q > L
    q = np.r_[np.c_[L, ys][ok], np.c_[Q, ys][ok][::-1]]
    m = np.zeros((h + int(2 * pad * K), w + int(2 * pad * K)), np.uint8)
    far = lambda a: cv2.distanceTransform(a, cv2.DIST_L2, cv2.DIST_MASK_PRECISE)
    if len(q) > 2:
        cv2.fillPoly(m, [np.round((q - [-pad, y0 - pad]) * K * 16).astype(np.int32)], 255, shift=4)
    d = cv2.GaussianBlur(far(m) - far(255 - m), (0, 0), 7) / K
    p = int(pad * K)
    return d[p : p + h, p : p + w]


def dyed(im, d):
    """the same dye as src/view/looks.js, worked out here"""
    if not d:
        return im
    A = np.asarray(im.convert('RGBA'), np.float32) / 255
    c, a = A[..., :3], A[..., 3:]
    W3 = np.array([0.3, 0.59, 0.11], np.float32)
    lum = lambda v: (v @ W3)[..., None]

    def give(col, L):  # this colour with that brightness
        v = col + (L - lum(col))
        l = lum(v)
        lo, hi = v.min(-1, keepdims=True), v.max(-1, keepdims=True)
        v = np.where(lo < 0, l + (v - l) * l / np.maximum(l - lo, 1e-6), v)
        return np.where(hi > 1, l + (v - l) * (1 - l) / np.maximum(hi - l, 1e-6), v)

    if d.get('sat'):
        c = c + (lum(c) - c) * d['sat']
    if d.get('hue'):
        c = c + (give(np.broadcast_to(rgb(d['hue']) / 255, c.shape), lum(c)) - c) * d.get('by', 0.7)
    if d.get('mul'):
        c = c * (rgb(d['mul']) / 255)
    if d.get('add'):
        c = c + rgb(d['add']) / 255
    return Image.fromarray((np.concatenate([np.clip(c, 0, 1), a], -1) * 255 + 0.5).astype(np.uint8), 'RGBA')


LEND = json.loads(
    subprocess.run(
        [
            'node',
            '-e',
            "globalThis.LF={};require(process.argv[1]);console.log(JSON.stringify(LF.looks.places))",
            f'{ROOT}/src/data/looks.js',
        ],
        capture_output=True,
        text=True,
        check=True,
    ).stdout
)
lent = lambda realm: None if realm in P else LEND[realm]


def picture(realm, kind):
    q = lent(realm)
    return dyed(
        Image.open(f'{ROOT}/assets/places/{q["as"] if q else realm}-{kind}.webp').convert('RGBA'), q and q.get(kind)
    )


def cut(realm, name):
    src = P[(lent(realm) or {}).get('as', realm)]
    b = src['parts'][name]
    if realm not in sheets:
        sheets[realm] = picture(realm, 'pieces')
    return sheets[realm].crop((b[0], b[1], b[0] + b[2], b[1] + b[3])), src['high'][name]


sheets = {}
UNIT = 66  # map pixels for the height of a person
# what stands along the river: (sheet, piece, how often, how much bigger than in the fight, how far from the water at least)
SET = dict(
    shore=[
        ('shore', 'wreck', 2, 1.15, 90),
        ('shore', 'rack', 3, 1.35, 60),
        ('shore', 'hull', 3, 1.5, 60),
        ('shore', 'posts', 4, 1.2, 14),
        ('shore', 'anchor', 2, 1.15, 40),
        ('shore', 'rock2', 8, 1.35, 20),
        ('shore', 'rock1', 10, 1.5, 10),
        ('shore', 'rock0', 12, 1.6, 10),
        ('shore', 'rock3', 10, 1.6, 10),
        ('shore', 'reed', 14, 1.25, 4),
        ('birch', 'pine1', 7, 1.0, 120),
    ],
    birch=[
        ('birch', 'tree0', 15, 0.86, 34),
        ('birch', 'tree1', 14, 0.86, 34),
        ('birch', 'tree2', 14, 0.86, 34),
        ('birch', 'tree3', 14, 0.9, 24),
        ('birch', 'pine0', 12, 0.95, 50),
        ('birch', 'pine1', 12, 1.0, 50),
        ('birch', 'bush', 12, 1.15, 8),
        ('birch', 'rock0', 9, 1.5, 6),
        ('birch', 'rock1', 10, 1.5, 6),
        ('birch', 'stump', 7, 1.3, 14),
        ('birch', 'log', 5, 1.4, 14),
        ('birch', 'leaves', 12, 1.6, 8),
    ],
    barrows=[
        ('barrows', 'mound', 13, 1.15, 40),
        ('barrows', 'stone0', 8, 1.15, 10),
        ('barrows', 'stone1', 8, 1.15, 10),
        ('barrows', 'stone2', 7, 1.1, 14),
        ('barrows', 'picture', 3, 1.2, 20),
        ('barrows', 'grave', 8, 1.2, 10),
        ('barrows', 'spears', 5, 1.15, 14),
        ('barrows', 'helm', 3, 1.3, 10),
        ('barrows', 'tree0', 7, 0.84, 40),
        ('barrows', 'tree1', 8, 0.9, 30),
        ('barrows', 'tuft', 14, 1.5, 6),
        ('barrows', 'rock0', 8, 1.5, 6),
        ('barrows', 'rock1', 7, 1.4, 6),
    ],
    river=[
        ('river', 'cliff0', 9, 0.92, 8),
        ('river', 'cliff1', 9, 0.92, 8),
        ('river', 'cliff2', 8, 0.86, 8),
        ('river', 'crag0', 11, 1.1, 4),
        ('river', 'crag1', 11, 1.15, 4),
        ('river', 'ice2', 4, 1.0, 6),
        ('river', 'spire', 7, 1.2, 6),
        ('river', 'prow', 1, 1.0, 20),
        ('river', 'bell', 2, 1.15, 14),
        ('river', 'rock0', 12, 1.6, 4),
        ('river', 'reed', 8, 1.2, 4),
    ],
    hall=[
        ('hall', 'tooth0', 10, 0.9, 16),
        ('hall', 'tooth1', 11, 0.95, 16),
        ('hall', 'tooth2', 11, 1.1, 10),
        ('hall', 'house', 4, 1.05, 40),
        ('hall', 'post', 6, 1.1, 10),
        ('hall', 'banner', 4, 1.0, 14),
        ('hall', 'fence', 6, 1.2, 14),
        ('hall', 'bench', 3, 1.3, 14),
        ('hall', 'moss', 1, 1.5, 8),
        ('hall', 'rock0', 9, 1.6, 6),
        ('hall', 'rock1', 8, 1.4, 6),
    ],
)


def auto(realm):
    """what stands along the road of a place also stands along its river"""
    q = lent(realm)
    side = q['side'] if q else P[realm]['side']
    high = P[q['as'] if q else realm]['high']
    every = sum(v[1] for v in side)
    return [
        (
            realm,
            n,
            max(1, round(many / every * 105)),
            0.9 if high[n] > 1.8 else 1.1 if high[n] > 0.9 else 1.4,
            34 if high[n] > 1.8 else 14 if high[n] > 0.6 else 6,
        )
        for n, many, _ in side
    ]


for r in R['places']:
    if r not in SET:
        SET[r] = auto(r)
SET[OVERS] = []
SET[MOUTHS] = [
    (a, b, max(1, n * 2 // 3), z, off) for a, b, n, z, off in SET[R['places'][0]] if b not in ('wreck', 'rack')
]
# small things lying about: how many, their colours
DOTS = dict(
    birch=(900, [(226, 132, 52, 230), (240, 176, 80, 230), (190, 84, 50, 220)]),
    barrows=(120, [(226, 132, 52, 230), (240, 176, 80, 230), (190, 84, 50, 220)]),
    eaves=(700, [(150, 62, 44, 230), (112, 44, 40, 230), (186, 92, 58, 220)]),
    seafloor=(420, [(236, 232, 214, 230), (120, 124, 100, 230), (208, 150, 132, 220)]),
    forges=(420, [(44, 50, 70, 230), (70, 78, 100, 230), (186, 92, 60, 220)]),
    windings=(360, [(248, 206, 98, 235), (150, 92, 44, 230), (252, 230, 150, 230)]),
    silverdeep=(1700, [(250, 206, 84, 240), (214, 150, 44, 240), (255, 236, 160, 235)]),
)


def land(name):
    """snow, ice edge and water of one stretch"""
    i = idx(name)
    y0 = i * T
    w, h = int(W * K), int(T * K)
    lo, hi, ice, edge, deep = map(rgb, LOOK[name][:5])
    up = LOOK[PLACES[min(LAST, i + 1)]]
    Y = y0 + (np.arange(h) + 0.5) / K
    X = (np.arange(w) + 0.5) / K
    L, Q = banks(Y)
    sl, sq = (np.clip(np.gradient(v, Y), -4, 4) for v in (L, Q))
    wob = (noise(h, w, 58, 5, y0 * K) - 0.5) * 20 + (noise(h, w, 23, 6, y0 * K) - 0.5) * 9
    d = (
        np.minimum(
            (X[None] - L[:, None]) / np.sqrt(1 + sl[:, None] ** 2),
            (Q[:, None] - X[None]) / np.sqrt(1 + sq[:, None] ** 2),
        )
        if FIRST
        else inland(y0, w, h)
    ).astype(np.float32) + wob
    # the colours of one stretch run into the next over its last 260 pixels
    mix = (
        smooth(T - 260, T, np.arange(h) / K)[:, None, None].astype(np.float32) * 0.5
        if i < LAST
        else np.zeros((h, 1, 1), np.float32)
    )
    mix2 = (
        (smooth(260, 0, np.arange(h) / K)[:, None, None].astype(np.float32) * 0.5)
        if i
        else np.zeros((h, 1, 1), np.float32)
    )
    dn, un = LOOK[PLACES[min(LAST, i + 1)]], LOOK[PLACES[max(0, i - 1)]]
    c = lambda k: rgb(LOOK[name][k]) * (1 - mix - mix2) + rgb(dn[k]) * mix + rgb(un[k]) * mix2
    hill = noise(h, w, 170, 1, y0 * K) * 0.62 + noise(h, w, 74, 2, y0 * K) * 0.28 + noise(h, w, 31, 3, y0 * K) * 0.1
    gy, gx = np.gradient(hill)
    light = np.clip((gx + gy) * 95, -1, 1)[..., None]
    snow = c(0) * (1 - 0.36 * hill[..., None]) + c(1) * (0.36 * hill[..., None])
    snow = snow + np.where(light > 0, (c(1) - snow) * light * 0.85, (255 - snow) * -light * 0.7)
    wet = smooth(0, 105, d)[..., None]
    flow = noise(h, w, 64, 12, y0 * K)[..., None]
    water = c(3) * (1 - wet) + c(4) * wet
    water = water * (0.94 + 0.12 * flow)
    water = water * (1 - 0.3 * smooth(20, 0, d)[..., None] * smooth(-3, 2, d)[..., None])
    out = snow
    near = smooth(-58, -18, d)[..., None]
    out = out + (c(1) * 0.97 - out) * near * 0.5
    rim = (smooth(-21, -17, d) * smooth(2, -2, d))[..., None]
    icec = c(2) * (0.95 + 0.08 * noise(h, w, 15, 14, y0 * K)[..., None])
    out = out * (1 - rim) + icec * rim
    line = np.exp(-(((d + 19) / 2.1) ** 2))[..., None]
    out = out + (c(1) * 0.8 - out) * line * 0.75
    k = smooth(-1.2, 1.2, d)[..., None]
    out = out * (1 - k) + water * k
    line = np.exp(-(((d - 1.5) / 2.3) ** 2))[..., None]
    out = out + (c(4) * 0.62 - out) * line * 0.8
    foam = np.exp(-(((d - 11 - 3 * flow[..., 0] * 3) / 1.5) ** 2))[..., None]
    out = out + (rgb('#e8fbff') - out) * foam * 0.5
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGB').convert('RGBA'), d


def strokes(im, d, name, rng):
    """lines of light on the water, floes at the shore, fallen leaves among the birches"""
    i = idx(name)
    y0 = i * T
    o = Image.new('RGBA', im.size, (0, 0, 0, 0))
    g = ImageDraw.Draw(o)
    h, w = d.shape
    shade = tuple(int(v * 0.9) for v in rgb(LOOK[name][1]))
    for _ in range(190):  # small drifts the wind has made
        x, y = rng.integers(0, w), rng.integers(0, h)
        n = rng.uniform(16, 58)
        if d[y, x] > -34 - n:
            continue
        up = rng.uniform(0.1, 0.26)
        q = [(x - n + 2 * n * t, y - np.sin(t * np.pi) * n * up + n * 0.1 * t) for t in np.linspace(0, 1, 12)]
        g.line([(a, b + 3) for a, b in q], fill=shade + (95,), width=4, joint='curve')
        g.line(q, fill=(255, 255, 255, 190), width=3, joint='curve')
    for _ in range(90):
        x, y = rng.integers(0, w), rng.integers(0, h)
        r = rng.uniform(1.4, 3)
        if d[y, x] < -30:
            g.ellipse((x - r, y - r * 0.6, x + r, y + r * 0.6), fill=shade + (200,))
    for _ in range(420 if name in ('shore', 'mouth') and FIRST else 240):
        x, y = rng.integers(0, w), rng.integers(0, h)
        if d[y, x] < 24:
            continue
        n = rng.uniform(9, 30)
        a = int(rng.uniform(40, 105))
        L = [(x - n + 2 * n * t, y - np.sin(t * np.pi) * n * 0.22) for t in np.linspace(0, 1, 9)]
        g.line(L, fill=(226, 248, 252, a), width=int(rng.uniform(2, 4)), joint='curve')
    if FIRST and name in ('shore', 'mouth'):
        path = np.array(R['path'], float)
        for _ in range(64):
            x, y = rng.uniform(0, 900), rng.uniform(170, 1950)
            X, Y = x, y0 + y
            if Y < 8330 and rng.random() < 0.8:
                continue
            px = float(np.interp(-Y, -path[:, 1], path[:, 0]))
            j = int(np.clip(y * K, 0, h - 1))
            q = int(np.clip(x * K, 0, w - 1))
            r = rng.uniform(10, 34)
            if d[j, q] < r + 16 or abs(X - px) < 105 + r:
                continue
            n = rng.integers(6, 9)
            a0 = rng.uniform(0, 6.28)
            pts = [
                (np.cos(a0 + t) * r * rng.uniform(0.8, 1.15), np.sin(a0 + t) * r * 0.56 * rng.uniform(0.8, 1.15))
                for t in np.linspace(0, 2 * np.pi, n, endpoint=False)
            ]
            at = lambda dy: [((x + a) * K, (y + b + dy) * K) for a, b in pts]
            g.polygon(at(9), fill=(24, 74, 100, 120))
            g.polygon(at(5), fill=(120, 178, 200, 255))
            g.polygon(at(0), fill=(241, 249, 252, 255))
            g.line(at(0) + at(0)[:1], fill=(196, 224, 236, 255), width=2)
    if (
        name in ('waves', OVERS) and HALL == 'keelroof'
    ):  # a storm that stopped: crests standing in rows, each with its foam
        for _ in range(120):
            x, y = rng.integers(0, w), rng.integers(0, h)
            n = rng.uniform(46, 120)
            if any(
                d[int(np.clip(y + b, 0, h - 1)), int(np.clip(x + a, 0, w - 1))] > -30
                for a in (-n, 0, n)
                for b in (-n * 0.5, 0)
            ):
                continue
            top = [
                (x - n + 2 * n * t, y - np.sin(t * np.pi) ** 0.8 * n * 0.46 - n * 0.22 * t)
                for t in np.linspace(0, 1, 16)
            ]
            low = [(x - n + 2 * n * t, y - np.sin(t * np.pi) * n * 0.13) for t in np.linspace(1, 0, 16)]
            g.polygon(top + low, fill=(66, 158, 150, 190))
            g.line(
                [(a, b + n * 0.09) for a, b in top], fill=(176, 236, 220, 170), width=int(n * 0.07) + 1, joint='curve'
            )
            g.line(top, fill=(250, 255, 253, 250), width=int(n * 0.1) + 2, joint='curve')
    if name == 'seafloor':  # ripples the water left in the sand
        for _ in range(520):
            x, y = rng.integers(0, w), rng.integers(0, h)
            n = rng.uniform(20, 60)
            if d[y, x] < -26 - n * 0.4:
                g.line(
                    [(x - n + 2 * n * t, y + np.sin(t * 9) * 3) for t in np.linspace(0, 1, 14)],
                    fill=(126, 122, 98, 120),
                    width=3,
                    joint='curve',
                )
    if name in DOTS:
        many, cols = DOTS[name]
        for _ in range(many):
            x, y = rng.integers(0, w), rng.integers(0, h)
            r = rng.uniform(1.6, 3.6)
            if name in ('birch', 'barrows') or d[y, x] < -14:
                g.ellipse((x - r, y - r * 0.6, x + r, y + r * 0.6), fill=cols[rng.integers(3)])
    im.alpha_composite(o)


def shadow(im, scale=0.34, lean=0.85):
    a = im.getchannel('A')
    h = max(2, int(a.height * scale))
    a = a.resize((a.width, h))
    sk = int(h * lean) + 4
    m = Image.new('L', (a.width + sk + 16, h + 16), 0)
    m.paste(a, (8, 8))
    m = m.transform(m.size, Image.AFFINE, (1, lean, -lean * (h + 8), 0, 1, 0), Image.BILINEAR).filter(
        ImageFilter.GaussianBlur(3)
    )
    q = Image.new('RGBA', m.size, (62, 34, 92, 0))
    q.putalpha(m.point(lambda v: int(v * 0.3)))
    return q


def plan(name):
    """where everything in one stretch stands; the same every time"""
    rng = np.random.default_rng(idx(name) + 140)
    i = idx(name)
    y0 = i * T
    keep = (
        [(x, y - 24, 74) for x, y, sd in R['cairns']]
        + [(x + sd * 128, y - 24, 84) for x, y, sd in R['cairns']]
        + [(x + sd * 200, y - 24, 60) for x, y, sd in R['cairns']]
    )
    boxes = [(m['x'] - m['w'] / 2, m['y'] - m['h'], m['x'] + m['w'] / 2, m['y'] + 14) for m in R['landmarks']]
    put = []
    todo = [(a, b, z, off) for a, b, n, z, off in SET[name] for _ in range(n)]
    for a, b, z, off in todo:
        pic, high = cut(a, b)
        z *= rng.uniform(0.86, 1.14)
        h = high * UNIT * z
        w = h * pic.width / pic.height
        for _ in range(60):
            x, y = rng.uniform(-20, W + 20), rng.uniform(24, T - 3)
            Y = y0 + y
            L, Q = banks(Y)
            up = banks(Y - h * np.array([0.4] if FIRST else [0.3, 0.6, 0.95]))
            L2, Q2 = np.min(up[0]), np.max(up[1])
            if x > (Q + L) / 2:
                ok = x - w * 0.42 > max(Q, Q2 if h > 90 else Q) + off * 0.7 + 20
            else:
                ok = x + w * 0.42 < min(L, L2 if h > 90 else L) - off * 0.7 - 20
            if (
                not ok
                or any(np.hypot(x - a, (Y - b) * 1.25) < r + w * 0.3 for a, b, r in keep)
                or any(abs(x - a) < w * 0.5 + 24 and Y - h < b + 10 and Y > b - 46 for a, b, r in keep)
                or any(a - w * 0.3 < x < c + w * 0.3 and b < Y < e + h * 0.3 for a, b, c, e in boxes)
            ):
                continue
            if any(
                np.hypot(x - q[1], (Y - y0 - q[0]) * 1.7) < (w + q[2]) * (0.3 if name != 'birch' else 0.24) for q in put
            ):
                continue
            put.append((y, x, w, h, pic, rng.random() < 0.5))
            break
    print(name, len(put), 'of', len(todo), 'things placed')
    return put


def furnish(im, name):
    """this stretch's things, and the tops of what stands just below it"""
    i = idx(name)
    put = plan(name)
    if name != OVERS and i < LAST:
        put += [(y + T, x, w, h, pic, flip) for y, x, w, h, pic, flip in plan(PLACES[i + 1]) if y - h < 0]
    for y, x, w, h, pic, flip in sorted(put, key=lambda q: q[0]):
        q = pic.resize((max(2, int(w * K)), max(2, int(h * K))), Image.LANCZOS)
        q = q.transpose(Image.FLIP_LEFT_RIGHT) if flip else q
        X, Y = int(x * K - q.width / 2), int(y * K - q.height)
        if h > 60:
            sh = shadow(q)
            paste(im, sh, X - 8, int(y * K) - sh.height + 6)
        paste(im, q, X, Y)


def paste(im, q, X, Y):
    x0, y0 = max(0, -X), max(0, -Y)
    x1, y1 = min(q.width, im.width - X), min(q.height, im.height - Y)
    if x1 > x0 and y1 > y0:
        im.alpha_composite(q.crop((x0, y0, x1, y1)), (X + x0, Y + y0))


def dusk(im, name):
    i = idx(name)
    w, h = 81, 150
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    Y = (y + 0.5)[..., None] * T / h
    dn, up = (smooth(T - 260, T, Y) * 0.5 if i < LAST else 0 * Y), (smooth(260, 0, Y) * 0.5 if i else 0 * Y)
    a, b = (
        rgb(LOOK[name][k]) * (1 - dn - up)
        + rgb(LOOK[PLACES[min(LAST, i + 1)]][k]) * dn
        + rgb(LOOK[PLACES[max(0, i - 1)]][k]) * up
        for k in (5, 6)
    )
    t = np.clip(x / w * 0.8 + 0.1 + 0.1 * np.sin(y / h * 2 * np.pi), 0, 1)[..., None]
    g = Image.fromarray((a * (1 - t) + b * t).astype(np.uint8), 'RGB').resize(im.size, Image.BICUBIC)
    A = np.asarray(im.convert('RGB'), np.uint16)
    return Image.fromarray((A * np.asarray(g, np.uint16) // 255).astype(np.uint8), 'RGB')


def peaks(im):
    """above the last hall the map ends in the mountains and the sky that stand behind the fights there"""
    realm = R['places'][4]
    im = im.crop((0, im.height - int(OVER * K), im.width, im.height))
    w, h = im.size
    Y = lambda y: int((y + OVER) * K)
    far = picture(realm, 'far').crop((380, 0, 1400, 440))
    k = w / far.width
    far = far.resize((w, int(440 * k)), Image.LANCZOS)
    if (lent(realm) or P.get(realm, {})).get('under'):
        t = smooth(0, 1, np.linspace(0, 1, int(h * 0.96)))[:, None, None]
        dark = Image.fromarray(
            np.broadcast_to(rgb('#1b1026') * (1 - t) + rgb(LOOK[realm][1]) * 0.5 * t, (len(t), w, 3)).astype(np.uint8),
            'RGB',
        )
        m = Image.fromarray(
            (255 * (1 - smooth(0.72, 1, np.linspace(0, 1, len(t))))[:, None].repeat(w, 1)).astype(np.uint8), 'L'
        )
        im.paste(dark, (0, 0), m)
        return im.convert('RGB')
    sky = picture(realm, 'sky').convert('RGB')
    sky = sky.resize((w, int(sky.height * w / sky.width)), Image.LANCZOS)
    base = Y(-44)
    sky = sky.crop((0, 0, w, sky.height))
    im.paste(
        sky.crop((0, max(0, int(sky.height * 0.60) - (base - int(150 * K))), w, sky.height)).crop(
            (0, 0, w, base - int(66 * K))
        ),
        (0, 0),
    )
    a = np.asarray(far.getchannel('A'), np.float32)
    y = np.arange(far.height)[:, None] / K
    a = a * (1 - smooth(far.height / K - 74, far.height / K - 4, y))
    tint = np.asarray(far.convert('RGB'), np.float32) * rgb('#f0dcec') / 255
    far = Image.fromarray(np.dstack([tint, a]).clip(0, 255).astype(np.uint8), 'RGBA')
    im = im.convert('RGBA')
    im.alpha_composite(far, (0, base - far.height))
    return im.convert('RGB')


if __name__ == '__main__':
    os.makedirs(f'{ROOT}/assets/map', exist_ok=True)
    for name in sys.argv[2:] or [OVERS, *PLACES]:
        rng = np.random.default_rng(idx(name) + 40)
        im, d = land(name)
        strokes(im, d, name, rng)
        furnish(im, name)
        out = dusk(im, name)
        out = out.crop((0, 0, out.width, int(MOUTH * K))) if name == MOUTHS else peaks(out) if name == OVERS else out
        f = f'{ROOT}/assets/map/{name}.webp'
        out.save(f, quality=80, method=4)
        print(name, out.size, os.path.getsize(f) // 1024, 'KB', flush=True)
