"""draw-den.py: the corner by the door where the wolf cub lives, for the Hall tab. The cub, his boots and the sparks are drawn by the game (src/ui/home.js) on top of it.
Needs the painting tools of the art thread (/mnt/project-files/art/src). Writes assets/scenes/den.webp (1170 x 532)."""

import sys, os, math

ART = os.environ.get('ARTSRC', '/home/user/art2')
sys.path[:0] = [f'{ART}/ill', f'{ART}/tools']
from illplace import *
import hall as hl
from PIL import Image as _I

W, H, FL = 1170, 532, 338
g = np.random.default_rng(3)
SCR = skia.BlendMode.kScreen
INK = '#170b1a'
A = Art(W, H, 1)
# the wall: upright planks, warm from the fire on the left and cold towards the door
A.fill(
    path([(0, 0), (W, 0), (W, FL + 4), (0, FL + 4)]),
    sh=grad((0, 0), (W, 60), ['#a8582e', '#8a4630', '#5e3038', '#3c2440', '#2c1c3a'], [0, 0.25, 0.5, 0.76, 1]),
)
x = -20.0
while x < W:
    w = g.uniform(38, 56)
    A.line([(x, -5), (x + g.uniform(-2, 2), FL)], 3.2, INK, 0.75, sm=False)
    A.line([(x + 4, -5), (x + 4, FL)], 1.8, '#f0a860', 0.20 + 0.16 * (x < 500), sm=False)
    [
        A.line(
            spl(
                [(x + w * u, g.uniform(-10, 60)), (x + w * u + g.uniform(-4, 4), 160), (x + w * u, g.uniform(230, 330))]
            ),
            1.3,
            '#2a1220',
            0.35,
        )
        for u in (0.35, 0.66)
    ]
    x += w
A.fill(path([(0, 0), (W, 0), (W, 120), (0, 120)]), sh=grad((0, 0), (0, 120), ['#120818', '#120818'], al=[0.62, 0]))
# the floor
A.fill(
    path([(0, FL), (W, FL), (W, H), (0, H)]),
    sh=grad(
        (0, FL), (W, FL + 40), ['#c4743c', '#a05c38', '#74424000'[:7], '#4c3048', '#3a2844'], [0, 0.3, 0.55, 0.8, 1]
    ),
)
vx = 560.0
for i in range(-16, 17):
    a, b = vx + i * 62, vx + i * 138
    A.line([(a, FL), (b, H + 4)], np.linspace(2, 4.2, 2), INK, 0.7, sm=False)
    A.line([(a + 3, FL), (b + 7, H + 4)], np.linspace(0.8, 2, 2), '#ffc88a', 0.28, sm=False)
for _ in range(30):
    i = g.integers(-15, 16)
    t = g.uniform(0.1, 1)
    X = vx + (i + 0.5) * lerp(62, 138, t)
    w = lerp(24, 60, t)
    A.line([(X - w * 0.8, FL + t * (H - FL)), (X + w * 0.8, FL + t * (H - FL))], 2.2, INK, 0.55, sm=False)
A.fill(
    path([(0, FL - 13), (W, FL - 13), (W, FL + 3), (0, FL + 3)]),
    sh=grad((0, 0), (W, 0), ['#e08a48', '#8a4a38', '#4a2c42']),
)
A.line([(0, FL + 3), (W, FL + 3)], 3.4, INK, 1, sm=False)
A.line([(0, FL - 13), (W, FL - 13)], 2.4, INK, 0.9, sm=False)
# the doorway, open on the night, with snow blown in over the sill
dx0, dx1, dt = 742.0, 1012.0, 44.0
arch = path(
    np.concatenate(
        [
            [(dx0, FL + 2), (dx0, dt + 50)],
            spl([(dx0, dt + 50), (dx0 + 48, dt + 12), ((dx0 + dx1) / 2, dt), (dx1 - 48, dt + 12), (dx1, dt + 50)]),
            [(dx1, FL + 2)],
        ]
    )
)
A.fill(
    arch, sh=grad((0, dt), (0, FL), ['#0d1538', '#1b3a70', '#3a7c98', '#a8dcd0', '#f4c8a0'], [0, 0.34, 0.62, 0.80, 1])
)
with A.clip(arch):
    for k, (u, a) in enumerate(((0.10, 0.32), (0.42, 0.46), (0.72, 0.30))):
        X = lerp(dx0, dx1, u)
        A.fill(
            smooth([(X - 18, dt - 8), (X + 40, dt - 8), (X + 62 - k * 14, dt + 120), (X + 14 - k * 10, dt + 138)]),
            '#7af0c0',
            a,
            11,
        )
    for _ in range(46):
        A.fill(ell(g.uniform(dx0, dx1), g.uniform(dt, dt + 130), 1.5, 1.5), '#ffffff', g.uniform(0.4, 1))
    A.fill(
        path(
            [(dx0, 246), (790, 214), (822, 236), (868, 196), (906, 232), (948, 208), (dx1, 244), (dx1, FL), (dx0, FL)]
        ),
        sh=grad((0, 196), (0, 300), ['#e8e0f0', '#7f90bc', '#4a5c90']),
    )
    A.fill(path([(dx0, 276), (dx1, 268), (dx1, FL), (dx0, FL)]), sh=grad((0, 268), (0, FL), ['#2f7894', '#174a6c']))
    for _ in range(24):
        X, Y = g.uniform(dx0, dx1), g.uniform(274, 312)
        w = g.uniform(6, 18)
        A.line([(X - w, Y), (X + w, Y)], 1.8, '#a8ece0', 0.5, sm=False)
    A.fill(
        smooth(
            [
                (dx0 - 20, 318),
                (800, 300),
                (880, 310),
                (950, 298),
                (dx1 + 20, 314),
                (dx1 + 20, FL + 20),
                (dx0 - 20, FL + 20),
            ]
        ),
        sh=grad((0, 298), (0, FL), ['#ffffff', '#c4c8e8']),
    )
A.c.drawPath(arch, stroke(INK, 34))
A.c.drawPath(arch, stroke('#7a3e30', 26))
A.c.drawPath(arch, stroke('#b8683c', 13))
A.c.drawPath(arch, stroke('#f2b468', 3, 0.9))
for sx in (dx0, dx1):
    for y in np.arange(112, FL - 20, 27.0):
        A.line(spl([(sx - 9, y), (sx - 3, y - 9), (sx + 4, y), (sx + 9, y + 9)]), 3, '#ffd48a', 0.8, sm=False)
        A.line(spl([(sx + 9, y), (sx + 3, y - 9), (sx - 4, y), (sx - 9, y + 9)]), 3, '#8a3c2c', 0.8, sm=False)
A.fill(
    smooth(
        [
            (700, FL + 14),
            (742, FL - 6),
            (800, FL - 14),
            (880, FL - 8),
            (960, FL - 15),
            (1030, FL - 4),
            (1070, FL + 15),
            (1010, FL + 34),
            (930, FL + 28),
            (850, FL + 46),
            (770, FL + 30),
        ]
    ),
    sh=grad((0, FL - 14), (0, FL + 46), ['#ffffff', '#cfd2ee', '#9ea4d2']),
)
A.fill(
    smooth(
        [
            (720, FL + 40),
            (850, FL + 58),
            (980, FL + 44),
            (1060, FL + 26),
            (1010, FL + 62),
            (850, FL + 78),
            (740, FL + 60),
        ]
    ),
    '#2a1a3a',
    0.35,
    9,
)
# the open leaf of the door against the wall
q = [(1036, 86), (1130, 68), (1130, FL + 16), (1036, FL + 2)]
A.fill(path(q), sh=grad((1036, 0), (1130, 0), ['#5a3040', '#7a4440']))
A.c.drawPath(path(q), stroke(INK, 4))
[
    A.line([(X, lerp(86, 68, (X - 1036) / 94) + 2), (X, FL + lerp(2, 16, (X - 1036) / 94))], 2.6, INK, 0.7, sm=False)
    for X in (1060, 1083, 1107)
]
for y in (134, 268):
    A.line([(1036, y), (1128, y - 6)], 11, INK, 1, sm=False)
    A.line([(1036, y), (1128, y - 6)], 6, '#8a7c98', 1, sm=False)
# shields and a bench with furs on the warm side
C = Art(W, H, 1)
hl.shield(C, 108, 118, 62, '#b8402c', '#f6dcae', side=1)
hl.shield(C, 268, 104, 54, '#2f7a78', '#f6dcae', side=1)
hl.shield(C, 604, 112, 50, '#b98a2c', '#f6dcae', side=1)
for X, Y, r in ((108, 118, 62), (268, 104, 54), (604, 112, 50)):
    C.c.drawPath(ell(X, Y, r, r), stroke(INK, 3.4))
for X in (54, 384):
    C.fill(
        path([(X, 262), (X + 24, 262), (X + 24, FL + 26), (X, FL + 26)]),
        sh=grad((X, 0), (X + 24, 0), ['#d88a50', '#6a3a34']),
    )
    C.c.drawPath(path([(X, 262), (X + 24, 262), (X + 24, FL + 26), (X, FL + 26)]), stroke(INK, 3.2))
C.fill(
    path([(26, 240), (440, 240), (428, 266), (34, 266)]), sh=grad((0, 236), (0, 266), ['#ffc47c', '#b86a3c', '#6a3634'])
)
C.c.drawPath(path([(26, 240), (440, 240), (428, 266), (34, 266)]), stroke(INK, 3.4))
F = [(96, 236)]
[F.append((lerp(96, 330, i / 16), 226 + (4 if i % 2 else -5) + 4 * math.sin(i))) for i in range(17)]
[F.append((lerp(338, 88, i / 22), 288 + (12 if i % 2 else -4) + 8 * math.sin(i * 0.8))) for i in range(23)]
C.fill(smooth(F), sh=grad((0, 222), (0, 300), ['#fff2dc', '#d8bca4', '#8a6c70']))
C.c.drawPath(smooth(F), stroke(INK, 3))
[
    C.line(
        [(X, 236 + g.uniform(0, 34)), (X + g.uniform(-3, 3), 246 + g.uniform(4, 36))], 1.8, '#a08488', 0.55, sm=False
    )
    for X in np.linspace(108, 326, 26)
]
# a rug to sleep on, a coil of rope and a bowl of nothing yet
P = []
n = 92
for i in range(n):
    a = i / n * 2 * math.pi
    r = 1 + (0.022 if i % 2 else -0.014) + 0.02 * math.sin(a * 5) + g.uniform(-0.012, 0.012)
    P.append((548 + 262 * r * math.cos(a), 452 + 60 * r * math.sin(a)))
C.fill(path([(X, Y + 9) for X, Y in P]), '#180c1c', 0.5, 5)
C.fill(smooth(P), sh=rgrad(500, 436, 290, ['#fff0dc', '#e4c4a8', '#a8808a', '#6c506c']))
C.c.drawPath(smooth(P), stroke(INK, 3))
for _ in range(120):
    a, r = g.uniform(0, 2 * math.pi), g.uniform(0.1, 0.94)
    X, Y = 548 + 262 * r * math.cos(a), 452 + 60 * r * math.sin(a)
    C.line([(X, Y), (X + 9 * math.cos(a), Y + 5 * math.sin(a) + 3)], 2, '#8a6474', 0.35, sm=False)
for r, y in ((66, 0), (62, -13), (57, -26), (50, -38)):
    C.c.drawPath(ell(170, 452 + y, r, r * 0.36), stroke(INK, 17))
    C.c.drawPath(ell(170, 451 + y, r, r * 0.36), stroke('#c48a4c', 12))
    C.c.drawPath(ell(170, 448 + y, r, r * 0.36), stroke('#ffe0a0', 2.6, 0.8))
C.line(spl([(228, 460), (262, 470), (292, 462), (330, 474)]), 15, INK, 1)
C.line(spl([(228, 459), (262, 469), (292, 461), (330, 473)]), 10, '#c48a4c', 1)
im = over(np.zeros((H, W, 3), np.float32), rgbaf(A))
im = over(im, rgbaf(C))
K = Art(W, H, 1)
K.blob(-40, 330, 620, 420, '#ff9a48', 0.30, 1.0, mode=SCR)
im = 1 - (1 - im) * (1 - rgbaf(K)[..., :3])
K = Art(W, H, 1)
K.blob(1190, 60, 330, 420, '#0c0a24', 0.55, 1.0)
K.fill(path([(0, H), (W, H), (W, H - 70), (0, H - 70)]), '#0c0616', 0.36, 34)
im = over(im, rgbaf(K))
n = g.normal(0, 0.009, (H // 2, W // 2, 1))
im = np.clip(im + cv2.resize(n.astype(np.float32), (W, H))[..., None], 0, 1)
im = (im * 255 + 0.5).astype(np.uint8)
O = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/assets/scenes/den.webp'
_I.fromarray(im, 'RGB').save(O, quality=88, method=5)
_I.fromarray(im, 'RGB').save('/tmp/den.png')
print('den', os.path.getsize(O) // 1024, 'KB')
