"""pack-film.py [id ...]: puts every figure's filmed frames on one sheet for the game.

Reads <view>-<frame>.png and .json from the folders below (the newest wins), writes assets/figures/<id>.webp and src/data/film.js:
    LF.film[id] = { k: sheet pixels per film pixel, up: { idle1: [x, y, w, h, dx, dy, { hand and tip places }] }, down: {...} }
dx, dy place the picture against the ground point under the body. Film pixels are 190 to the metre.
"""

import sys, os, json, glob, re
from PIL import Image
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FROM = ['/mnt/project-files/art/film', '/home/user/art/film/out']
OUT = f'{ROOT}/assets/figures'
DATA = f'{ROOT}/src/data/film.js'
SCALE = dict(
    fenrir=0.6,
    fafnir=0.5,
    blodughadda=0.5,
    angrboda=0.5,
    hati=0.8,
    ogmund=0.62,
    barrowking=0.7,
    mist=0.7,
    jotunn=0.7,
    greycat=0.8,
    skrymir=0.8,
    host=0.8,
    logi=0.9,
    hugi=0.9,
    elli=0.9,
)
QUALITY = 80  # enlarged twice, nobody could tell 80 from 84, and it takes an eighth less room
FINER = dict.fromkeys(
    'ragna bersi thyra yrsa dagny jorunn valgard hakon groa skeggi eldrid ingolf'.split(), 84
)  # the player's own band is on screen all the time
FLAMES = {'barrowfire'}
ROOTED = {'blodughadda', 'angrboda', 'fafnir'}
WIDE = dict(fenrir=6.4)  # figures that are fire: their six walking frames are one loop


def frames(id):
    got = {}
    for d in FROM:
        for f in glob.glob(f'{d}/{id}/*.png'):
            m = re.match(r'(up|down)-(\w+)\.png$', os.path.basename(f))
            if m and (m.groups() not in got or os.path.getmtime(f) > os.path.getmtime(got[m.groups()])):
                got[m.groups()] = f
    return got


def load(f):
    im = Image.open(f).convert('RGBA')
    j = f[:-3] + 'json'
    j = json.load(open(j)) if os.path.exists(j) else dict(x=-300, y=-480, at={})
    a = np.array(im)[..., 3]
    ys, xs = np.nonzero(a > 6)
    if not len(xs):
        return None
    x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    return im.crop((x0, y0, x1, y1)), j['x'] + float(x0), j['y'] + float(y0), j.get('at', {})


def pack(id):
    got = {q: f for q, f in frames(id).items() if not (id in ROOTED and q[1].startswith('walk'))}
    k = SCALE.get(id, 1.0)
    items = []  # whoever never leaves their square has no use for steps, and without them they don't turn round either
    for (v, n), f in sorted(got.items()):
        q = load(f)
        if q is None:
            continue
        im, x, y, at = q
        s = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS) if k != 1 else im
        items.append((v, n, s, x, y, at))
    items.sort(key=lambda q: -q[2].height)
    area = sum((q[2].width + 4) * (q[2].height + 4) for q in items)
    W = max(int((area * 1.06) ** 0.5), max(q[2].width for q in items) + 4)
    W = min(4000, (W + 31) // 32 * 32)
    x = y = row = 0
    at_ = []
    for q in items:
        w, h = q[2].width + 4, q[2].height + 4
        if x + w > W:
            x = 0
            y += row
            row = 0
        at_.append((x + 2, y + 2))
        x += w
        row = max(row, h)
    H = y + row
    sheet = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = dict(k=k, up={}, down={})
    for q, (X, Y) in zip(items, at_):
        v, n, im, fx, fy, at = q
        sheet.paste(im, (X, Y))
        d[v][n] = [
            X,
            Y,
            im.width,
            im.height,
            round(fx, 1),
            round(fy, 1),
            {a: [round(c) for c in p] for a, p in at.items() if a in ('L', 'R', 'tip', 'head', 'chest')},
        ]
    os.makedirs(OUT, exist_ok=True)
    sheet.save(f'{OUT}/{id}.webp', quality=FINER.get(id, QUALITY), method=6, alpha_quality=75)
    print(f'{id:10} {len(items):3} frames  {W}x{H}  {os.path.getsize(f"{OUT}/{id}.webp") // 1024} KB')
    return (
        {q: v for q, v in d.items() if v}
        | ({'flicker': 1} if id in FLAMES else {})
        | ({'wide': WIDE[id]} if id in WIDE else {})
    )


ids = sys.argv[1:] or sorted({os.path.basename(p) for d in FROM for p in glob.glob(d + '/*') if os.path.isdir(p)})
old = {}
if os.path.exists(DATA):
    old = json.loads(open(DATA).read().split('LF.film = ', 1)[1].rsplit(';', 1)[0])
for i in ids:
    if frames(i):
        old[i] = pack(i)
open(DATA, 'w').write(
    '/* film.js: written by tools/pack-film.py. Where every filmed frame sits on its sheet. */\nglobalThis.LF ??= {};\nLF.film = '
    + json.dumps(old, separators=(',', ':'))
    + ';\n'
)
