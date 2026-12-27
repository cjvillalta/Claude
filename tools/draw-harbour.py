"""draw-harbour.py: the harbour at Vaka, for the Hall tab. Two pictures: the sea with its jetty, and the four boats, each as a hull and a sail so that people can sit between them.

Needs the painting tools of the art thread (/mnt/project-files/art/src: tools, ill and world). The boats are the band's rowing boat with other sails, and with the oars put away.
Writes assets/scenes/harbour.webp (1170 x 532) and assets/scenes/boats.webp, and prints where the seats are.
"""

import sys, os, math, types

ART = os.environ.get('ARTSRC', '/home/user/art2')
sys.path[:0] = [f'{ART}/ill', f'{ART}/tools']
ONLY = sys.argv[1] if len(sys.argv) > 1 else ''
from illplace import *
from PIL import Image as _I

W, H, HZ = 1170, 532, 178
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/assets/scenes/'
g = np.random.default_rng(8)
SCR = skia.BlendMode.kScreen


def back():
    k = W / 1080
    s = sky(
        cols=['#0d1230', '#141f4e', '#22417a', '#3f6e9a', '#8c8fae', '#f0a88a', '#ffdca0'],
        lights=[(330, '#4fe0b4', 0.50), (392, '#7ff0cc', 0.46), (430, '#66d8c4', 0.30), (270, '#5f8cf0', 0.26)],
        seed=14,
    )
    s = cv2.resize(s[..., :3], (W, int(840 * k)), interpolation=cv2.INTER_CUBIC)
    y0 = int(536 * k) - HZ
    im = np.concatenate([s, np.repeat(s[-1:], H, 0)])[y0 : y0 + H].copy()
    far = far_range(
        'shore',
        dict(
            snow='#8fa2c8',
            capsnow='#f6d8cc',
            face='#6b7aac',
            base='#46587f',
            shade='#2b3a62',
            lit='#e09a88',
            haze='#ffc08c',
            hill='#8f88a4',
            hill2='#c79a98',
            ground='#ffd9ac',
            pine='#36466c',
            pinesnow='#d9b2ac',
        ),
        pines=0,
        seed=23,
    )
    f = far[120:424, 1050:2800]
    f = cv2.resize(f, (W, int(f.shape[0] * W / f.shape[1] * 0.72)), interpolation=cv2.INTER_AREA)
    n = f.shape[0]
    a = np.zeros((H, W, 4), np.float32)
    a[HZ + 6 - n : HZ + 6] = f
    im = over(im, a)
    A = Art(W, H, 1)  # the sea, with the last of the sun and the northern lights lying in it
    A.fill(
        path([(0, HZ), (W, HZ), (W, H), (0, H)]),
        sh=grad(
            (0, HZ),
            (0, H),
            ['#f4b894', '#c79aa4', '#5f8fae', '#2a6a8e', '#164666', '#0f2f4c'],
            [0, 0.06, 0.22, 0.42, 0.72, 1],
        ),
    )
    A.blob(700, HZ + 6, 420, 60, '#ffd9a0', 0.55, 1.0, mode=SCR)
    A.blob(330, HZ + 120, 420, 90, '#58d8b8', 0.22, 1.0, mode=SCR)
    for i in range(560):
        t = g.uniform(0, 1) ** 1.35
        y = HZ + 3 + t * (H - HZ - 6)
        w = (5 + 62 * t) * g.uniform(0.5, 1.25)
        x = g.uniform(-20, W + 20)
        sun = math.exp(-(((x - 700) / (120 + 260 * t)) ** 2))
        c = (
            g.choice(['#ffe2b0', '#ffc79a'])
            if g.random() < sun * (1.05 - 0.55 * t)
            else g.choice(['#8fe4d4', '#bfeef0', '#0e3350', '#123f60', '#78c4d4'])
        )
        A.line(
            [(x - w, y), (x - w * 0.3, y - 1.5 - 2.4 * t), (x + w * 0.4, y + 1 + 1.6 * t), (x + w, y)],
            [0, 1.2 + 2.6 * t, 1 + 2.2 * t, 0],
            c,
            0.28 + 0.36 * (1 - t),
            0.4 + 0.5 * t,
        )
    im = over(im, rgbaf(A))
    im = over(im, vaka())
    im = over(im, jetty())
    K = Art(W, H, 1)
    for s_ in (0, W):
        K.blob(s_, 330, 210, 420, '#0c0a20', 0.42, 1.0)
    K.fill(path([(0, H), (W, H), (W, H - 90), (0, H - 90)]), '#0c0a20', 0.30, 40)
    im = over(im, rgbaf(K))
    n = g.normal(0, 0.008, (H // 2, W // 2, 1))
    im = np.clip(im + cv2.resize(n.astype(np.float32), (W, H))[..., None], 0, 1)
    im = (im * 255 + 0.5).astype(np.uint8)
    _I.fromarray(im, 'RGB').save(OUT + 'harbour.webp', quality=88, method=5)
    _I.fromarray(im, 'RGB').save('/tmp/harbour.png')
    print('harbour', os.path.getsize(OUT + 'harbour.webp') // 1024, 'KB')


def vaka():
    """The headland on the left with the hall on it, every window lit."""
    A = Art(W, H, 1)
    INK = '#1c1230'
    A.fill(
        smooth(
            [
                (-60, 70),
                (20, 58),
                (96, 74),
                (170, 92),
                (250, 118),
                (318, 150),
                (372, HZ + 6),
                (300, HZ + 17),
                (120, HZ + 22),
                (-60, HZ + 26),
            ]
        ),
        sh=grad((40, 60), (200, 200), ['#f4e4ec', '#c9c4e0', '#8890bc', '#4b5a8a']),
    )
    A.line(spl([(-20, 62), (24, 58), (96, 74), (170, 92), (250, 118), (318, 150), (366, HZ)]), 3, '#fff4ea', 0.9)
    A.fill(
        smooth(
            [
                (-60, HZ - 10),
                (60, HZ - 2),
                (180, HZ - 6),
                (300, HZ - 4),
                (380, HZ + 8),
                (280, HZ + 20),
                (100, HZ + 26),
                (-60, HZ + 30),
            ]
        ),
        sh=grad((0, HZ - 10), (0, HZ + 26), ['#54608e', '#26305a']),
    )

    def house(x, y, w, h, roof, lit=3, dragon=False):
        A.fill(
            path([(x, y), (x + w, y), (x + w, y - h), (x, y - h)]),
            sh=grad((x, 0), (x + w, 0), ['#3a2038', '#7a4038', '#5a2c36']),
        )
        A.c.drawPath(path([(x, y), (x + w, y), (x + w, y - h), (x, y - h)]), stroke(INK, 2.2))
        o = w * 0.09
        r = [
            (x - o, y - h + 3),
            (x + w + o, y - h + 3),
            (x + w - w * 0.06, y - h - roof),
            (x + w * 0.5, y - h - roof * 0.93),
            (x + w * 0.06, y - h - roof),
        ]
        A.fill(path(r), sh=grad((0, y - h - roof), (0, y - h), ['#fdf3f4', '#d5cde8', '#8c8fc0']))
        A.c.drawPath(path(r), stroke(INK, 2.4))
        for i in range(1, 6):
            t = i / 6
            A.line(
                [(x - o + (w + 2 * o) * t, y - h), (x + w * 0.06 + w * 0.88 * t, y - h - roof * 0.95)],
                1.2,
                '#7f84b4',
                0.5,
                sm=False,
            )
        if dragon:
            for s_, X in ((-1, x + w * 0.06), (1, x + w * 0.94)):
                C = spl(
                    [
                        (X, y - h - roof + 3),
                        (X + s_ * 9, y - h - roof - 9),
                        (X + s_ * 8, y - h - roof - 20),
                        (X + s_ * 17, y - h - roof - 24),
                    ]
                )
                A.line(C, 6.4, INK, 1, sm=False)
                A.line(C, 3.6, '#c4763c', 1, sm=False)
        for i in range(lit):
            X = x + w * (i + 1) / (lit + 1)
            A.blob(X, y - h * 0.42, 26, 26, '#ffb04a', 0.55, 1.0, mode=SCR)
            A.fill(
                path(
                    [(X - 4.5, y - h * 0.2), (X + 4.5, y - h * 0.2), (X + 4.5, y - h * 0.66), (X - 4.5, y - h * 0.66)]
                ),
                '#ffe9a4',
            )

    house(196, 124, 50, 15, 20, 2)
    house(36, 92, 128, 25, 40, 5, True)
    house(258, 151, 40, 13, 17, 1)
    for i, (x, y) in enumerate(((100, 30), (221, 86))):
        C = spl([(x, y + 6), (x + 7, y - 12), (x - 4, y - 30), (x + 14, y - 54), (x + 30, y - 86)])
        A.line(C, np.linspace(5, 24, 5), '#e4d4e4', 0.26, 5, sm=False)
    for x, w in ((60, 20), (84, 16), (110, 22), (136, 14), (214, 16), (232, 10), (276, 10)):
        A.line([(x, HZ + 26), (x + 2, HZ + 60), (x - 2, HZ + 100)], [w, w * 0.7, 0], '#ffb860', 0.34, 5, sm=False)
    return rgbaf(A)


def jetty():
    """The jetty across the front, seen from the side the boats lie on the far side of: planks, posts with snow on them, a lantern, barrels, a coil of rope and somebody's fish."""
    A = Art(W, H, 1)
    y0, y1, INK = 446.0, 560.0, '#1a0f24'
    vx, vy = 585.0, 40.0
    A.fill(path([(0, y0 + 10), (W, y0 + 10), (W, y0 - 8), (0, y0 - 8)]), '#0a1f38', 0.55, 9)
    ex = np.linspace(-150, W + 150, 34)
    far = lambda x: (vx + (x - vx) * 0.93, y0)
    near = lambda x: (vx + (x - vx) * 1.12, y1)
    for i in range(33):
        a, b = ex[i] + 2.2, ex[i + 1] - 2.2
        q = [far(a), far(b), near(b), near(a)]
        t = g.uniform(-0.08, 0.10)
        c = [tuple(np.clip(hexc(x) + t, 0, 1)) for x in ('#a87868', '#8a5a56', '#5c3a48')]
        j = g.uniform(-5, 4)
        q[0] = (q[0][0], y0 + j)
        q[1] = (q[1][0], y0 + j)
        A.fill(path(q), sh=grad((0, y0), (0, H), c))
        A.c.drawPath(path(q), stroke(INK, 2.4))
        A.line([(q[0][0] + 2, y0 + j + 1.5), (q[1][0] - 2, y0 + j + 1.5)], 2.6, '#ffd2a4', 0.85, sm=False)
        for _ in range(3):
            u = g.uniform(0.12, 0.9)
            A.line(
                [
                    (lerp(q[0][0], q[1][0], u), y0 + j + g.uniform(6, 20)),
                    (lerp(q[3][0], q[2][0], u), y1 - g.uniform(4, 40)),
                ],
                1.2,
                '#3a2234',
                0.4,
                sm=False,
            )
        for v in (0.12, 0.80):
            X = lerp(lerp(q[0][0], q[1][0], 0.5), lerp(q[3][0], q[2][0], 0.5), v)
            A.fill(ell(X, lerp(y0, y1, v), 2.3, 1.8), '#2a1828', 0.9)
    for x, w, d in (
        (60, 170, 20),
        (330, 90, 10),
        (520, 130, 13),
        (806, 120, 12),
        (1090, 150, 20),
    ):  # snow that nobody has swept
        P = [
            (x - w, y0 + 14 + d),
            (x - w * 0.6, y0 + 4),
            (x - w * 0.1, y0 - 2),
            (x + w * 0.5, y0 + 3),
            (x + w, y0 + 16 + d),
            (x + w * 0.4, y0 + 26 + d),
            (x - w * 0.4, y0 + 22 + d),
        ]
        A.fill(smooth(np.array(P) + [0, 4]), '#4c4a78', 0.5, 2)
        A.fill(smooth(P), sh=grad((0, y0 - 4), (0, y0 + 50), ['#fff6ee', '#d8d4ec', '#a4a8d4']), a=0.97)

    def post(x, h, r, rope=True):
        A.fill(ell(x + 8, y0 + 25, r * 1.6, 7), '#150c22', 0.5, 4)
        q = [(x - r, y0 + 24), (x - r * 0.94, y0 - h), (x + r * 0.94, y0 - h), (x + r, y0 + 24)]
        A.fill(
            path(q), sh=grad((x - r, 0), (x + r, 0), ['#4a2a38', '#a8645a', '#e89a6a', '#7a443e'], [0, 0.45, 0.7, 1])
        )
        A.c.drawPath(path(q), stroke(INK, 3))
        for i in range(4):
            y = y0 - h + 16 + i * 6.4
            A.line([(x - r - 2, y - 1), (x, y + 3.4), (x + r + 2, y - 1)], 5.2, INK, 1, sm=False)
            A.line([(x - r - 1, y - 1), (x, y + 3), (x + r + 1, y - 1)], 3.4, '#e8c890', 1, sm=False)
        s = [
            (x - r - 4, y0 - h + 5),
            (x - r - 1, y0 - h - 8),
            (x, y0 - h - 14),
            (x + r + 2, y0 - h - 7),
            (x + r + 4, y0 - h + 6),
            (x + 2, y0 - h + 9),
        ]
        A.fill(smooth(s), sh=grad((0, y0 - h - 14), (0, y0 - h + 9), ['#ffffff', '#ccd0ee']))
        A.c.drawPath(smooth(s), stroke(INK, 2.2))

    for x in (86, 432, 778):
        post(x, 46, 13)
    # the lantern post
    X = 1122
    A.line([(X, y0 + 30), (X, y0 - 176)], 15, INK, 1, sm=False)
    A.line([(X, y0 + 30), (X, y0 - 176)], 10, '#8a4c40', 1, sm=False)
    A.line([(X + 2, y0 + 30), (X + 2, y0 - 176)], 3, '#e8a070', 0.8, sm=False)
    A.line([(X + 6, y0 - 168), (X - 46, y0 - 168)], 11, INK, 1, sm=False)
    A.line([(X + 6, y0 - 168), (X - 46, y0 - 168)], 6.6, '#a8624a', 1, sm=False)
    A.blob(X - 42, y0 - 126, 150, 150, '#ffb048', 0.50, 1.0, mode=SCR)
    lx, ly = X - 42, y0 - 126
    A.line([(lx, y0 - 166), (lx, ly - 22)], 2.4, INK, 1, sm=False)
    q = [(lx - 14, ly - 20), (lx + 14, ly - 20), (lx + 19, ly + 18), (lx - 19, ly + 18)]
    A.fill(path(q), sh=grad((0, ly - 20), (0, ly + 18), ['#fff4c4', '#ffc65a', '#ff9a34']))
    A.c.drawPath(path(q), stroke(INK, 3.4))
    A.line([(lx, ly - 20), (lx, ly + 18)], 2.4, INK, 0.8, sm=False)
    A.fill(path([(lx - 19, ly - 20), (lx + 19, ly - 20), (lx, ly - 34)]), '#3a2438')
    A.fill(ell(lx, ly + 4, 5, 9), '#fffbe6')
    A.fill(
        smooth([(X - 52, y0 - 174), (X - 24, y0 - 182), (X + 12, y0 - 178), (X + 10, y0 - 171), (X - 50, y0 - 170)]),
        '#eef0ff',
    )

    # barrels, a basket of fish and a coil of rope
    def barrel(x, y, r, h):
        q = (
            spl([(x - r, y), (x - r * 1.16, y - h * 0.5), (x - r, y - h)]).tolist()
            + spl([(x + r, y - h), (x + r * 1.16, y - h * 0.5), (x + r, y)]).tolist()
        )
        A.fill(ell(x + 6, y + 3, r * 1.4, 8), '#150c22', 0.5, 4)
        A.fill(
            path(q), sh=grad((x - r, 0), (x + r, 0), ['#40243a', '#a05e4c', '#d88a5a', '#6a3a3e'], [0, 0.4, 0.66, 1])
        )
        A.c.drawPath(path(q), stroke(INK, 3))
        for v in (0.18, 0.80):
            A.line(
                [(x - r * 1.08, y - h * v), (x, y - h * v + 5), (x + r * 1.08, y - h * v)], 5.4, '#2c2038', 1, sm=False
            )
            A.line(
                [(x - r * 1.0, y - h * v - 0.6), (x, y - h * v + 4), (x + r * 1.0, y - h * v - 0.6)],
                1.8,
                '#a89cc0',
                0.8,
                sm=False,
            )
        A.fill(ell(x, y - h, r, r * 0.34), '#efe6f4')
        A.c.drawPath(ell(x, y - h, r, r * 0.34), stroke(INK, 2.6))

    barrel(988, y0 + 34, 26, 66)
    barrel(1042, y0 + 48, 24, 58)
    bx, by = 262, y0 + 44
    for i, (dx, a) in enumerate(((-24, -62), (-8, -84), (10, -72), (26, -50))):
        p, d = np.array([bx + dx, by - 28.0]), np.array([math.cos(math.radians(a)), math.sin(math.radians(a))])
        n = np.array([-d[1], d[0]])
        F = [
            p,
            p + d * 16 + n * 7,
            p + d * 34 + n * 3,
            p + d * 46 + n * 9,
            p + d * 46 - n * 9,
            p + d * 34 - n * 3,
            p + d * 16 - n * 7,
        ]
        A.fill(smooth(F), sh=grad(p, p + d * 46, ['#7f9cc0', '#e4f2fa']))
        A.c.drawPath(smooth(F), stroke(INK, 2.4))
    q = [(bx - 44, by - 32), (bx + 44, by - 32), (bx + 34, by + 4), (bx - 34, by + 4)]
    A.fill(path(q), sh=grad((bx - 40, 0), (bx + 40, 0), ['#6a3e38', '#d89a5c', '#8a5440']))
    A.c.drawPath(path(q), stroke(INK, 3))
    for i in range(1, 7):
        A.line([(bx - 44 + 88 * i / 7, by - 32), (bx - 34 + 68 * i / 7, by + 4)], 1.8, '#3a2030', 0.6, sm=False)
    for y in (by - 22, by - 10):
        A.line([(bx - 42, y), (bx, y + 3), (bx + 42, y)], 2.2, '#3a2030', 0.55, sm=False)
    for r in (36, 28, 20):
        A.c.drawPath(ell(622, y0 + 42, r, r * 0.42), stroke(INK, 8.4))
        A.c.drawPath(ell(622, y0 + 41, r, r * 0.42), stroke('#e0b87c', 5.4))
        A.c.drawPath(ell(622, y0 + 39.6, r, r * 0.42), stroke('#fff0cc', 1.4, 0.7))
    return rgbaf(A)


def boats():
    src = open(f'{ART}/world/ship.py').read()
    mark = 'for x in (-.16, .30):'
    i = src.index(mark)
    src = src[:i] + 'for x in ():' + src[i + len(mark) :]  # the oars are put away
    a, b = src.index('        if not ship.long: put(m, T + .02, TAN)'), src.index(
        "        for v0 in ((.74, .88) if ship.long"
    )
    src = src[:a] + '        SAILCLOTH(m, T, a, b, put, mixin)\n' + src[b:]
    src = src.replace("sys.path.insert(0, '/home/user/art/tools')", 'None').replace(
        "    m = base == INNER; q =", "    NEWWOOD(base == HULL, a, b, lam, put, mixin)\n    m = base == INNER; q =", 1
    )
    M = types.ModuleType('boat')
    M.__file__ = f'{ART}/world/ship.py'
    kind = [0]
    TEAL = ['#123c40', '#1f625f', '#3a8c80', '#6cb8a0', '#a8dcc0', '#dcf6e0']
    BLUE = ['#18244e', '#2c4684', '#4a74b4', '#86acd8', '#bcdaf0', '#eaf8ff']

    def patch(m, T, a, b, put, mixin, cx, cy, wx, wy, an, R):
        x, y = b - cx, a - cy
        c, s = math.cos(an), math.sin(an)
        u, v = (x * c + y * s) / wx, (-x * s + y * c) / wy
        e = np.maximum(np.abs(u), np.abs(v))
        q = m & (e < 1)
        put(q, T + 0.03, R)
        mixin(m & (e < 1.06), sstep(0.86, 0.96, e) * 0.8, '#5a2430')
        mixin(m & (e < 1.0), ((e > 0.80) & (e < 0.88) & (np.abs(((u + v) * 5) % 1 - 0.5) < 0.25)) * 0.8, '#fff4d8')

    def cloth(m, T, a, b, put, mixin):
        k = kind[0]
        RED, CREAM, TAN = M.RED, M.CREAM, M.TAN
        if k == 0:
            put(m, T + 0.02, TAN)
            patch(m, T, a, b, put, mixin, -0.42, 0.34, 0.30, 0.15, 0.14, RED)
            patch(m, T, a, b, put, mixin, 0.36, 0.60, 0.30, 0.17, -0.18, TEAL)
            patch(m, T, a, b, put, mixin, -0.30, 0.78, 0.20, 0.10, -0.1, CREAM)
        elif k == 1:
            put(m & (b < 0), T, RED)
            put(m & (b >= 0), T + 0.02, BLUE)
            mixin(m, sstep(0.035, 0.015, np.abs(b)) * 0.9, '#fff0cc')
            mixin(m, (np.abs(b) < 0.05) & (np.abs((a * 14) % 1 - 0.5) < 0.2), '#5a2430')
        elif k == 2:
            put(m, T + 0.04, CREAM)
            r = (np.abs(b) < 0.13) | (np.abs(a - 0.46) < 0.085)
            put(m & r, T, RED)
            mixin(
                m,
                sstep(0.045, 0.02, np.minimum(np.abs(np.abs(b) - 0.13), 9)) * (np.abs(a - 0.46) > 0.085) * 0.5,
                '#7a1c26',
            )
            for s in (-1, 1):
                u, v = (b * s - 0.24) / 0.22, (a - 0.40) / 0.11
                e = np.hypot(u, v * (1 + 0.5 * u))
                put(m & (e < 1), T + 0.10, RED)
                mixin(m & (e < 1.1), sstep(0.80, 1.0, e) * 0.8, '#5a1220')
            e = np.hypot(b / 0.09, (a - 0.44) / 0.06)
            put(m & (e < 1), T + 0.18, RED)
            mixin(m & (e < 1.15), sstep(0.8, 1, e) * 0.8, '#5a1220')
        else:
            put(m, T - 0.02, TAN)
            for q in (
                (-0.56, 0.26, 0.26, 0.14, 0.2, CREAM),
                (0.10, 0.22, 0.22, 0.12, -0.12, BLUE),
                (0.60, 0.44, 0.24, 0.15, 0.1, CREAM),
                (-0.18, 0.56, 0.28, 0.15, -0.08, RED),
                (-0.62, 0.76, 0.20, 0.12, 0.1, TEAL),
                (0.34, 0.80, 0.28, 0.11, -0.1, CREAM),
            ):
                patch(m, T, a, b, put, mixin, *q)
        for q in (-0.5, 0.5):
            mixin(m, sstep(0.03, 0.012, np.abs(b - q)) * 0.28, '#7a4a3a')

    def newwood(m, a, b, lam, put, mixin):
        if kind[0] != 3:
            return
        n = 4
        for i, x0, x1 in ((1, -0.55, 0.02), (2, 0.18, 0.62), (3, -0.30, 0.16), (3, 0.50, 0.80), (2, -0.80, -0.40)):
            q = m & (np.floor(b * n) == i) & (a > x0) & (a < x1)
            fr = b * n - i
            put(q, 0.56 + 0.34 * lam + 0.12 * fr, M.PALE)
            mixin(q, sstep(0.13, 0.03, np.minimum(fr, 1 - fr)) * 0.7, '#5a3420')
            mixin(q, sstep(0.012, 0.004, np.minimum(a - x0, x1 - a)) * 0.8, '#5a3420')
            mixin(
                q,
                ((np.abs(a - x0 - 0.02) < 0.008) | (np.abs(x1 - a - 0.02) < 0.008)) & (np.abs(fr - 0.5) < 0.16),
                '#3a2030',
            )

    M.SAILCLOTH, M.NEWWOOD = cloth, newwood
    exec(compile(src, 'ship.py', 'exec'), M.__dict__)
    size, mid, k, th, el = (440, 420), (206, 300), 74.0, 90 - 72, 33.0
    hulls, sails = [], []
    for i in range(4):
        kind[0] = i
        o = M.draw(th, k, False, 3, el, size=size, mid=mid, glow=0.8)
        hulls.append(M.over4(M.water(th, k, False, 3, el, size=size, mid=mid), o['hull']))
        sails.append(o['sail'])
    ship = M.Ship(False)
    e = math.radians(el)
    S = types.SimpleNamespace()
    at = lambda p: (
        lambda q: [
            round(mid[0] + q[0] * k),
            round(mid[1] + ship.zw * math.cos(e) * k - (q[1] * math.sin(e) + q[2] * math.cos(e)) * k),
        ]
    )(ship.at(np.array([p], float), th)[0])
    M.webp(np.concatenate([np.concatenate(hulls, 1), np.concatenate(sails, 1)], 0), OUT + 'boats.webp', 90)
    print(
        'boats',
        os.path.getsize(OUT + 'boats.webp') // 1024,
        'KB  frame',
        size,
        'middle',
        mid,
        'pot',
        o['pot'],
        'seats',
        [at(p) for p in ((-1.62, 0.05, 0.52), (-0.62, -0.20, 0.52), (0.42, 0.14, 0.52))],
        'stern',
        at((-2.3, 0, 0.9)),
        'bow',
        at((2.4, 0, 1.0)),
    )
    b = _I.open(OUT + 'boats.webp').convert('RGBA')
    q = _I.new('RGBA', b.size, (60, 120, 150, 255))
    q.alpha_composite(b)
    q.convert('RGB').save('/tmp/boats.jpg', quality=88)


if ONLY != 'boats':
    back()
if ONLY != 'sea':
    boats()
