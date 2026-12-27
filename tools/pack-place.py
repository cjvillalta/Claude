"""pack-place.py [birch shore ...]: gets a painted place ready for the game.

From /mnt/project-files/art/places/<place>-{sky,disc,far,ground}.png, <place>-light.json and <place>/*.png to assets/places/, and src/data/places.js:
    LF.places[place] = { parts: { name: [x, y, w, h] }, high: { name: heroes tall }, side: [[name, how often, nearest X]], light: [[0..1, colour]], edge: colour, far: [w, h] }
Pieces stand with the middle of their bottom edge on the ground. The brazier, the torch and the eight pictures of a flame are the same everywhere,
so they go to assets/places/fires.webp and LF.places.fires (from the place that brings the flames). A place with water on its left has edgeL and sheen.
tall: what must fade out before it reaches the board. wet: what may stand in the water. under: inside a mountain, so no moon. head: the hill at Fellsend, [x, w, h, pivot x, y] on the far layer. moon: how wide it is drawn and how high over the horizon, where it isn't the usual small one.
"""

import sys, os, json, glob
from PIL import Image

SRC = '/mnt/project-files/art/places'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = f'{ROOT}/assets/places'
DATA = f'{ROOT}/src/data/places.js'
FIRES = ('brazier', 'torch', 'flame')
HERO, PX = 132, 2.1  # a hero is 132 units tall at the near edge; pictures keep 2.1 pixels a unit


def lay(items, out, q=84):
    items.sort(key=lambda q: -q[1].height)
    area = sum((i.width + 4) * (i.height + 4) for _, i in items)
    W = max(int((area * 1.12) ** 0.5), max(i.width for _, i in items) + 4)
    W = (W + 31) // 32 * 32
    x = y = row = 0
    at = {}
    for n, i in items:
        if x + i.width + 4 > W:
            x = 0
            y += row
            row = 0
        at[n] = [x + 2, y + 2, i.width, i.height]
        x += i.width + 4
        row = max(row, i.height + 4)
    sheet = Image.new('RGBA', (W, y + row), (0, 0, 0, 0))
    [sheet.paste(i, tuple(at[n][:2])) for n, i in items]
    sheet.save(out, quality=q, method=5, alpha_quality=75)
    return at, sheet.size


def pack(p):
    j = json.load(open(f'{SRC}/{p}-light.json'))
    high = j['height_in_heroes']
    items = []
    for f in sorted(glob.glob(f'{SRC}/{p}/*.png')):
        n = os.path.basename(f)[:-4]
        im = Image.open(f).convert('RGBA')
        hh = high.get(n) or high.get('flame0' if n.startswith('flame') else n.rstrip('0123456789') + '0') or 0.5
        high[n] = hh
        k = min(1, hh * HERO * PX / im.height * (0.72 if hh > 1.7 else 1))
        items.append((n, im.resize((max(2, round(im.width * k)), max(2, round(im.height * k))), Image.LANCZOS)))
    fires = [q for q in items if q[0].startswith(FIRES)] if any(q[0].startswith('flame') for q in items) else []
    items = [q for q in items if q not in fires]
    if fires:
        at, _ = lay(fires, f'{OUT}/fires.webp', 88)
        old['fires'] = dict(parts=at, high={k: high[k] for k in at})
    at, size = lay(items, f'{OUT}/{p}-pieces.webp')
    for k, q in (('sky', 86), ('disc', 88), ('far', 84), ('ground', 84), ('head', 84)):
        f = f'{SRC}/{p}-{k}.png'
        if os.path.exists(f):
            Image.open(f).save(f'{OUT}/{p}-{k}.webp', quality=q, method=5, alpha_quality=75)
    g = Image.open(f'{SRC}/{p}-ground.png').convert('RGBA')
    g.resize((g.width // 5, g.height // 5), Image.BOX).save(f'{OUT}/{p}-ground-far.webp', quality=86, method=5)
    d = dict(
        parts=at,
        high={k: v for k, v in high.items() if k in at},
        side=j['side'],
        light=j['light']['multiply'],
        edge=j['light']['side'],
        far=list(Image.open(f'{SRC}/{p}-far.png').size),
        disc=list(Image.open(f'{SRC}/{p}-disc.png').size),
    )
    d.update({a: j[b] for a, b in (('tall', 'tall'), ('wet', 'in_water'), ('under', 'under')) if b in j})
    if 'moon' in j:
        d['moon'] = j['moon']
    if 'head' in j:
        d['head'] = [j['head'][k] for k in ('x', 'w', 'h')] + j['head']['pivot']
    if 'sideL' in j['light']:
        d.update(edgeL=j['light']['sideL'], sheen=j['light']['sheen'], water=True)
    kb = sum(os.path.getsize(f) for f in glob.glob(f'{OUT}/{p}-*.webp')) // 1024
    print(p, 'pieces', size, len(items), 'all', kb, 'KB')
    return d


old = json.loads(open(DATA).read().split('LF.places = ', 1)[1].rsplit(';', 1)[0]) if os.path.exists(DATA) else {}
for p in sys.argv[1:] or sorted(os.path.basename(f)[:-11] for f in glob.glob(f'{SRC}/*-light.json')):
    old[p] = pack(p)
open(DATA, 'w').write(
    '/* places.js: written by tools/pack-place.py. The painted places: where each roadside piece sits on its sheet, and the light over the ground. */\nglobalThis.LF ??= {};\nLF.places = '
    + json.dumps(old, separators=(',', ':'))
    + ';\n'
)
