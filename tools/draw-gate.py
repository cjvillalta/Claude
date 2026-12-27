"""draw-gate.py: the gate that stands across the road once all four halls burn. Two pictures of the same gate:
assets/scenes/gate.webp (1170 x 532) for the Hall tab, with the road in front of it. The week's giant, the band at his feet, the fires and the snow are drawn by the game (src/ui/gate.js).
assets/scenes/gate-tall.webp (1080 x 900, see-through under the snow) for the fight, where it stands behind the board and leaves the screen at the top (src/view/place.js).
Needs the painting tools of the art thread (/mnt/project-files/art/src)."""

import sys, os, math

ART = os.environ.get('ARTSRC', '/home/user/art2')
sys.path[:0] = [f'{ART}/ill', f'{ART}/tools']
from illplace import *
from PIL import Image as _I

SCR = skia.BlendMode.kScreen
INK = '#170b1a'
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/assets/scenes/'


def paint(W, H, FL, P0, P1, G0, G1, tops, tall):
    """FL: where the snow begins. P0, P1: inner edges of the posts. G0, G1: inner edges of the two leaves. tops: how high the wall is beside the gate and how much each trunk drops"""
    g = np.random.default_rng(11)
    A = Art(W, H, 1)
    mid = W / 2
    box = lambda x0, y0, x1, y1: path([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
    if not tall:  # the night, with northern light low over the hills on both sides
        A.fill(
            box(0, 0, W, H),
            sh=grad((0, 0), (0, FL), ['#0c1034', '#1c1c56', '#4a3078', '#a8587c', '#f0a08a'], [0, 0.36, 0.64, 0.86, 1]),
        )
        for _ in range(120):
            A.fill(
                ell(g.uniform(0, W), 250 * g.random() ** 1.3, *(2 * [g.uniform(0.8, 2)])), '#fff2d8', g.uniform(0.4, 1)
            )
        N = Art(W, H, 1)
        for k, (y0, c, a) in enumerate(((190, '#5ff0b8', 0.60), (150, '#6aa8ff', 0.34))):
            x = np.linspace(-30, W + 30, 90)
            y = y0 + 26 * np.sin(x / 120 + k * 1.7)
            up = 120 + 36 * np.sin(x / 90 + k)
            for i in range(89):
                N.fill(
                    path(
                        [
                            (x[i], y[i]),
                            (x[i + 1], y[i + 1]),
                            (x[i + 1] + 4, y[i + 1] - up[i + 1]),
                            (x[i] + 4, y[i] - up[i]),
                        ]
                    ),
                    sh=grad(
                        (0, y[i]), (0, y[i] - up[i]), [c, c], None, [a * (0.4 + 0.6 * math.sin(i * 0.4 + k) ** 2), 0]
                    ),
                )
        A.put(gblur(rgbaf(N), 5), 0, 0)

    # the wall: whole trunks side by side, lit from the gate
    def cap(x, w, top):
        return smooth(
            [
                (x + 2, top + w * 0.95),
                (x + w * 0.5, top - 9),
                (x + w - 2, top + w * 0.95),
                (x + w * 0.72, top + w * 0.78),
                (x + w * 0.5, top + w * 0.98),
                (x + w * 0.26, top + w * 0.74),
            ]
        )

    def trunk(x, w, top, near):
        p = path([(x, FL + 26), (x, top + w * 0.9), (x + w * 0.5, top), (x + w, top + w * 0.9), (x + w, FL + 26)])
        a, b = (x + w, x) if x < mid else (x, x + w)
        q = lerp(0.25, 1, near)
        C = lambda c: '#' + ''.join(
            f'{int(np.clip(v, 0, 1) * 255):02x}' for v in hexc(c) * q + hexc('#2a1c44') * (1 - q)
        )
        A.fill(p, sh=grad((a, 0), (b, 0), [C('#e09a5c'), C('#9a5a3e'), C('#54303a'), C('#2c1a30')], [0, 0.22, 0.62, 1]))
        with A.clip(p):
            for _ in range(int(w / 5 * (2 if tall else 1))):
                X = x + g.uniform(3, w - 3)
                Y = g.uniform(top, FL - 60)
                A.line(
                    [(X, Y), (X + g.normal(0, 2), Y + g.uniform(30, 110)), (X, Y + g.uniform(120, 240))],
                    [0.3, 2.2, 0.3],
                    INK,
                    0.5,
                    0.3,
                )
            A.fill(
                box(x, FL - 60, x + w, FL + 26),
                sh=grad((0, FL - 60), (0, FL + 20), ['#c8c0e4', '#c8c0e4'], al=[0, 0.42]),
            )
        A.c.drawPath(p, stroke(INK, 4))
        A.fill(cap(x, w, top), sh=grad((0, top - 9), (0, top + w), ['#ffffff', '#b4b8e4']))
        A.c.drawPath(cap(x, w, top), stroke(INK, 3))

    n = int(math.ceil((P0 - 74) / 58)) + 1
    r = 47
    for i in range(n):
        w = 60
        trunk(P0 - r * 2 + 48 - (i + 1) * (w - 2) - 20, w, tops[0] + i * tops[1] + g.uniform(-8, 8), 1 - i / (n - 0.6))
        trunk(P1 + r * 2 - 28 + i * (w - 2), w, tops[0] + i * tops[1] + g.uniform(-8, 8), 1 - i / (n - 0.6))
    for y in np.arange(FL - 56, tops[0] + n * tops[1] + 60, -134):
        for x0, x1, s in ((0, P0 - 40, 1), (P1 + 40, W, -1)):
            q = box(x0, y, x1, y + 19)
            A.fill(q, sh=grad((x1 if s > 0 else x0, 0), (x0 if s > 0 else x1, 0), ['#a49cb8', '#5a5270', '#2c2440']))
            A.c.drawPath(q, stroke(INK, 3.4))
            [A.fill(ell(X, y + 9.5, 4, 4), '#e8dcc8', 0.85) for X in np.arange(x0 + 26, x1, 58)]
    # behind the gate: a hall with no end to it, all warm light
    gap = box(P0, -4, P1, FL + 8)
    hi = 1.9 if tall else 1.0
    with A.clip(gap):
        A.fill(
            gap,
            sh=rgrad(
                mid,
                FL - 56,
                420 * (1.35 if tall else 1),
                ['#fff0bc', '#ffc868', '#e8823c', '#8c3a3c', '#3a1a3c'],
                [0, 0.22, 0.48, 0.78, 1],
            ),
        )
        B = Art(W, H, 1)
        ks = (G1 - G0) / 362
        for k, (d, a) in enumerate(((52, 0.30), (88, 0.42), (132, 0.56), (188, 0.72))):
            d *= ks
            w = 9 + k * 8
            for s in (-1, 1):
                X = mid + s * d
                B.fill(box(X - w / 2, 0, X + w / 2, FL - 34 + k * 8), '#7a2e34', a)
                B.line([(X - s * w * 0.3, 0), (X - s * w * 0.3, FL - 36 + k * 8)], 2 + k, '#ffe0a0', a * 0.8, sm=False)
            y = FL - (238 + k * 30) * hi
            B.fill(box(mid - d - w, y, mid + d + w, y + 8 + k * 5), '#7a2e34', a)
        for k in range(3):
            for s in (-1, 1):
                X, Y = mid + s * (68 + k * 42) * ks, FL - (188 + k * 22) * hi
                B.line([(X, 0), (X, Y)], 1.6, '#5a2030', 0.7, sm=False)
                B.blob(X, Y + 8, 22 + k * 7, 22 + k * 7, '#fff4c8', 0.75, 1)
                B.fill(ell(X, Y + 8, 6 + k * 2, 8 + k * 2.4), '#fffbe4')
        A.put(gblur(rgbaf(B), 2.2), 0, 0)
        A.fill(box(P0, FL - 44, P1, FL + 10), sh=grad((0, FL - 44), (0, FL + 10), ['#ffe2a0', '#f0a45c'], al=[0, 0.85]))

    # the two leaves, swung in. Each plank is a tree
    def leaf(s):
        X0, X1 = (P0 + 20, G0) if s < 0 else (P1 - 20, G1)
        bot = lambda x: FL + 8 - abs(x - X0) * 0.16
        m = 4
        ed = [lerp(X0, X1, (i / m) ** 0.84) for i in range(m + 1)]
        eye = FL - 156
        for i in range(m):
            a, b = ed[i], ed[i + 1]
            q = path([(a, -40), (b, -40), (b, bot(b)), (a, bot(a))])
            A.fill(
                q,
                sh=grad(
                    (a, 0),
                    (b, 0),
                    ['#4a2434', '#7c4438', '#a8623e'] if i < m - 1 else ['#7c4438', '#c87c48', '#ffd894'],
                ),
            )
            with A.clip(q):
                [
                    A.line(
                        [
                            (X := lerp(a, b, g.uniform(0.1, 0.9)), Y := g.uniform(0, FL - 76)),
                            (X + g.normal(0, 1), Y + g.uniform(20, 90)),
                        ],
                        [0.3, 1.8, 0.3],
                        INK,
                        0.6,
                        0.3,
                        sm=False,
                    )
                    for _ in range(18 if tall else 9)
                ]
            A.c.drawPath(q, stroke(INK, 3.4))
        for y in np.arange(FL - 52, 30, -118):
            t = lambda u: y - (y - eye) * 0.07 * u
            q = path([(X0, y - 11), (X1, t(1) - 8), (X1, t(1) + 8), (X0, y + 11)])
            A.fill(q, sh=grad((0, y - 11), (0, y + 11), ['#bab0cc', '#6a607e', '#362c48']))
            A.c.drawPath(q, stroke(INK, 3))
            [A.fill(ell(lerp(X0, X1, u), t(u), 3.4, 4), '#fff0d4', 0.9) for u in (0.16, 0.42, 0.66, 0.88)]
        X, Y = lerp(X0, X1, 0.74), FL - 120
        [A.c.drawPath(ell(X, Y + 22, 13, 24), stroke(c, w)) for c, w in ((INK, 12), ('#8c829e', 7.4), ('#efe6f4', 2))]
        A.fill(ell(X, Y - 2, 9, 10), INK)
        A.fill(ell(X, Y - 2, 6, 7), '#c8bcd4')

    leaf(-1)
    leaf(1)

    # the posts, carved the way they do it at home, only bigger. s: the side away from the light
    def post(x, s):
        yb = FL + 20
        b = box(x - r, -6, x + r, yb)
        lit = (x - s * r, x + s * r)
        A.fill(b, sh=grad((lit[0], 0), (lit[1], 0), ['#ffbc6c', '#b8683e', '#6a3232', '#2e1628'], [0, 0.16, 0.58, 1]))
        y = np.linspace(-20, yb - 40, int(FL * 0.9))
        ph = (yb - y) / 44
        am = r * 0.56
        with A.clip(b):
            A.fill(
                box(x - r * 0.78, -6, x + r * 0.78, yb),
                sh=grad((lit[0], 0), (lit[1], 0), ['#a03a34', '#642434', '#301228']),
                a=0.95,
            )
            Q = lambda q: np.stack([x + am * np.cos(ph + q * np.pi), y], 1)
            for q in (0, 1):
                A.line(Q(q), 22, INK, 1, 0, sm=False)
            for q in (0, 1):
                A.line(Q(q), 15, '#d89a54', 1, 0, sm=False)
                A.line(Q(q) - [s * 3, 0], 4.6, '#ffe6ac', 0.9, 0.4, sm=False)
            for j in range(int(ph.max() / np.pi) + 2):
                yy = yb - 44 * (j * np.pi + np.pi / 2)
                sg = 1 if j % 2 else -1
                t = np.linspace(-0.5, 0.5, 14)
                q = np.stack([x + sg * am * np.sin(t), yy + t * 44], 1)
                A.line(q, 24, INK, 1, 0, sm=False)
                A.line(q, 15, '#d89a54', 1, 0, sm=False)
                A.line(q - [s * 3, 0], 4.6, '#ffe6ac', 0.9, 0.4, sm=False)
                A.fill(ell(x, yb - 44 * j * np.pi, 7, 7), '#f8e2b4')
                A.c.drawPath(ell(x, yb - 44 * j * np.pi, 7, 7), stroke(INK, 2))
            for yy in np.arange(FL - 88, 20, -142):
                A.fill(
                    box(x - r, yy - 14, x + r, yy + 14),
                    sh=grad((lit[0], 0), (lit[1], 0), ['#ffe09a', '#d0903f', '#6a3a28']),
                )
                [A.line([(x - r, yy + d), (x + r, yy + d)], 3.2, INK, 1, 0, sm=False) for d in (-14, 14)]
                A.line(
                    np.stack([np.linspace(x - r + 4, x + r - 4, 15), yy + np.where(np.arange(15) % 2, -6, 6)], 1),
                    3,
                    '#8a4a28',
                    0.9,
                    0,
                    sm=False,
                )
        A.c.drawPath(b, stroke(INK, 4.4))
        f = path(
            [
                (x - r - 13, yb + 14),
                (x - r - 13, yb - 22),
                (x - r - 3, yb - 34),
                (x + r + 3, yb - 34),
                (x + r + 13, yb - 22),
                (x + r + 13, yb + 14),
            ]
        )
        A.fill(f, sh=grad((lit[0] - s * 13, 0), (lit[1] + s * 13, 0), ['#ffb668', '#a05a3a', '#381a2a']))
        A.line(
            np.stack([np.linspace(x - r - 8, x + r + 8, 15), yb - 8 + np.where(np.arange(15) % 2, -7, 7)], 1),
            3.4,
            '#ffe0a0',
            0.9,
            0,
            sm=False,
        )
        A.c.drawPath(f, stroke(INK, 4))

    post(P0 - 22, -1)
    post(P1 + 22, 1)
    # snow at its foot
    k0 = P0 + 30
    k1 = P1 - 30
    top = [
        (-20, FL + 26),
        (k0 * 0.28, FL + 14),
        (k0 * 0.62, FL + 24),
        (k0 * 0.84, FL + 16),
        (k0, FL + 10),
        (lerp(k0, mid, 0.45), FL + 4),
        (mid, FL + 2),
        (lerp(k1, mid, 0.45), FL + 4),
        (k1, FL + 10),
        (W - k0 * 0.78, FL + 16),
        (W - k0 * 0.53, FL + 26),
        (W - k0 * 0.25, FL + 13),
        (W + 20, FL + 24),
    ]
    S = spl(top)
    if tall:  # only a drift. The road itself is drawn by the game
        D = Art(W, H, 1)
        D.fill(
            path(np.r_[S, [(W + 20, FL + 74), (-20, FL + 74)]]),
            sh=grad((0, FL), (0, FL + 70), ['#d8d4f4', '#a8a8dc', '#8c8cc8'], [0, 0.4, 1], [1, 0.8, 0]),
        )
        D.fill(
            path(np.r_[spl(top[3:10]), [(P1 + 40, FL + 74), (P0 - 40, FL + 74)]]),
            sh=grad((0, FL), (0, FL + 70), ['#fff2c4', '#ffd890', '#ffce80'], [0, 0.5, 1], [1, 0.8, 0]),
        )
        D.line(S, 5, '#ffffff', 0.8, 0.8, sm=False)
        im = rgbaf(A)
        im = im * 1.0
        d = rgbaf(D)
        a = im[..., 3:]
        cut = np.zeros((H, W, 1), np.float32)
        K = Art(W, H, 1)
        K.fill(path(np.r_[S, [(W + 20, -20), (-20, -20)]]), '#ffffff')
        cut = rgbaf(K)[..., 3:]
        im = im * cut
        L = Art(W, H, 1)
        L.blob(mid, FL - 100, 420, 420, '#ff9c48', 0.40, 1.0)
        im[..., :3] = im[..., 3:] - (im[..., 3:] - im[..., :3]) * (1 - rgbaf(L)[..., :3])
        im = im * (1 - d[..., 3:]) + d
        top_ = np.linspace(0, 1, H)[:, None, None]
        dark = np.clip(1 - top_ / 0.55, 0, 1) * 0.46
        im[..., :3] = im[..., :3] * (1 - dark) + hexc('#140a28') * dark * im[..., 3:]
        out = np.dstack([np.where(im[..., 3:] > 1e-4, im[..., :3] / np.maximum(im[..., 3:], 1e-4), 0), im[..., 3]])
        out = (np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8)
        f = OUT + 'gate-tall.webp'
        _I.fromarray(out, 'RGBA').save(f, quality=84, method=5, alpha_quality=75)
        print(f, os.path.getsize(f) // 1024, 'KB')
        return
    sn = path(np.r_[S, [(W + 20, H + 10), (-20, H + 10)]])
    A.fill(sn, sh=grad((0, FL), (0, H), ['#b8b4e0', '#8488c4', '#5a5c9c', '#3e3c74'], [0, 0.3, 0.7, 1]))
    A.line(S, 5, '#ffffff', 0.75, 0.8, sm=False)
    with A.clip(sn):  # and the light lying on it in a long door shape
        L = Art(W, H, 1)
        L.fill(
            path([(G0 + 6, FL - 2), (G1 - 6, FL - 2), (1010, H + 10), (160, H + 10)]),
            sh=grad((0, FL), (0, H), ['#fff2c4', '#ffce80', '#f2935c'], [0, 0.4, 1], [1, 0.85, 0.5]),
        )
        A.put(gblur(rgbaf(L), 5), 0, 0)
        for _ in range(26):
            X, Y = g.uniform(0, W), g.uniform(FL + 24, H)
            w = g.uniform(30, 120)
            u = abs(X - 585) < 190 + (Y - FL) * 1.3
            A.line(
                spl([(X - w, Y + 4), (X, Y - 5), (X + w, Y + 4)]),
                [0.3, 3.4, 0.3],
                '#fff8e0' if u else '#d4d4f4',
                0.55 if u else 0.34,
                1.2,
            )
        for i in range(9):
            t = i / 8
            X, Y = 585 + 26 * (1 if i % 2 else -1) * lerp(0.4, 1.3, t) - 40 * t, lerp(FL + 38, H + 4, t**1.2)
            A.fill(ell(X, Y, lerp(5, 15, t), lerp(2.4, 7, t)), '#a9775c', 0.42, 1.4)
    for bx, by, k in ((116, 440, 1.0), (1046, 452, 1.1)):  # drifts and stones at the side of the road
        for dx, dy, rx, ry in ((-46, 8, 42, 27), (34, 12, 36, 23), (-4, -16, 32, 24)):
            q = smooth(
                [
                    (
                        bx + dx * k + rx * k * math.cos(a) * g.uniform(0.86, 1.1),
                        by + dy * k + ry * k * math.sin(a) * g.uniform(0.86, 1.1),
                    )
                    for a in np.linspace(0, 2 * math.pi, 9)[:-1]
                ]
            )
            lx = bx + (60 if bx < 585 else -60)
            A.fill(q, sh=rgrad(lx, by - 20, 110 * k, ['#c8a4a8', '#6c6090', '#342c58']))
            A.c.drawPath(q, stroke(INK, 3.2))
            A.fill(ell(bx + dx * k, by + (dy - ry * 0.78) * k, rx * 0.78 * k, ry * 0.34 * k), '#f4f2ff', 0.95)
    im = rgbaf(A)[..., :3]
    K = Art(W, H, 1)
    K.blob(585, 250, 330, 330, '#ff9c48', 0.42, 1.0, mode=SCR)
    K.blob(585, FL + 10, 420, 80, '#ffd890', 0.30, 1.0, mode=SCR)
    im = 1 - (1 - im) * (1 - rgbaf(K)[..., :3])
    K = Art(W, H, 1)
    K.fill(box(0, 0, W, 90), sh=grad((0, 0), (0, 90), ['#0c0824', '#0c0824'], al=[0.5, 0]))
    K.blob(-30, 420, 190, 330, '#0c0a2c', 0.5, 1.0)
    K.blob(W + 30, 420, 190, 330, '#0c0a2c', 0.5, 1.0)
    im = over(im, rgbaf(K))
    im = np.clip(im + cv2.resize(g.normal(0, 0.008, (H // 2, W // 2, 1)).astype(np.float32), (W, H))[..., None], 0, 1)
    im = (im * 255 + 0.5).astype(np.uint8)
    f = OUT + 'gate.webp'
    _I.fromarray(im).save(f, quality=86, method=5)
    print(f, os.path.getsize(f) // 1024, 'KB')


if __name__ == '__main__':
    paint(1170, 532, 356, 292, 878, 404, 766, (8, 17), False)
    paint(1080, 900, 820, 188, 892, 262, 818, (290, 34), True)
