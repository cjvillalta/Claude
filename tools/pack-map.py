"""pack-map.py: gets the river map ready for the game.

From /mnt/project-files/art/map to assets/map:
    <place>.webp       a stretch the art thread painted itself, if there is one. The others are drawn by tools/draw-map.py
    landmark-<id>.webp the big thing that stands at the end of each place
    ship.webp, ship-sail.webp, rowboat.webp   five headings each, side by side
    whole-<hall>.webp  what the river turns out to be when the camera pulls back, and eye.webp, the wolf's eye once he is awake
    marks.webp         what stands at the stops: the two cairns, cut from the roadside pieces of the shore and the birches, and tools/marks
Writes src/data/stops.js: names and notes of the stops, what is said on board, and where shields and people go on the ship.
"""

import json, os, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = '/mnt/project-files/art/map', f'{ROOT}/assets/map'
os.makedirs(OUT, exist_ok=True)


def newer(a, b):
    return not os.path.exists(b) or os.path.getmtime(a) > os.path.getmtime(b)


HALLS = [('fellsend', None), ('keelroof', 'second'), ('brightholt', 'third'), ('silverdeep', 'fourth')]
maps = lambda h: json.load(open(f'/mnt/project-files/prototype/map/route{"" if h == "fellsend" else "-" + h}.json'))
have = []
for n in [
    n
    for h, _ in HALLS
    for n in (*(('over', 'mouth') if h == 'fellsend' else (f'over-{h}', f'mouth-{h}')), *maps(h)['places'])
]:
    f = f'{SRC}/{n}.webp'
    o = f'{OUT}/{n}.webp'
    if os.path.exists(f) or os.path.exists(o):
        have.append(n)
    if os.path.exists(f) and newer(f, o):
        im = Image.open(f).convert('RGB')
        im = im if im.width <= 1620 else im.resize((1620, 3000), Image.LANCZOS)
        im.save(o, quality=80, method=5)
        print(n, im.size, os.path.getsize(o) // 1024, 'KB')
for f in sorted(glob.glob(f'{SRC}/landmark-*.webp')):
    have.append(os.path.basename(f)[:-5])
    o = f'{OUT}/{os.path.basename(f)}'
    if newer(f, o):
        im = Image.open(f).convert('RGBA')
        im = im if im.width <= 900 else im.resize((900, round(im.height * 900 / im.width)), Image.LANCZOS)
        im.save(o, quality=84, method=5, alpha_quality=75)
        print(os.path.basename(f), im.size, os.path.getsize(o) // 1024, 'KB')
for n in ('ship', 'ship-sail', 'rowboat'):
    if newer(f'{SRC}/{n}.webp', f'{OUT}/{n}.webp'):
        open(f'{OUT}/{n}.webp', 'wb').write(open(f'{SRC}/{n}.webp', 'rb').read())
s = open(f'{ROOT}/src/data/places.js').read()
P = json.loads(s[s.index('{', s.index('LF.places')) : s.rindex('}') + 1])
marks, x, items = {}, 0, []
for r, name in (('shore', 'cairn'), ('birch', 'cairn2')):
    b = P[r]['parts']['cairn']
    im = (
        Image.open(f'{ROOT}/assets/places/{r}-pieces.webp').convert('RGBA').crop((b[0], b[1], b[0] + b[2], b[1] + b[3]))
    )
    im = im.crop(im.getbbox())
    items.append(im)
    marks[name] = [x, 0, im.width, im.height]
    x += im.width + 4
for name, fire in (
    ('basket', [105, 58]),
    ('lantern', None),
    ('lantern-lit', None),
    ('ladder', [144, 36]),
):  # tools/draw-marks.py. fire: where the flame stands
    im = Image.open(f'{ROOT}/tools/marks/{name}.png').convert('RGBA')
    items.append(im)
    marks[name] = [x, 0, im.width, im.height] + (fire or [])
    x += im.width + 4
sheet = Image.new('RGBA', (x, max(i.height for i in items)), (0, 0, 0, 0))
for im, b in zip(items, marks.values()):
    sheet.paste(im, (b[0], 0))
open(f'{OUT}/ship-home.webp', 'wb').write(
    open(f'{ROOT}/tools/marks/ship-home.webp', 'rb').read()
)  # the ship from the front, for the ride home: ship.py with HEAD = 100 to 180
sheet.save(f'{OUT}/marks.webp', quality=88, method=5, alpha_quality=75)
paper = {}
for h, n in (
    ('fellsend', 'wolf'),
    ('keelroof', 'sea'),
    ('brightholt', 'wood'),
    ('silverdeep', 'dragon'),
):  # what each river turns out to be, seen whole
    f = f'/mnt/project-files/story/river/{n}-map.png'
    o = f'{OUT}/whole-{h}.webp'
    im = Image.open(f).convert('RGB')
    if newer(f, o):
        im.save(o, quality=80, method=5)
        print(os.path.basename(o), os.path.getsize(o) // 1024, 'KB')
    A = np.asarray(im)
    paper[h] = [
        ','.join(str(int(v)) for v in np.median(q.reshape(-1, 3), 0)) for q in (A[:8], A[-8:])
    ]  # what goes above and below it on a tall screen


def eye():
    """the wolf's eye once he is awake: a small patch that is laid over the shut one"""
    im = Image.open('/mnt/project-files/story/river/wolf-map.png').convert('RGB')
    box = (494, 214, 594, 280)
    A = np.asarray(im, float)
    near = A[236:270, 470:494].mean((0, 1)) * 0.5 + A[262:276, 600:640].mean((0, 1)) * 0.5
    g = np.random.default_rng(4).normal(0, 9, (66, 100))
    g = (g + np.roll(g, 1, 0) + np.roll(g, 1, 1)) / 3
    fur = Image.fromarray(np.clip(near + g[..., None], 0, 255).astype(np.uint8), 'RGB')
    Z = 4
    e = Image.new('RGBA', (100 * Z, 66 * Z), (0, 0, 0, 0))
    d = ImageDraw.Draw(e)
    at = lambda q: [((x * 2 - box[0]) * Z, (y * 2 - box[1]) * Z) for x, y in q]

    def bend(a, b, c, e, n=24):
        return [
            tuple(
                (1 - t) ** 3 * a[k] + 3 * (1 - t) ** 2 * t * b[k] + 3 * (1 - t) * t * t * c[k] + t**3 * e[k]
                for k in (0, 1)
            )
            for t in (i / n for i in range(n + 1))
        ]

    up, low = bend((254, 124), (262, 113), (280, 111), (290, 123)), bend((290, 123), (282, 132), (264, 133), (254, 124))
    m = Image.new('L', e.size, 0)
    ImageDraw.Draw(m).polygon(at(up + low), fill=255)
    ball = Image.new('RGBA', e.size, (214, 148, 38, 255))
    b = ImageDraw.Draw(ball)
    x, y = at([(272, 121.6)])[0]
    for r, col in ((15, (246, 196, 74, 255)), (11, (255, 224, 128, 255)), (7.6, (34, 26, 24, 255))):
        b.ellipse([x - r * Z, y - r * Z * 0.95, x + r * Z, y + r * Z * 0.95], fill=col)
    b.ellipse([x - 5.6 * Z, y - 6.4 * Z, x - 1.6 * Z, y - 2.4 * Z], fill=(255, 250, 236, 255))
    e.paste(ball, (0, 0), m)
    d.line(at(up), fill=(40, 34, 30, 255), width=5 * Z, joint='curve')
    d.line(at(low), fill=(40, 34, 30, 255), width=3 * Z, joint='curve')
    a = Image.new('L', (100, 66), 0)
    ImageDraw.Draw(a).polygon(
        [
            (x - box[0], y - box[1])
            for x, y in (
                (499, 238),
                (509, 231),
                (540, 246),
                (562, 246),
                (584, 234),
                (591, 240),
                (588, 252),
                (568, 266),
                (558, 277),
                (506, 277),
                (500, 262),
            )
        ],
        fill=255,
    )
    fur = fur.convert('RGBA')
    fur.putalpha(a.filter(ImageFilter.GaussianBlur(1.6)))
    fur.alpha_composite(e.resize((100, 66), Image.LANCZOS))
    fur.save(f'{OUT}/eye.webp', quality=92, method=5, alpha_quality=75)
    return [v / 2 for v in (box[0], box[1], 100, 66)]


R = json.load(open('/mnt/project-files/story/river/river-route.json'))
D = json.load(open(f'{SRC}/ship.json'))
D.pop('note', None)
D['home'] = json.load(open(f'{ROOT}/tools/marks/ship-home.json'))
j = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
stops, talk, arrive, hidden = {}, {}, {}, {}
for i, (h, book) in enumerate(HALLS):  # stops and talk are counted from 1 to 50 in every hall
    r = R if not book else json.load(open(f'/mnt/project-files/story/{book}-hall.json'))['route']
    b = i * 50
    arrive |= r['arrive']
    stops[h] = [
        {k: v for k, v in dict(name=q['name'], note=q['note'], after=q.get('noteAfter')).items() if v}
        for q in r['stops']
    ]
    talk[h] = [
        {k: t[k] for k in ('id', 'needs', 'once') if t.get(k)}
        | {'from': t['from'] - b, 'to': t['to'] - b, 'say': [[q['who'], q['line']] for q in t['say']]}
        for t in r['talk']
    ]
    hidden[h] = dict(
        at=41 if not book else r['hidden']['at'] - b,
        paper=paper[h],
        **(dict(eye=eye()) if not book else {}),
        spots=[q['wolf' if not book else 'hidden'] for q in r['stops']],
    )
rows = (
    lambda o: '{\n'
    + ',\n'.join(f'  {h}: [\n' + ',\n'.join('    ' + j(q) for q in v) + '\n  ]' for h, v in o.items())
    + '\n}'
)
open(f'{ROOT}/src/data/stops.js', 'w').write(
    '/* stops.js: written by tools/pack-map.py from the story thread\'s routes and the ship\'s own notes.\n   LF.stops.<hall>: home first, then stop 1 to 50. LF.river: what is said on board, and where every stop lies in the picture the river turns out to be (390 by 700). LF.mapShip: where shields and people go on the pictures. */\n'
    + 'LF.stops = '
    + rows(stops)
    + ';\nLF.river = { talk: '
    + rows(talk)
    + ',\n  arrive: '
    + j(arrive)
    + ',\n  words: '
    + j(R['system'])
    + ',\n  hidden: '
    + j(hidden)
    + '\n};\n'
    + 'LF.mapMarks = '
    + j(marks)
    + ';\nLF.mapShip = '
    + j(D)
    + ';\n'
)
print('tiles', have, 'marks', sheet.size, os.path.getsize(f'{ROOT}/src/data/stops.js') // 1024, 'KB of stops')
