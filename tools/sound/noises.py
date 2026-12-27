"""noises.py: every short sound in the game, worked out in numbers with the instruments of band.py and laid one after the other in assets/sound/noises.mp3.
src/data/noises.js says where each one is and how loud. Most have a few versions, and platform/audio.js takes a different one each time, so a fight doesn't tick like a clock.
Anything with a note in it uses only D and G: those two belong to the scales of all six tunes, so a horn never clashes with the music.
noises.py [--look]: --look also draws every sound to /tmp/snd/noises.png"""

import sys, os, json, subprocess
import numpy as np
from scipy.signal import stft, istft, fftconvolve

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import band as B
from band import SR, hz, rise, band, low, high, modes, edges

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = f'{ROOT}/assets/sound/noises.mp3'
R = np.random.default_rng(41)
B.rng = np.random.default_rng(42)


# ---------- what the sounds are built from ----------
def T(sec):
    return np.arange(int(SR * sec)) / SR


def white(sec):
    return R.normal(0, 1, int(SR * sec))


def mix(*parts):
    """parts: (sound, when in seconds, how much)"""
    n = max(int(w * SR) + len(x) for x, w, _ in parts)
    out = np.zeros(n)
    for x, w, g in parts:
        i = int(w * SR)
        out[i : i + len(x)] += x * g
    return out


def top(x):
    return x / (np.abs(x).max() + 1e-9)


def thump(f0, f1, sec, fall=0.03, decay=0.06):
    """a body or a drum giving under a blow: a low note that drops at once"""
    t = T(sec)
    return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / fall)) / SR) * np.exp(-t / decay) * rise(t, 0.002)


def crack(sec, f, q, decay, attack=0.0006):
    """a short burst of noise around one height"""
    t = T(sec)
    return top(band(white(sec), f, q) * np.exp(-t / decay) * rise(t, attack))


def swish(sec, path, wide, loud):
    """air: noise whose height follows path(0..1) and whose strength follows loud(0..1). wide: in octaves"""
    x = white(sec + 0.1)
    f, t, Z = stft(x, SR, nperseg=1024, noverlap=768)
    u = np.clip(t / sec, 0, 1)
    c = np.array([path(k) for k in u])
    g = np.array([loud(k) for k in u])
    o = np.log2(np.maximum(f, 20)[:, None] / c[None, :])
    return top(
        istft(Z * np.exp(-0.5 * (o / wide) ** 2) * g[None, :], SR, nperseg=1024, noverlap=768)[1][: int(SR * sec)]
    )


def grains(sec, rate, lo, hi, long=0.003, shape=lambda u: 1.0, heavy=1.6):
    """crackling: many tiny clicks, most of them small and a few not"""
    x = np.zeros(int(SR * sec) + 4000)
    k = R.poisson(rate * sec)
    for u in R.uniform(0, 1, k):
        if R.random() > shape(u):
            continue
        d = long * R.uniform(0.5, 2)
        f = np.exp(R.uniform(np.log(lo), np.log(hi)))
        g = crack(min(0.08, d * 7), f, R.uniform(1, 3), d, 0.0002) * R.pareto(heavy + 1) * 0.3
        i = int(u * SR * sec)
        x[i : i + len(g)] += np.clip(g, -1.5, 1.5)
    return x[: int(SR * sec)]


IRS = {}


def room(x, long=0.5, wet=0.2, damp=3200):
    """a short hall around it"""
    if (long, damp) not in IRS:
        IRS[long, damp] = B.room(long, damp, 5, 0.006).mean(0)
    ir = IRS[long, damp]
    w = fftconvolve(x, ir / np.sqrt((ir**2).sum()))
    d = np.zeros(len(w))
    d[: len(x)] = x
    return d * (1 - wet * 0.3) + w * wet * np.sqrt((x**2).mean() / ((w**2).mean() + 1e-12)) * 2


def tail(x, floor=0.0012):
    """cut where it can't be heard any more, with a soft end"""
    e = np.sqrt(np.convolve(x * x, np.ones(400) / 400, 'same'))
    k = np.nonzero(e > floor * np.abs(x).max())[0]
    x = x[: min(len(x), (k[-1] if len(k) else len(x)) + 900)].copy()
    m = min(len(x) // 3, 900)
    x[-m:] *= np.linspace(1, 0, m) ** 1.5
    return x


# ---------- the board ----------
def hit(i):
    """a blade or an axe finding something: a crack, a thud, and on some of them a little iron"""
    f = [1500, 1850, 1300, 2100, 1650][i]
    iron = [0, 0.30, 0.1, 0.42, 0.2][i]
    a = R.uniform(2100, 2700)
    ring = modes(
        int(SR * 0.32), ((a, 1, 0.05), (a * 1.62, 0.7, 0.035), (a * 2.41, 0.45, 0.022), (a * 0.58, 0.35, 0.03))
    )
    return room(
        mix(
            (crack(0.12, f, 0.8, 0.012), 0.0, 0.9),
            (crack(0.1, 640, 0.8, 0.024), 0.001, 0.75),
            (thump(230, 88 + 9 * i, 0.2, 0.018, 0.042), 0, 1.05),
            (top(ring), 0.0015, iron),
        ),
        0.28,
        0.13,
    )


def crit(i):
    """the same, meant"""
    a = [1980, 2320, 1760][i]
    ring = modes(int(SR * 0.7), ((a, 1, 0.14), (a * 1.47, 0.75, 0.1), (a * 2.13, 0.5, 0.06), (a * 2.9, 0.3, 0.035)))
    return room(
        mix(
            (swish(0.11, lambda u: 900 + 3600 * u, 0.7, lambda u: u**2), 0, 0.4),
            (crack(0.2, 1400, 0.6, 0.02), 0.055, 1.1),
            (crack(0.2, 520, 0.8, 0.045), 0.055, 0.9),
            (thump(260, 62, 0.4, 0.025, 0.085), 0.055, 1.3),
            (top(ring), 0.056, 0.36),
            (grains(0.25, 90, 1500, 5000, 0.002, lambda u: 1 - u), 0.07, 0.35),
        ),
        0.5,
        0.2,
    )


def hurt(i):
    """a blow taken on a wooden shield"""
    f = [236, 268, 212, 292][i]
    return room(
        mix(
            (
                top(
                    modes(
                        int(SR * 0.3),
                        ((f, 1, 0.045), (f * 1.71, 0.7, 0.034), (f * 2.67, 0.5, 0.02), (f * 4.3, 0.25, 0.01)),
                    )
                ),
                0,
                1,
            ),
            (crack(0.08, 950, 0.8, 0.011), 0, 0.7),
            (thump(150, 74, 0.16, 0.02, 0.035), 0, 0.6),
        ),
        0.28,
        0.13,
    )


def block(i):
    """two shields that don't give"""
    f = [310, 262][i]
    return room(
        mix(
            (
                top(
                    modes(
                        int(SR * 0.4),
                        (
                            (f, 1, 0.06),
                            (f * 1.58, 0.8, 0.05),
                            (f * 2.44, 0.5, 0.03),
                            (1720, 0.35, 0.07),
                            (2650, 0.2, 0.05),
                        ),
                    )
                ),
                0,
                1,
            ),
            (crack(0.1, 1500, 0.7, 0.01), 0, 0.8),
            (thump(190, 82, 0.2, 0.02, 0.05), 0, 0.7),
        ),
        0.3,
        0.16,
    )


def shot(i):
    """a bowstring, then the arrow leaving"""
    f = [148, 166, 134][i]
    t = T(0.22)
    string = sum(
        np.sin(2 * np.pi * f * m * t * (1 + 0.015 * np.exp(-t / 0.03))) / m**0.8 * np.exp(-t / (0.05 / m**0.5))
        for m in range(1, 9)
    )
    return room(
        mix(
            (top(string) * rise(t, 0.001), 0, 0.75),
            (crack(0.05, 2400, 0.8, 0.006), 0, 0.5),
            (
                swish(
                    0.2,
                    lambda u: 4600 * (1 - u) ** 1.3 + 1100,
                    0.55,
                    lambda u: np.sin(np.pi * min(1, u * 1.15) ** 0.5) ** 2,
                ),
                0.008,
                0.8,
            ),
        ),
        0.25,
        0.1,
    )


def slam(i):
    """something very large comes down"""
    return room(
        mix(
            (thump(120, 40 + 5 * i, 1.0, 0.05, 0.2), 0, 1.3),
            (B.drum(1, 58 + 6 * i, 0.26, 0.7), 0, 0.8),
            (top(low(white(0.5), 520) * np.exp(-T(0.5) / 0.09)), 0, 0.8),
            (crack(0.2, 1100, 0.5, 0.025), 0, 0.5),
            (grains(0.75, 120, 400, 2600, 0.005, lambda u: (1 - u) ** 1.4), 0.06, 0.55),
        ),
        0.9,
        0.28,
    )


def fall(i):
    """what was holding it together lets go: ash and snow"""
    f = [560, 470, 640, 520][i]
    return room(
        mix(
            (swish(0.34, lambda u: f * (1 - 0.62 * u) + 90, 0.8, lambda u: min(1, u / 0.06) * (1 - u) ** 1.7), 0, 1),
            (grains(0.4, 150, 1500, 6500, 0.0022, lambda u: (1 - u) ** 0.8 * min(1, u / 0.1)), 0.02, 0.55),
            (thump(140, 60, 0.2, 0.03, 0.05), 0.01, 0.5),
        ),
        0.4,
        0.16,
    )


def down(i):
    """one of ours falls, and the shield after them"""
    k = lambda f, g: top(modes(int(SR * 0.22), ((f, 1, 0.038), (f * 1.68, 0.6, 0.028), (f * 2.6, 0.4, 0.016)))) * g
    return room(
        mix(
            (thump(150, 52, 0.4, 0.03, 0.09), 0, 1.2),
            (crack(0.2, 420, 0.8, 0.04), 0, 0.7),
            (k(250, 1), 0.13, 0.6),
            (k(284, 1), 0.215 + 0.02 * i, 0.42),
            (k(268, 1), 0.275 + 0.025 * i, 0.26),
            (k(296, 1), 0.315 + 0.03 * i, 0.15),
            (swish(0.35, lambda u: 700, 1, lambda u: (1 - u) ** 2 * min(1, u / 0.05)), 0.02, 0.3),
        ),
        0.6,
        0.22,
    )


def warn(i):
    """a deep breath in"""
    n = 1.0
    t = T(n)
    up = np.clip(t / n, 0, 1)
    s = B.saw(np.cumsum((52 + 26 * up + 6 * i)) / SR, np.full(len(t), 60 / SR))
    s = low(s, 420) * (0.55 + 0.45 * np.sin(2 * np.pi * np.cumsum(11 + 12 * up) / SR)) * up**1.3 * rise(t[::-1], 0.07)
    return room(
        mix(
            (top(s), 0, 1),
            (swish(n, lambda u: 260 + 900 * u**2, 0.7, lambda u: u**1.6 * min(1, (1 - u) / 0.07)), 0, 0.8),
        ),
        0.5,
        0.18,
    )


def leap(i):
    """up and over"""
    return room(
        mix(
            (crack(0.12, 360, 0.8, 0.03), 0, 0.7),
            (
                swish(0.42, lambda u: 480 + 2300 * np.sin(np.pi * u) ** 1.2, 0.6, lambda u: np.sin(np.pi * u) ** 1.2),
                0.01,
                1,
            ),
        ),
        0.35,
        0.14,
    )


def net(i):
    """a net going out, with stones along its hem"""
    k = [
        (top(modes(int(SR * 0.08), ((f, 1, 0.014), (f * 1.8, 0.5, 0.008)))), w, g)
        for f, w, g in ((720, 0.30, 0.4), (860, 0.335, 0.3), (640, 0.355, 0.35), (790, 0.40, 0.22), (910, 0.43, 0.16))
    ]
    return room(
        mix(
            (
                swish(
                    0.5,
                    lambda u: 700 + 1500 * np.sin(np.pi * u),
                    0.8,
                    lambda u: np.sin(np.pi * u) * (0.6 + 0.4 * np.sin(u * 46)),
                ),
                0,
                1,
            ),
            *k,
        ),
        0.3,
        0.12,
    )


def step(i):
    """a boot in the snow"""
    return mix(
        (
            grains(
                0.2,
                700,
                700,
                4200,
                0.0018,
                lambda u: np.exp(-(((u - 0.22) / 0.13) ** 2)) + 0.7 * np.exp(-(((u - 0.62) / 0.14) ** 2)),
                2.4,
            ),
            0,
            1,
        ),
        (crack(0.12, 260 + 24 * i, 0.9, 0.022), 0.02, 0.7),
    )


# ---------- the horn and the drums ----------
def call(notes, bright=0.75, long=1.0):
    x = []
    w = 0
    for n, d, g in notes:
        x.append((B.horn(hz(n), d, 0.95, bright), w, g))
        w += d - 0.05
    return room(mix(*x), long, 0.34, 2800)


def horncall(i):
    '''Ingolf's Oath: the horn for a god who isn't there to hear it'''
    return [
        lambda: call([('D4', 0.17, 0.8), ('G4', 0.62, 1)]),
        lambda: call([('G3', 0.17, 0.85), ('D4', 0.62, 1)]),
        lambda: call([('G4', 0.15, 0.7), ('D4', 0.13, 0.7), ('G4', 0.52, 1)]),
    ][i]()


def boss(i):
    return room(
        mix(
            (B.horn(hz('D3'), 1.9, 1, 0.95), 0, 1),
            (B.horn(hz('D2'), 1.9, 1, 1), 0.02, 0.75),
            (B.horn(hz('G3'), 1.0, 0.8, 0.6), 0.85, 0.3),
            (B.drum(1, 52, 0.55, 0.7), 0, 1),
            (B.drum(0.9, 50, 0.5, 0.6), 0.62, 0.7),
            (B.drum(1, 48, 0.6, 0.7), 1.24, 0.9),
        ),
        1.5,
        0.36,
        2200,
    )


def win(i):
    return room(
        mix(
            (B.horn(hz('D4'), 0.2, 0.9, 0.8), 0, 0.8),
            (B.horn(hz('D4'), 0.18, 0.9, 0.8), 0.19, 0.8),
            (B.horn(hz('G4'), 1.25, 1, 0.85), 0.36, 1),
            (B.horn(hz('D4'), 1.25, 0.85, 0.6), 0.37, 0.55),
            (B.horn(hz('G3'), 1.25, 0.85, 0.6), 0.36, 0.6),
            (B.drum(0.9, 70, 0.3, 0.5), 0, 0.7),
            (B.drum(0.8, 78, 0.25, 0.5), 0.19, 0.5),
            (B.drum(1, 58, 0.5, 0.6), 0.36, 1),
            (B.bell(hz('G5'), 1, 0.7), 0.37, 0.16),
            (B.bell(hz('D6'), 1, 0.6), 0.45, 0.1),
            (B.shaker(0.6, 0.12), 0.36, 0.25),
        ),
        1.4,
        0.34,
        3000,
    )


def lose(i):
    return room(
        mix(
            (B.drum(0.9, 52, 0.6, 0.4), 0, 1),
            (B.fiddle(hz('D4'), 0.75, 0.8, 1, None, 0.8), 0.06, 0.6),
            (B.fiddle(hz('G3'), 1.15, 0.8, 1, hz('D4'), 0.9), 0.72, 0.7),
            (B.horn(hz('G2'), 1.1, 0.6, 0.35), 0.74, 0.6),
            (B.drum(0.7, 48, 0.6, 0.3), 0.74, 0.7),
        ),
        1.4,
        0.36,
        2000,
    )


def home(i):
    return room(
        mix(
            *[
                (B.lyre(hz(n), 2.0, 0.8, 2.2, 0.5), w, g)
                for n, w, g in (('G3', 0, 0.9), ('D4', 0.075, 0.8), ('G4', 0.15, 0.8), ('D5', 0.235, 0.75))
            ]
        ),
        1.3,
        0.3,
        2600,
    )


# ---------- hands and things ----------
def clink(f, g=1.0, long=0.065):
    """one coin against another"""
    return (
        top(
            modes(
                int(SR * long * 6),
                ((f, 1, long), (f * 1.38, 0.8, long * 0.75), (f * 1.93, 0.6, long * 0.5), (f * 2.7, 0.3, long * 0.25)),
            )
            + high(white(long * 6), 5000) * np.exp(-T(long * 6)[: int(SR * long * 6)] / 0.0015) * 0.8
        )
        * g
    )


def coin(i):
    a = [2850, 3180, 2640, 3010][i]
    return room(
        mix(
            (clink(a, 1), 0, 0.8),
            (clink(a * 1.19, 1, 0.08), [0.055, 0.07, 0.045, 0.062][i], 1),
            (clink(a * 1.07, 1, 0.045), [0.13, 0.12, 0.115, 0.15][i], 0.4),
        ),
        0.3,
        0.1,
        6000,
    )


def purse(i):
    """a whole handful, for the return and the boats"""
    w = np.sort(R.uniform(0, 1, 17) ** 1.25) * 0.85
    return room(
        mix(
            *[
                (clink(R.uniform(2500, 4300), 1, R.uniform(0.05, 0.11)), k, R.uniform(0.35, 1) * (1 - 0.45 * k))
                for k in w
            ],
            (top(modes(int(SR * 0.3), ((180, 1, 0.04), (330, 0.6, 0.03)))), 0, 0.5),
            (swish(0.8, lambda u: 3800, 0.7, lambda u: (1 - u) ** 1.5 * min(1, u / 0.05)), 0, 0.2),
        ),
        0.4,
        0.14,
        6000,
    )


def level(i):
    a, b = [('G4', 'D5'), ('D4', 'G4'), ('D5', 'G5')][i]
    return room(
        mix(
            (B.lyre(hz(a), 0.8, 0.85, 1.0, 0.7), 0, 0.8),
            (B.lyre(hz(b), 1.0, 0.95, 1.3, 0.8), 0.075, 1),
            (B.bell(hz(b) * 2, 1, 0.35), 0.08, 0.16),
        ),
        0.7,
        0.22,
    )


def tap(i):
    f = [980, 1080, 900][i]
    return mix(
        (top(modes(int(SR * 0.07), ((f, 1, 0.011), (f * 1.9, 0.45, 0.006), (f * 0.52, 0.6, 0.012)))), 0, 1),
        (crack(0.03, 3000, 0.8, 0.0025), 0, 0.3),
    )


def place(i):
    return room(
        mix((step(i), 0, 0.8), (thump(170, 78, 0.2, 0.02, 0.045), 0.012, 1), (crack(0.1, 480, 0.9, 0.02), 0.012, 0.5)),
        0.25,
        0.1,
    )


def forge(i):
    f = [1060, 1130, 1010][i]
    return room(
        mix(
            (B.anvil(1, f), 0, 1),
            (thump(260, 120, 0.12, 0.012, 0.025), 0, 0.6),
            (B.anvil(0.55, f * 1.004), 0.19, 0.42),
            (grains(0.4, 60, 3500, 8000, 0.0012, lambda u: 1 - u), 0.005, 0.25),
        ),
        0.9,
        0.24,
    )


def feed(i):
    return room(
        mix(
            (
                swish(
                    1.05, lambda u: 210 + 900 * np.sin(np.pi * u**0.6), 1.0, lambda u: min(1, u / 0.14) * (1 - u) ** 1.5
                ),
                0,
                1,
            ),
            (grains(1.0, 55, 1300, 6000, 0.0025, lambda u: min(1, u / 0.15) * (1 - u)), 0.05, 0.8),
            (thump(90, 60, 0.5, 0.1, 0.16), 0, 0.5),
        ),
        0.5,
        0.16,
    )


def bubbles(sec, rate, shape):
    x = np.zeros(int(SR * sec) + 6000)
    for u in R.uniform(0, 1, R.poisson(rate * sec)):
        if R.random() > shape(u):
            continue
        d = R.uniform(0.008, 0.03)
        t = T(d * 5)
        f = R.uniform(420, 1500)
        g = (
            np.sin(2 * np.pi * np.cumsum(f * (1 + 0.35 * t / d * 0.3)) / SR)
            * np.exp(-t / d)
            * rise(t, 0.001)
            * R.uniform(0.2, 1)
        )
        i = int(u * sec * SR)
        x[i : i + len(g)] += g
    return x[: int(SR * sec)]


def sail(i):
    """the boat pushes off: water along the planks, a creak and an oar"""
    t = T(0.42)
    f = 47 + 26 * np.sin(np.pi * t / 0.42) + R.normal(0, 1.2)
    p = np.cumsum(np.full(len(t), 1.0) * f) / SR
    creak = (np.diff(np.floor(p), prepend=0) > 0).astype(float) * R.uniform(0.6, 1, len(t))
    creak = band(creak, 760, 6) + 0.7 * band(creak, 1240, 8) + 0.5 * band(creak, 410, 5)
    knock = top(modes(int(SR * 0.25), ((190, 1, 0.05), (318, 0.7, 0.035), (520, 0.4, 0.02))))
    return room(
        mix(
            (
                swish(
                    1.5,
                    lambda u: 520 + 420 * np.sin(np.pi * u),
                    1.0,
                    lambda u: np.sin(np.pi * u) ** 1.3 * (0.75 + 0.25 * np.sin(u * 21)),
                ),
                0,
                0.9,
            ),
            (top(bubbles(1.4, 85, lambda u: np.sin(np.pi * u))), 0.05, 0.45),
            (top(creak) * np.sin(np.pi * t / 0.42), 0.22, 0.3),
            (knock, 0.06, 0.55),
            (knock, 0.8, 0.35),
        ),
        0.5,
        0.14,
    )


def fire(sec=7.0):
    """the braziers: a low flutter and now and then a crack. Runs into its own beginning"""
    n = int(SR * sec)
    x = np.zeros(n)
    w = white(sec)
    F = np.fft.rfft(w)
    f = np.fft.rfftfreq(n, 1 / SR)
    F *= np.exp(-0.5 * (np.log2(np.maximum(f, 5) / 170) / 0.9) ** 2) + 0.05 * np.exp(
        -0.5 * (np.log2(np.maximum(f, 5) / 1800) / 1) ** 2
    )
    body = top(np.fft.irfft(F, n))
    q = np.fft.irfft(np.fft.rfft(R.normal(0, 1, n)) * (f < 7), n)
    body *= 1 + 0.5 * q / np.abs(q).max()
    x += body * 0.8
    c = grains(sec, 9, 900, 5200, 0.0028, lambda u: 1, 1.2)
    return top(x) * 0.5 + top(c) * 0.8


# ---------- the bosses' own tricks ----------
def short(x, sec, fade=0.45):
    """gone after so many seconds, however long the hall still rings"""
    x = x[: int(SR * sec)].copy()
    m = min(len(x), int(SR * fade))
    x[-m:] *= np.linspace(1, 0, m) ** 1.6
    return x


def scream(i):
    """the wind goes through somebody who should have stayed down: up a fourth, from D to G, and away"""
    n = 1.15
    t = T(n)
    u = t / n
    f = (
        hz('D4')
        * 2 ** (5 / 12 * np.sin(np.pi * np.minimum(1, u / 0.8)) ** 0.8 - 0.7 * np.maximum(0, u - 0.62))
        * (1 + 0.014 * np.sin(2 * np.pi * 6.3 * t) * u)
    )
    p = np.cumsum(f) / SR
    w = f / SR
    v = B.saw(p, w) + 0.5 * B.saw(p * 1.007 + 0.3, w) + 0.55 * R.normal(0, 1, len(t))
    v = band(v, 760, 4) + 0.8 * band(v, 1250, 5) + 0.42 * band(v, 2700, 6) + 0.25 * band(v, 3600, 7)
    loud = rise(t, 0.09) * np.minimum(1, (1 - u) / 0.5) ** 1.4
    return room(
        mix(
            (top(v * loud), 0, 1),
            (swish(n, lambda k: 900 + 2100 * np.sin(np.pi * k), 0.9, lambda k: np.sin(np.pi * k) ** 0.8), 0, 0.5),
            (thump(120, 48, 0.5, 0.05, 0.12), 0.02, 0.5),
        ),
        1.3,
        0.42,
        3000,
    )


def lead(i):
    """a light between the trees, and it knows your name"""
    return short(
        room(
            mix(
                (B.flute(hz('G5'), 0.3, 0.7, 0.6), 0, 0.7),
                (B.flute(hz('D5'), 0.85, 0.7, 1.2), 0.24, 0.8),
                (B.bell(hz('D6'), 0.7, 1.0), 0.02, 0.28),
                (B.bell(hz('G6'), 0.5, 0.8), 0.27, 0.16),
                (swish(1.1, lambda u: 1500 - 500 * u, 0.7, lambda u: np.sin(np.pi * u) ** 1.5), 0, 0.16),
            ),
            1.6,
            0.46,
            3600,
        ),
        1.75,
    )


def sit(i):
    """something heavy and soft settles down, and a breath goes out"""
    return room(
        mix(
            (thump(92, 41, 0.7, 0.07, 0.17), 0, 1.2),
            (top(low(white(0.4), 300) * np.exp(-T(0.4) / 0.08) * rise(T(0.4), 0.012)), 0, 0.7),
            (swish(1.0, lambda u: 620 - 330 * u, 0.7, lambda u: min(1, u / 0.14) * (1 - u) ** 1.2), 0.12, 0.62),
            (B.choir(hz('D2') * 2, 0.8, 0.5, 'oh', 4, 0.3), 0.1, 0.22),
        ),
        0.8,
        0.26,
        1800,
    )


def ask(i):
    """two knocks on the table, and a voice that goes up at the end"""
    k = lambda f, g: top(modes(int(SR * 0.2), ((f, 1, 0.03), (f * 1.7, 0.6, 0.02), (f * 2.7, 0.35, 0.01)))) * g
    return room(
        mix(
            (k(262, 1), 0, 0.6),
            (k(262, 1), 0.15, 0.5),
            (B.fiddle(hz('G4'), 0.62, 0.85, 0.5, hz('D4'), 0.85), 0.3, 0.85),
            (B.lyre(hz('D4'), 0.5, 0.8, 0.9, 0.6), 0.3, 0.4),
            (B.lyre(hz('G4'), 0.8, 0.9, 1.2, 0.7), 0.56, 0.5),
        ),
        1.0,
        0.3,
    )


def splash(i):
    """up through the coins as if they were water"""
    c = [
        (clink(R.uniform(2400, 4200), 1, R.uniform(0.05, 0.1)), k, R.uniform(0.25, 0.8) * (1 - k))
        for k in np.sort(R.uniform(0.02, 0.6, 11))
    ]
    return room(
        mix(
            (thump(140, 46, 0.5, 0.045, 0.11), 0, 1.1),
            (swish(0.75, lambda u: 1000 + 2400 * (1 - u) ** 2, 1.2, lambda u: min(1, u / 0.05) * (1 - u) ** 1.7), 0, 1),
            (top(bubbles(0.7, 130, lambda u: (1 - u) ** 0.8)), 0.06, 0.4),
            *[(x, w, g * 0.55) for x, w, g in c],
        ),
        0.7,
        0.22,
        4200,
    )


def creak(sec, slow, fast, tone):
    """a dry hinge: little jerks, faster in the middle"""
    t = T(sec)
    f = slow + (fast - slow) * np.sin(np.pi * t / sec) + R.normal(0, 1.4)
    p = np.cumsum(f) / SR
    x = (np.diff(np.floor(p), prepend=0) > 0).astype(float) * R.uniform(0.55, 1, len(t))
    return (
        top(
            band(x, tone, 6)
            + 0.7 * band(x, tone * 1.63, 8)
            + 0.5 * band(x, tone * 0.54, 5)
            + 0.3 * band(x, tone * 2.7, 9)
        )
        * np.sin(np.pi * t / sec) ** 0.6
    )


def door(i):
    """a door, and warm air behind it"""
    a = [690, 610][i]
    latch = top(modes(int(SR * 0.25), ((205, 1, 0.05), (344, 0.7, 0.034), (560, 0.45, 0.018), (1900, 0.25, 0.02))))
    return room(
        mix(
            (latch, 0, 0.55),
            (creak(0.62, 34, 92, a), 0.07, 0.75),
            (latch * 0.8, 0.72, 0.5),
            (swish(0.9, lambda u: 380, 0.8, lambda u: np.sin(np.pi * u)), 0.05, 0.28),
        ),
        0.7,
        0.24,
    )


def wave(i):
    """the tide takes another row"""
    return short(
        room(
            mix(
                (
                    swish(
                        2.0,
                        lambda u: 260 + 820 * np.sin(np.pi * min(1, u * 1.15)) ** 1.5,
                        1.15,
                        lambda u: (u / 0.42) ** 1.6 if u < 0.42 else max(0, 1 - (u - 0.42) / 0.58) ** 1.5,
                    ),
                    0,
                    1,
                ),
                (swish(1.4, lambda u: 4200 - 1800 * u, 0.9, lambda u: min(1, u / 0.1) * (1 - u) ** 1.6), 0.72, 0.42),
                (thump(88, 38, 0.8, 0.08, 0.2), 0.74, 0.85),
                (top(bubbles(1.2, 95, lambda u: (1 - u))), 0.8, 0.34),
            ),
            0.9,
            0.22,
            3400,
        ),
        2.3,
    )


def gild(i):
    """a square of the floor changes its mind"""
    b = [
        (B.bell(hz(n), 1, 0.9), w, g)
        for n, w, g in (('G5', 0, 0.5), ('D6', 0.07, 0.5), ('G6', 0.14, 0.4), ('D7', 0.21, 0.26))
    ]
    c = [
        (clink(R.uniform(2900, 4600), 1, R.uniform(0.06, 0.12)), k, 0.3 * (1 - k))
        for k in np.sort(R.uniform(0.04, 0.7, 9))
    ]
    return short(
        room(
            mix(
                *b,
                *c,
                (thump(150, 74, 0.3, 0.03, 0.07), 0, 0.55),
                (swish(0.8, lambda u: 5200 + 1800 * u, 0.5, lambda u: min(1, u / 0.08) * (1 - u) ** 1.6), 0, 0.2),
            ),
            1.1,
            0.3,
            6000,
        ),
        1.5,
    )


def pour(i):
    """out of the horn and into the cup"""
    x = []
    w = 0
    for k in range(6):
        d = R.uniform(0.075, 0.11)
        t = T(d * 1.7)
        f = (230 + 34 * k) * R.uniform(0.95, 1.05)
        x.append(
            (
                np.sin(2 * np.pi * np.cumsum(f * (1 + 0.55 * (t / t[-1]) ** 1.5)) / SR)
                * np.maximum(0, np.sin(np.pi * t / t[-1])) ** 1.2,
                w,
                0.9 - 0.07 * k,
            )
        )
        w += d
    return room(
        mix(
            *x,
            (top(bubbles(0.8, 170, lambda u: 1 - 0.5 * u)), 0.02, 0.5),
            (swish(0.75, lambda u: 900 + 900 * u, 0.8, lambda u: min(1, u / 0.1) * min(1, (1 - u) / 0.2)), 0, 0.26),
        ),
        0.35,
        0.14,
        4200,
    )


def bite(i):
    """a mouth shuts"""
    f = [520, 430][i]
    return room(
        mix(
            (swish(0.16, lambda u: 500 + 1500 * u, 0.8, lambda u: u**1.5), 0, 0.4),
            (top(modes(int(SR * 0.16), ((f, 1, 0.018), (f * 1.83, 0.8, 0.013), (f * 3.1, 0.55, 0.008)))), 0.13, 1),
            (crack(0.1, 1700, 0.7, 0.009), 0.13, 0.8),
            (thump(170, 60, 0.3, 0.025, 0.07), 0.13, 1),
            (grains(0.2, 90, 900, 3200, 0.003, lambda u: 1 - u), 0.14, 0.3),
        ),
        0.45,
        0.18,
    )


# ---------- on the ship map ----------
def out(i):
    """a fire on the bank goes out: a puff and a hiss"""
    return short(
        mix(
            (thump([128, 112, 140][i], 58, 0.2, 0.03, 0.06), 0, 0.55),
            (swish(0.5, lambda u: 2500 - 1700 * u, 1.1, lambda u: min(1, u / 0.05) * max(0, 1 - u) ** 2.2), 0, 0.9),
            (grains(0.32, 45, 1500, 5200, 0.002, lambda u: 1 - u), 0.02, 0.22),
        ),
        0.5,
    )


def chain(i):
    """links running over an edge, and then water under the keel"""
    links = [
        (
            top(
                modes(
                    int(SR * 0.16),
                    ((f, 1, 0.022), (f * 1.52, 0.7, 0.016), (f * 2.31, 0.5, 0.012), (f * 0.5, 0.4, 0.02)),
                )
            ),
            w,
            R.uniform(0.35, 0.7),
        )
        for w, f in zip(np.arange(15) * 0.066 + R.uniform(-0.008, 0.008, 15) + 0.02, R.uniform(1250, 1900, 15))
    ]
    return short(
        room(
            mix(
                *links,
                (swish(1.0, lambda u: 300 + 120 * u, 0.7, lambda u: np.sin(np.pi * u) ** 0.7), 0, 0.4),
                (thump(110, 44, 0.5, 0.05, 0.13), 1.02, 1.2),
                (
                    swish(
                        0.7, lambda u: 900 + 1500 * (1 - u) ** 2, 1.1, lambda u: min(1, u / 0.06) * max(0, 1 - u) ** 1.8
                    ),
                    1.02,
                    0.8,
                ),
                (top(bubbles(0.6, 90, lambda u: 1 - u)), 1.06, 0.35),
            ),
            0.8,
            0.24,
            3200,
        ),
        1.9,
    )


# ---------- the heroes' Oaths: what is heard while the sign of their god lights up. What they do comes half a second later, and has a sound of its own (slam, net, shot) ----------
def light(x, wet=0.26, long=1.1, damp=3600, bells=1.0):
    '''what they all have in common: a breath of air drawn in, and two bells far away'''
    return room(
        mix(
            (x, 0, 1),
            (swish(0.55, lambda u: 420 + 2300 * u**1.6, 0.8, lambda u: u**1.3 * min(1, (1 - u) / 0.12)), 0, 0.2),
            (B.bell(hz('D6'), 0.6, 1.0), 0.03, 0.17 * bells),
            (B.bell(hz('G6'), 0.5, 0.9), 0.16, 0.12 * bells),
        ),
        long,
        wet,
        damp,
    )


def falcon(i):
    '''Ragna: two beats of a wing, and a falcon'''
    n = 0.62
    t = T(n)
    u = t / n
    f = hz('D7') * 2 ** (0.42 * np.sin(np.pi * np.minimum(1, u * 1.15)) ** 0.7 - 0.5 * np.maximum(0, u - 0.55))
    f *= 1 + 0.02 * np.sin(2 * np.pi * 31 * t) * (0.3 + u)  # it is hoarse
    p = np.cumsum(f) / SR
    cry = np.sin(2 * np.pi * p) + 0.55 * np.sin(4 * np.pi * p) + 0.24 * np.sin(6 * np.pi * p)
    cry = (cry + 0.5 * top(band(R.normal(0, 1, len(t)), 3000, 2))) * rise(t, 0.03) * (1 - u) ** 0.8
    beat = lambda g: swish(0.24, lambda u: 260 + 520 * np.sin(np.pi * u), 0.9, lambda u: np.sin(np.pi * u) ** 1.4) * g
    return short(
        light(
            mix(
                (beat(1), 0, 0.8),
                (thump(96, 58, 0.16, 0.03, 0.05), 0.08, 0.5),
                (beat(1), 0.21, 0.9),
                (thump(96, 58, 0.16, 0.03, 0.05), 0.29, 0.6),
                (top(cry), 0.36 + 0.03 * i, 0.5),
            ),
            0.4,
            1.5,
        ),
        1.6,
    )


def shake(i):
    '''Bersi: a hand on it. The flat of a hand on an old shield, and a hall full of men who heard it'''
    k = top(modes(int(SR * 0.3), ((118, 1, 0.075), (201, 0.7, 0.05), (322, 0.4, 0.03), (610, 0.22, 0.012))))
    return short(
        light(
            mix(
                (top(B.choir(hz('D3'), 1.2, 0.9, 'oh')), 0, 0.5),
                (top(B.choir(hz('G3'), 1.1, 0.8, 'oh')), 0.06, 0.32),
                (k, 0.42, 1),
                (thump(150, 54, 0.4, 0.035, 0.11), 0.42, 1.1),
                (crack(0.06, 1500, 0.8, 0.006), 0.42, 0.35),
            ),
            0.3,
            1.2,
            2600,
            0.6,
        ),
        1.5,
    )


def surf(i):
    '''Thyra: the sea lifts itself up'''
    return short(
        light(
            mix(
                (
                    swish(
                        1.2,
                        lambda u: 240 + 1100 * min(1, u * 1.9) ** 1.6,
                        1.1,
                        lambda u: (u / 0.45) ** 1.7 if u < 0.45 else max(0, 1 - (u - 0.45) / 0.55) ** 1.6,
                    ),
                    0,
                    1,
                ),
                (thump(92, 40, 0.6, 0.07, 0.16), 0.5, 0.8),
                (top(bubbles(0.9, 120, lambda u: 1 - u)), 0.5, 0.4),
                (B.horn(hz('D3'), 0.75, 0.6, 0.25), 0.05, 0.3),
            ),
            0.24,
            1.0,
            3200,
            0.8,
        ),
        1.5,
    )


def frost(i):
    '''Yrsa: ice grows, and a string is drawn'''
    n = [('G6', 'D7', 'G7'), ('D7', 'G6', 'D7')][i]
    return short(
        light(
            mix(
                (grains(0.75, 210, 3200, 9500, 0.0012, lambda u: u**0.8, 1.5), 0, 0.6),
                (creak(0.42, 26, 64, 520), 0.06, 0.3),
                *[(B.bell(hz(k), 0.9, 1.1), 0.08 + 0.13 * j, 0.42 - 0.06 * j) for j, k in enumerate(n)],
                (swish(0.6, lambda u: 5200 + 2600 * u, 0.5, lambda u: u**1.5 * min(1, (1 - u) / 0.1)), 0, 0.28),
            ),
            0.4,
            1.6,
            7000,
        ),
        1.5,
    )


def toll(i):
    '''Dagny: a bell in a house without windows, and a breath'''
    t = T(1.7)
    f = hz('D3')
    b = sum(
        a * np.sin(2 * np.pi * f * k * t + p) * np.exp(-t / d)
        for k, a, d, p in (
            (1, 1, 0.9, 0),
            (2.0, 0.7, 0.62, 1),
            (2.4, 0.42, 0.42, 2),
            (3.0, 0.34, 0.36, 0.5),
            (4.02, 0.26, 0.26, 1.7),
            (5.4, 0.15, 0.14, 0.2),
        )
    )
    return short(
        light(
            mix(
                (top(b * rise(t, 0.004)), 0.02, 1),
                (crack(0.05, 900, 0.8, 0.01), 0.02, 0.3),
                (top(B.choir(hz('D4'), 1.1, 0.6, 'oo')), 0.18, 0.26),
                (swish(0.9, lambda u: 900 - 300 * u, 0.7, lambda u: np.sin(np.pi * u) ** 1.6), 0.1, 0.22),
            ),
            0.42,
            1.9,
            2400,
            0.35,
        ),
        1.8,
        0.7,
    )


def thunder(i):
    '''Jorunn: once on the anvil, and it answers from above'''
    n = 1.4
    t = T(n)
    q = np.fft.irfft(np.fft.rfft(R.normal(0, 1, len(t))) * (np.fft.rfftfreq(len(t), 1 / SR) < 9), len(t))
    roll = low(white(n)[: len(t)], 240) * (0.55 + 0.6 * np.clip(q / np.abs(q).max() + 0.2, 0, 1)) * rise(t, 0.03)
    roll *= np.exp(-t / 0.42)
    return short(
        light(
            mix(
                (top(B.anvil(0.8, 1174.7)), 0.02, 0.62),
                (top(roll), 0.42, 1.25),
                (crack(0.4, 1900, 0.35, 0.05), 0.44, 0.6),
                (grains(0.35, 260, 700, 4200, 0.003, lambda u: (1 - u) ** 1.2), 0.44, 0.45),
                (thump(110, 36, 0.8, 0.06, 0.2), 0.45, 1),
            ),
            0.3,
            1.7,
            2600,
            0.5,
        ),
        1.8,
        0.7,
    )


def table(i):
    '''Hakon: planks on trestles, and a hall that sits down'''
    k = lambda f: top(
        modes(int(SR * 0.24), ((f, 1, 0.05), (f * 1.71, 0.65, 0.032), (f * 2.62, 0.4, 0.018), (f * 5.1, 0.2, 0.007)))
    )
    return short(
        light(
            mix(
                (k(262), 0.03, 0.55),
                (k(220), 0.2, 0.7),
                (k(174), 0.37, 0.85),
                (k(131), 0.5, 1),
                (thump(132, 50, 0.4, 0.035, 0.1), 0.5, 1),
                (creak(0.36, 30, 70, 430), 0.1, 0.25),
                (top(B.choir(hz('D3'), 0.9, 0.7, 'oh')), 0.1, 0.22),
            ),
            0.24,
            0.9,
            2800,
            0.6,
        ),
        1.4,
    )


def axe(i):
    '''Skeggi: an oak gives way, and the axe goes right round'''
    return short(
        light(
            mix(
                (creak(0.5, 22, 58, 300), 0, 0.6),
                (
                    swish(
                        0.6, lambda u: 260 + 1500 * np.sin(np.pi * u) ** 1.5, 0.7, lambda u: np.sin(np.pi * u) ** 1.3
                    ),
                    0.2,
                    1,
                ),
                (grains(0.8, 130, 1800, 6500, 0.002, lambda u: np.sin(np.pi * u), 1.8), 0.4, 0.5),
                (swish(0.8, lambda u: 3400 - 900 * u, 0.8, lambda u: np.sin(np.pi * u) ** 1.4), 0.4, 0.26),
            ),
            0.22,
            0.9,
            3400,
            0.7,
        ),
        1.4,
    )


def carve(i):
    '''Valgard: four strokes of a knife, a string for each'''
    n = [('D4', 'G4', 'D5', 'G5'), ('G4', 'D4', 'G4', 'D5')][i]
    x = []
    for j, k in enumerate(n):
        w = 0.02 + 0.125 * j
        x += [
            (swish(0.09, lambda u: 2300 + 900 * u, 0.6, lambda u: np.sin(np.pi * u) ** 0.8), w, 0.5),
            (B.lyre(hz(k), 1.0, 0.85, 1.6, 0.6), w + 0.05, 0.75),
        ]
    return short(light(mix(*x), 0.36, 1.3, 3800, 0.6), 1.5)


def blaze(i):
    '''Eldrid: pitch catches'''
    n = 1.2
    t = T(n)
    q = np.fft.irfft(np.fft.rfft(R.normal(0, 1, len(t))) * (np.fft.rfftfreq(len(t), 1 / SR) < 16), len(t))
    roar = low(high(white(n)[: len(t)], 70), 520) * (1 + 0.9 * q / np.abs(q).max())
    roar *= np.minimum(1, t / 0.34) ** 1.5 * np.exp(-np.maximum(0, t - 0.4) / 0.28)
    return short(
        light(
            mix(
                (crack(0.12, 2600, 0.6, 0.012), 0.01, 0.3),
                (top(roar), 0.03, 1),
                (
                    swish(0.8, lambda u: 380 + 1500 * np.sin(np.pi * u) ** 1.4, 0.9, lambda u: np.sin(np.pi * u)),
                    0.05,
                    0.75,
                ),
                (grains(1.0, 60, 900, 5200, 0.0026, lambda u: 1 - 0.7 * u, 1.3), 0.1, 0.6),
            ),
            0.18,
            0.8,
            3200,
            0.5,
        ),
        1.3,
    )


def dawn(i):
    '''Groa: it gets light'''
    n = [('G4', 'D5', 'G5', 'D6'), ('D4', 'G4', 'D5', 'G5')][i]
    return short(
        light(
            mix(
                *[(B.lyre(hz(k), 1.3, 0.75, 2.2, 0.5), 0.02 + 0.105 * j, 0.7) for j, k in enumerate(n)],
                (top(B.choir(hz('G4'), 1.2, 0.7, 'ah')), 0.1, 0.34),
                (top(B.choir(hz('D5'), 1.1, 0.6, 'ah')), 0.2, 0.22),
                (B.flute(hz('G5'), 0.8, 0.5, 0.8), 0.42, 0.16),
            ),
            0.4,
            1.7,
            4200,
        ),
        1.7,
    )


# ---------- the scenes ----------
def woods(i):
    '''a whole wood burns, a good way off: a low roar that swells and sinks, crackling, and three trunks that split'''
    n = 4.4
    t = T(n)
    q = np.fft.irfft(np.fft.rfft(R.normal(0, 1, len(t))) * (np.fft.rfftfreq(len(t), 1 / SR) < 2.5), len(t))
    loud = np.minimum(1, t / 0.7) * np.minimum(1, (n - t) / 1.9) ** 1.3
    roar = low(high(white(n)[: len(t)], 60), 380) * (1 + 0.55 * q / np.abs(q).max()) * loud
    split = lambda f: mix(
        (thump(150, 58, 0.4, 0.03, 0.09), 0, 0.8),
        (crack(0.2, f, 0.8, 0.03), 0, 0.7),
        (grains(0.4, 70, 900, 4200, 0.002, lambda u: 1 - u), 0.02, 0.6),
    )
    return room(
        mix(
            (top(roar), 0, 1),
            (grains(n - 0.6, 24, 800, 4600, 0.0028, lambda u: min(1, u / 0.12) * (1 - u) ** 0.8, 1.2), 0.2, 0.75),
            (split(1500), 0.75, 0.55),
            (split(1150), 1.9, 0.8),
            (split(1700), 2.75, 0.4),
        ),
        0.9,
        0.26,
        2600,
    )


def found(i):
    '''a small thing comes up out of the water: a drop, what runs off it, and two light notes, D and G'''
    drop = (
        lambda f, g, sec: np.sin(2 * np.pi * np.cumsum(f * (g / f) ** (T(sec) / sec)) / SR)
        * np.exp(-T(sec) / (sec * 0.3))
        * rise(T(sec), 0.002)
    )
    return short(
        room(
            mix(
                (swish(0.34, lambda u: 1500 + 1900 * u, 0.9, lambda u: min(1, u / 0.08) * (1 - u) ** 2.2), 0, 0.34),
                (drop(380, 1180, 0.13), 0.02, 0.8),
                (drop(620, 1650, 0.08), 0.15, 0.34),
                (drop(540, 1420, 0.07), 0.27, 0.22),
                (grains(0.5, 34, 1800, 5200, 0.003, lambda u: (1 - u) ** 1.4), 0.06, 0.16),
                (B.lyre(hz('D5'), 1.0, 0.8, 1.3, 0.6), 0.17, 0.55),
                (B.lyre(hz('G5'), 1.2, 0.9, 1.6, 0.6), 0.32, 0.75),
                (B.bell(hz('D6'), 1, 0.5), 0.34, 0.09),
            ),
            0.8,
            0.24,
            5200,
        ),
        1.5,
    )


def magpie(i):
    '''a magpie scolds: a quick rattle of short harsh notes, the first time seven of them, then four'''
    many = (7, 4)[i]

    def chak(f0, sec=0.06):
        t = T(sec)
        f = f0 * (1.14 - 0.26 * t / sec)
        p = 2 * np.pi * np.cumsum(f * (1 + 0.06 * white(sec))) / SR
        tone = sum(g * np.sin(k * p) for k, g in ((1, 0.35), (2, 1), (3, 0.85), (4, 0.4), (5, 0.2)))
        return top(tone + 0.9 * band(white(sec), 3300, 1.2)) * np.exp(-t / 0.016) * rise(t, 0.0025)

    return short(
        room(
            mix(
                *[
                    (
                        chak(hz('D6') * R.uniform(0.98, 1.02)),
                        0.082 * k + R.uniform(0, 0.007),
                        0.55 + 0.45 * np.sin(np.pi * (k + 0.8) / (many + 0.6)),
                    )
                    for k in range(many)
                ]
            ),
            0.35,
            0.16,
            5600,
        ),
        0.95 if i == 0 else 0.7,
    )


# ---------- how many of each, how loud (dB, the loudest is 0), and whether its height may vary a little ----------
ALL = [
    ('hit', hit, 5, -8, 1),
    ('crit', crit, 3, -6, 1),
    ('hurt', hurt, 4, -11, 1),
    ('block', block, 2, -8, 1),
    ('shot', shot, 3, -11, 1),
    ('heavy', slam, 2, -1, 1),
    ('fall', fall, 4, -10, 1),
    ('down', down, 2, -5, 1),
    ('warn', warn, 2, -6, 1),
    ('leap', leap, 1, -8, 1),
    ('net', net, 1, -8, 1),
    ('step', step, 4, -22, 1),
    ('ingolf', horncall, 3, -8, 0),
    ('boss', boss, 1, -3, 0),
    ('win', win, 1, -2, 0),
    ('lose', lose, 1, -3, 0),
    ('home', home, 1, -7, 0),
    ('coin', coin, 4, -13, 1),
    ('purse', purse, 1, -9, 1),
    ('level', level, 3, -8, 0),
    ('tap', tap, 3, -16, 1),
    ('place', place, 2, -9, 1),
    ('forge', forge, 3, -6, 1),
    ('feed', feed, 2, -7, 1),
    ('sail', sail, 1, -8, 1),
    ('scream', scream, 1, -5, 1),
    ('lead', lead, 1, -9, 0),
    ('sit', sit, 1, -6, 1),
    ('ask', ask, 1, -8, 0),
    ('splash', splash, 1, -5, 1),
    ('door', door, 2, -8, 1),
    ('wave', wave, 1, -4, 1),
    ('gild', gild, 1, -8, 0),
    ('pour', pour, 1, -9, 1),
    ('bite', bite, 2, -5, 1),
    ('out', out, 3, -15, 1),
    ('chain', chain, 1, -8, 1),
    ('ragna', falcon, 2, -8, 1),
    ('bersi', shake, 1, -7, 1),
    ('thyra', surf, 1, -7, 1),
    ('yrsa', frost, 2, -10, 0),
    ('dagny', toll, 1, -7, 0),
    ('jorunn', thunder, 1, -5, 1),
    ('hakon', table, 1, -7, 1),
    ('skeggi', axe, 1, -8, 1),
    ('valgard', carve, 2, -8, 0),
    ('eldrid', blaze, 1, -7, 1),
    ('groa', dawn, 2, -8, 0),
    ('woods', woods, 1, -7, 1),
    ('found', found, 1, -7, 1),
    ('magpie', magpie, 2, -13, 1),
]


def even(x):
    """bring its loudest twentieth of a second to one level, and round off what sticks out"""
    k = high(low(x, 9000), 180)
    w = int(0.05 * SR)
    e = np.sqrt(np.convolve(k * k, np.ones(w) / w, 'same').max())
    x = x * (0.24 / (e + 1e-9))
    return np.where(np.abs(x) > 0.7, np.sign(x) * (0.7 + 0.24 * np.tanh((np.abs(x) - 0.7) / 0.24)), x)


def main():
    GAP, line, at, where, shown = 0.07, [np.zeros(int(0.2 * SR))], 0.2, {}, []
    line[0][int(0.05 * SR)] = 0.95  # the first click tells audio.js how far a phone has shifted the file
    for name, make, many, db, vary in ALL:
        spots = []
        for i in range(many):
            x = even(tail(high(make(i), 45)))
            spots.append([round(at, 4), round(len(x) / SR, 4)])
            line += [x, np.zeros(int(GAP * SR))]
            at += (len(x) + int(GAP * SR)) / SR
            shown.append((f'{name} {i + 1}', x))
        where[name] = {'loud': round(10 ** (db / 20), 3), 'vary': vary, 'at': spots}
    f = fire()
    e = int(0.06 * SR)
    where['fire'] = {'loud': 0.05, 'at': [[round(at + 0.06, 4), round(len(f) / SR, 4)]]}
    line += [f[-e:], f, f[:e]]
    x = np.concatenate(line)
    os.makedirs('/tmp/snd', exist_ok=True)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    subprocess.run(
        [
            'ffmpeg',
            '-v',
            'error',
            '-y',
            '-f',
            's16le',
            '-ar',
            str(SR),
            '-ac',
            '1',
            '-i',
            '-',
            '-c:a',
            'libmp3lame',
            '-b:a',
            '96k',
            OUT,
        ],
        input=(np.clip(x, -1, 1) * 32767).astype('<i2').tobytes(),
        check=True,
    )
    open(f'{ROOT}/src/data/noises.js', 'w').write(
        '/* written by tools/sound/noises.py: where every sound lies in assets/sound/noises.mp3 (start and length in seconds), how loud it is, and whether its height may vary */\nLF.noises = '
        + json.dumps(where).replace('}, ', '},\n  ')
        + ';\n'
    )
    print(f'{len(x) / SR:.1f} s, {os.path.getsize(OUT) // 1024} KB, {len(shown)} sounds')
    if '--look' in sys.argv:
        import matplotlib

        matplotlib.use('Agg')
        import matplotlib.pyplot as plt

        c = 9
        r = -(-len(shown) // c)
        fig, ax = plt.subplots(r * 2, c, figsize=(c * 2.6, r * 2.9), gridspec_kw={'height_ratios': [1, 2] * r})
        for a in ax.flat:
            a.axis('off')
        for k, (n, x) in enumerate(shown):
            a, b = ax[k // c * 2, k % c], ax[k // c * 2 + 1, k % c]
            a.plot(x[:: max(1, len(x) // 1500)], lw=0.5)
            a.set_ylim(-1, 1)
            a.set_title(f'{n}  {len(x) / SR:.2f} s', fontsize=9)
            b.specgram(
                np.concatenate([x, np.zeros(1200)]) + R.normal(0, 1e-6, len(x) + 1200),
                NFFT=512,
                Fs=SR,
                noverlap=400,
                cmap='magma',
                vmin=-130,
                vmax=-40,
            )
            b.set_ylim(0, 9000)
        plt.tight_layout(pad=0.4)
        plt.savefig('/tmp/snd/noises.png', dpi=60)


if __name__ == '__main__':
    main()
