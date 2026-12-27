"""draw-stall.py: Kraka behind her stall in the yard at Vaka, for the top of the shop. Needs the painting tools of the art thread (/mnt/project-files/art/src) and Kraka's portrait (assets/people/kraka.webp).
Writes assets/scenes/stall.webp (1170 x 620)."""

import sys, os, math

ART = os.environ.get('ARTSRC', '/home/user/art2')
sys.path[:0] = [f'{ART}/ill', f'{ART}/tools']
from illplace import *
from PIL import Image as _I

W, H = 1170, 620
INK = '#170b1a'
SCR = skia.BlendMode.kScreen
g = np.random.default_rng(8)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
box = lambda x0, y0, x1, y1: path([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
im = np.zeros((H, W, 3), np.float32)


def put(A):
    global im
    im = over(im, rgbaf(A))


def out(A, p, w=3.6):
    A.c.drawPath(p, stroke(INK, w))


# the yard at night: far roofs under snow with lit doors
A = Art(W, H, 1)
A.fill(box(0, 0, W, H), sh=grad((0, 0), (0, 470), ['#0f1238', '#252562', '#4c3a80', '#8c5480'], [0, 0.4, 0.74, 1]))
for _ in range(90):
    A.fill(ell(g.uniform(0, W), g.uniform(60, 300), *(2 * [g.uniform(0.8, 2)])), '#fff2d8', g.uniform(0.3, 0.9))
for x, w, h, y in ((-60, 420, 170, 452), (330, 300, 120, 440), (640, 260, 110, 440), (850, 420, 180, 452)):
    A.fill(
        path([(x + w * 0.12, y), (x + w * 0.12, y - h * 0.42), (x + w * 0.88, y - h * 0.42), (x + w * 0.88, y)]),
        '#2c1c3c',
    )
    r = smooth(
        [
            (x, y - h * 0.34),
            (x + w * 0.24, y - h * 0.72),
            (x + w * 0.5, y - h),
            (x + w * 0.76, y - h * 0.72),
            (x + w, y - h * 0.34),
            (x + w * 0.5, y - h * 0.56),
        ]
    )
    A.fill(r, sh=grad((0, y - h), (0, y - h * 0.3), ['#dcdcf8', '#8488c4']))
    q = box(x + w * 0.44, y - h * 0.34, x + w * 0.56, y)
    A.fill(q, '#ffb860')
    A.blob(x + w * 0.5, y - h * 0.1, w * 0.3, h * 0.36, '#ff9c48', 0.5, 1)
A.fill(box(0, 440, W, H), sh=grad((0, 440), (0, H), ['#a4a4dc', '#5c5c9c']))
put(A)
im = gblur(im, 3)
# the back of the stall: a rail with things hung on it
A = Art(W, H, 1)
A.fill(box(96, 150, 1074, 560), sh=grad((0, 150), (0, 560), ['#3a1c30', '#4c2838', '#2c1628']))
for i in range(16):
    x = 96 + i * 62
    A.line([(x, 150), (x + g.uniform(-2, 2), 560)], 3, INK, 0.7, sm=False)
    A.line([(x + 4, 150), (x + 4, 560)], 1.6, '#c07848', 0.30, sm=False)
A.line([(96, 214), (1074, 214)], 15, INK, 1, sm=False)
A.line([(96, 213), (1074, 213)], 9, '#b8743c', 1, sm=False)
A.line([(96, 210), (1074, 210)], 2.4, '#ffd08a', 0.8, sm=False)


def hook(x, l):
    A.line([(x, 214), (x, 214 + l)], 3, INK, 1, sm=False)


for x, c, d in ((176, '#5c8c5c', 0), (232, '#a4587c', 1), (288, '#7c9c54', 2)):  # herbs
    hook(x, 22)
    for i in range(9):
        a = lerp(-0.42, 0.42, i / 8)
        A.line(
            spl([(x, 234), (x + 34 * math.sin(a), 270), (x + 62 * math.sin(a), 306 + 8 * math.cos(i * 2))]),
            [2, 7, 2],
            INK,
            1,
        )
        A.line(
            spl([(x, 234), (x + 34 * math.sin(a), 270), (x + 62 * math.sin(a), 304 + 8 * math.cos(i * 2))]),
            [1, 4, 1],
            c,
            1,
        )
    A.fill(box(x - 9, 232, x + 9, 244), '#e8c48c')
    out(A, box(x - 9, 232, x + 9, 244), 2.6)
for x, c in ((884, '#b03a34'), (948, '#f0deb8'), (1012, '#2f7f80')):  # mittens
    hook(x, 14)
    m = smooth([(x - 17, 232), (x + 17, 232), (x + 20, 272), (x + 13, 300), (x - 12, 302), (x - 22, 276)])
    A.fill(m, c)
    out(A, m)
    q = smooth([(x + 15, 250), (x + 33, 254), (x + 33, 274), (x + 16, 276)])
    A.fill(q, c)
    out(A, q, 3)
    q = box(x - 20, 226, x + 20, 242)
    A.fill(q, '#fff4dc')
    out(A, q, 3)
    A.line([(x - 12, 268), (x - 4, 260), (x + 4, 268), (x + 12, 260)], 3, '#fff4dc', 0.9, sm=False)
put(A)
# Kraka
K = _I.open(f'{ROOT}/assets/people/kraka.webp').convert('RGBA')
s = 0.80
K = K.resize((round(K.width * s), round(K.height * s)), _I.LANCZOS)
k = np.array(K).astype(np.float32) / 255
k[..., :3] *= k[..., 3:]
X, Y = 585 - K.width // 2, 62
glow = Art(W, H, 1)
glow.blob(585, 300, 330, 300, '#ff9c48', 0.42, 1.0)
im = 1 - (1 - im) * (1 - rgbaf(glow)[..., :3])
h = min(H - Y, K.height)
im[Y : Y + h, X : X + K.width] = im[Y : Y + h, X : X + K.width] * (1 - k[:h, :, 3:]) + k[:h, :, :3]
# the counter and what lies on it
A = Art(W, H, 1)
T0 = 506
A.fill(box(40, T0 + 22, 1130, H + 4), sh=grad((0, T0), (0, H), ['#7c4634', '#4c2834', '#2a1628']))
for i in range(13):
    x = 40 + i * 91
    A.line([(x, T0 + 30), (x, H)], 3.4, INK, 0.85, sm=False)
    A.line([(x + 4, T0 + 30), (x + 4, H)], 1.8, '#e09a5c', 0.4, sm=False)
t = path([(18, T0), (1152, T0), (1160, T0 + 30), (10, T0 + 30)])
A.fill(t, sh=grad((0, T0), (0, T0 + 30), ['#f0b070', '#b86c40', '#7c4434']))
[
    A.line(
        [(X := g.uniform(20, 1040), Y_ := g.uniform(T0 + 5, T0 + 26)), (X + g.uniform(50, 110), Y_)],
        [0.3, 2, 0.3],
        '#6a3428',
        0.7,
        0.3,
    )
    for _ in range(26)
]
out(A, t, 4)


def soft(x, w):
    A.blob(x, T0 + 8, w, 9, '#2a1020', 0.6, 0.8)


for i in range(3):  # three boots, all of them left ones
    x = 118 + i * 58
    c = ('#8a4a2c', '#5c3a4e', '#6e5230')[i]
    soft(x - 4, 30)
    b = smooth(
        [
            (x - 9, 424),
            (x + 19, 424),
            (x + 21, 470),
            (x + 20, T0 + 7),
            (x - 30, T0 + 7),
            (x - 40, T0 - 6),
            (x - 34, T0 - 18),
            (x - 12, 480),
        ]
    )
    A.fill(b, sh=grad((x - 30, 0), (x + 22, 0), [c, '#2c1420']))
    out(A, b)
    f = smooth([(x - 13, 418), (x + 23, 418), (x + 25, 438), (x + 8, 432), (x + 2, 441), (x - 6, 433), (x - 15, 439)])
    A.fill(f, '#f4e6cc')
    out(A, f, 3)
x = 318
soft(x, 44)
jar = smooth(
    [
        (x - 26, 398),
        (x + 26, 398),
        (x + 40, 420),
        (x + 42, 490),
        (x + 34, T0 + 8),
        (x - 34, T0 + 8),
        (x - 42, 490),
        (x - 40, 420),
    ]
)  # a jar of her feathers. Not for sale
for i in range(11):
    a = lerp(-0.42, 0.42, i / 10)
    x0, y0, x1, y1 = x + 20 * a, T0 - 4, x + 88 * a, 344 + 90 * abs(a)
    q = ribbon([(x0, y0), ((x0 + x1) / 2 + 5, (y0 + y1) / 2), (x1, y1)], [2, 15, 13, 1])
    A.fill(q, '#1c1a3c' if i % 2 else '#2c2a5c')
    out(A, q, 2.4)
    A.line([(x0, y0), ((x0 + x1) / 2 + 5, (y0 + y1) / 2), (x1, y1)], [2, 1.4, 0.4], '#8c94d8', 0.9)
A.fill(jar, '#bfe0ec', 0.26)
A.line([(x - 31, 424), (x - 32, 488)], [1, 6, 1], '#ffffff', 0.8, 1)
out(A, jar, 3.6)
q = box(x - 30, 390, x + 30, 402)
A.fill(q, '#e8d8b4')
out(A, q, 3)
tag = path([(x - 32, 444), (x + 32, 444), (x + 32, 478), (x - 32, 478)])
A.fill(tag, '#f4e4c0')
out(A, tag, 3)
A.line([(x - 15, 452), (x + 15, 470)], 5.4, '#b03028', 1, sm=False)
A.line([(x + 15, 452), (x - 15, 470)], 5.4, '#b03028', 1, sm=False)
x = 826
soft(x, 62)
c = smooth(
    [(x - 64, T0 + 6), (x - 58, 474), (x - 20, 462), (x + 20, 462), (x + 58, 474), (x + 64, T0 + 6), (x, T0 + 11)]
)
A.fill(c, sh=grad((0, 460), (0, T0 + 8), ['#d8483c', '#8c2434', '#4c1428']))
out(A, c)
A.line(spl([(x - 46, 480), (x, 473), (x + 46, 480)]), [1, 3, 1], '#ffb09c', 0.8, 1)  # the Ring, on its cushion
A.blob(x, 436, 92, 78, '#ffd27a', 0.55, 1)
rr = 33
[
    A.c.drawPath(ell(x, 434, rr, rr * 1.06), stroke(cc, w))
    for cc, w in ((INK, 19), ('#d8922c', 12), ('#ffd668', 7), ('#fff6cc', 2.4))
]
for i in range(8):
    a = i / 8 * 2 * math.pi
    A.line(
        [
            (x + (rr - 5) * math.cos(a), 434 + (rr - 5) * 1.06 * math.sin(a)),
            (x + (rr + 5) * math.cos(a + 0.16), 434 + (rr + 5) * 1.06 * math.sin(a + 0.16)),
        ],
        2,
        '#8c4c1c',
        0.9,
        sm=False,
    )
x = 1000
soft(x, 74)
q = smooth([(x - 76, T0 + 6), (x - 72, 486), (x + 66, 482), (x + 74, T0 + 6)])
b0 = path([(x - 74, 486), (x + 60, 480), (x + 72, 492), (x + 72, T0 + 7), (x - 74, T0 + 7)])
A.fill(b0, sh=grad((x - 74, 0), (x + 72, 0), ['#5c2c54', '#3a1c40']))
A.fill(box(x - 70, 492, x + 66, T0 + 2), '#f0e0bc')
[A.line([(x - 70, y), (x + 66, y)], 1.2, '#a88c6c', 0.8, sm=False) for y in (496, 500, 504)]
out(A, b0)
A.line([(x + 6, 484), (x + 50, 392)], [3, 3, 2], INK, 1)
q = ribbon([(x + 22, 452), (x + 44, 412), (x + 78, 372)], [2, 20, 1])
A.fill(q, '#2c2a5c')
out(A, q, 2.6)
A.line([(x + 8, 482), (x + 44, 412), (x + 78, 372)], [2, 1.6, 0.4], '#aab0e8', 0.95)
put(A)
# posts and the striped cloth over it all, with small lamps
A = Art(W, H, 1)
for x, s in ((68, 1), (1102, -1)):
    q = box(x - 21, 90, x + 21, H + 4)
    A.fill(q, sh=grad((x + s * 21, 0), (x - s * 21, 0), ['#ffbc74', '#a8603c', '#3c1c2c'], [0, 0.3, 1]))
    out(A, q, 4)
    for y in (196, 340):
        q = box(x - 23, y, x + 23, y + 20)
        A.fill(q, sh=grad((x + s * 23, 0), (x - s * 23, 0), ['#ffe09a', '#c08038', '#5c3024']))
        out(A, q, 3)
n = 13
X = np.linspace(-14, W + 14, n + 1)
for i in range(n):
    a, b = X[i], X[i + 1]
    q = path(
        np.r_[
            [(lerp(120, W - 120, i / n), -6), (lerp(120, W - 120, (i + 1) / n), -6), (b, 96)],
            spl([(b, 96), (lerp(b, a, 0.22), 132), (lerp(a, b, 0.5), 143), (lerp(a, b, 0.22), 132), (a, 96)]),
        ]
    )
    c = ('#7c2c4c', '#f4e2bc')[i % 2]
    d = ('#4c1836', '#c4a084')[i % 2]
    A.fill(q, sh=grad((0, 0), (0, 140), [d, c, c, d], [0, 0.5, 0.8, 1]))
    out(A, q, 3.6)
A.line([(-14, 96), (W + 14, 96)], 3, INK, 0.55, sm=False)
A.fill(box(0, 143, W, 184), sh=grad((0, 143), (0, 184), ['#12081c', '#12081c'], al=[0.34, 0]))
L = spl([(68, 150), (320, 186), (585, 150), (850, 186), (1102, 150)])
A.line(L, 2.6, INK, 1, sm=False)
for u in (0.12, 0.25, 0.38, 0.62, 0.75, 0.88):
    x, y = L[int(u * (len(L) - 1))]
    A.blob(x, y + 20, 46, 46, '#ffb860', 0.8, 1)
    q = smooth([(x - 9, y + 8), (x + 9, y + 8), (x + 12, y + 22), (x + 7, y + 34), (x - 7, y + 34), (x - 12, y + 22)])
    A.fill(q, sh=grad((0, y + 6), (0, y + 34), ['#fff6d0', '#ffc860', '#e8803c']))
    out(A, q, 2.6)
put(A)
K = Art(W, H, 1)
K.blob(585, 420, 620, 260, '#ff9c48', 0.22, 1.0, mode=SCR)
im = 1 - (1 - im) * (1 - rgbaf(K)[..., :3])
K = Art(W, H, 1)
K.blob(-20, 330, 150, 400, '#0c0820', 0.5, 1)
K.blob(W + 20, 330, 150, 400, '#0c0820', 0.5, 1)
im = over(im, rgbaf(K))
for _ in range(60):
    x, y, r = g.uniform(0, W), g.uniform(120, H), g.uniform(1.4, 3.4)
    cv2.circle(im, (int(x), int(y)), 0, (1, 1, 1), max(1, int(r)), cv2.LINE_AA) if x < 110 or x > 1060 else None
im = np.clip(im, 0, 1)
im = (im * 255 + 0.5).astype(np.uint8)
f = f'{ROOT}/assets/scenes/stall.webp'
_I.fromarray(im).save(f, quality=86, method=5)
print(f, os.path.getsize(f) // 1024, 'KB')
_I.fromarray(im).save('/tmp/stall.png')
