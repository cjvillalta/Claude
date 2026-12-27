"""band.py: the instruments, all worked out in numbers. Every function gives one note as a mono array at 44100 samples a second.
lyre (a plucked string), fiddle (a bowed horsehair lyre), flute, horn, choir, drone, drum, tap, wood, shaker, anvil, bell. room() is the hall they stand in.
"""

import numpy as np
from scipy.signal import lfilter, fftconvolve, butter, sosfilt

SR = 44100
rng = np.random.default_rng(9)
A4 = 440.0
NAMES = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)


def hz(n):
    """'F#4', 'Bb3' to hertz"""
    s = NAMES[n[0]]
    i = 1
    while n[i] in '#b':
        s += 1 if n[i] == '#' else -1
        i += 1
    return A4 * 2 ** ((s + 12 * (int(n[i:]) + 1) - 69) / 12)


def rise(t, a):
    x = np.clip(t / a, 0, 1)
    return x * x * (3 - 2 * x)


def edges(n, a, r):
    """soft start and soft end"""
    t = np.arange(n) / SR
    return rise(t, a) * rise(t[::-1], r)


def peak(x, f, q, db):
    A = 10 ** (db / 40)
    w = 2 * np.pi * f / SR
    al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]
    a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return lfilter(np.array(b) / a[0], np.array(a) / a[0], x)


def band(x, f, q):
    w = 2 * np.pi * f / SR
    al = np.sin(w) / (2 * q)
    a0 = 1 + al
    return lfilter([al / a0, 0, -al / a0], [1, -2 * np.cos(w) / a0, (1 - al) / a0], x)


def low(x, f, n=2):
    return sosfilt(butter(n, min(f, SR * 0.45), 'low', fs=SR, output='sos'), x)


def high(x, f, n=2):
    return sosfilt(butter(n, f, 'high', fs=SR, output='sos'), x)


def wander(n, hz_, amount):
    """a slow, smooth unsteadiness"""
    k = max(4, int(n / SR * hz_) + 4)
    return np.interp(np.linspace(0, k - 1, n), np.arange(k), rng.normal(0, amount, k))


def saw(phase, dt):
    """a sawtooth without the harsh corners (phase in turns, dt: turns in one sample)"""
    p = phase % 1
    s = 2 * p - 1
    a = p < dt
    b = p > 1 - dt
    x = p[a] / dt[a]
    s[a] -= 2 * x - x * x - 1
    y = (p[b] - 1) / dt[b]
    s[b] -= y * y + 2 * y + 1
    return s


def lyre(f, dur, vel=0.8, ring=2.8, bright=0.55, pick=0.17):
    """a gut string over a wooden box: a burst of noise goes round and round, a little duller each time"""
    n = int(SR * (dur + 0.02))
    out = np.zeros(n)
    for cents, part in ((-2.2, 0.55), (2.4, 0.5)):
        P = SR / (f * 2 ** (cents / 1200))
        b = 0.25 * (1 - bright)
        N = int(P - 2)
        fr = P - 1 - N
        h = np.array([np.prod([(fr - m) / (k - m) for m in range(4) if m != k]) for k in range(4)])
        taps = np.convolve(h, [b, 1 - 2 * b, b])
        g = 10 ** (-3 * P / SR / (ring * (220 / f) ** 0.4))
        a = np.zeros(N + len(taps))
        a[0] = 1
        a[N:] -= g * taps
        m = int(P) + 1
        e = rng.uniform(-1, 1, m)
        e = lfilter(
            [1 - np.exp(-2 * np.pi * (900 + 5200 * vel) / SR)], [1, -np.exp(-2 * np.pi * (900 + 5200 * vel) / SR)], e
        )
        d = max(1, int(pick * P))
        x = np.zeros(n)
        x[:m] += e
        x[d : d + m] -= e[: max(0, min(m, n - d))]
        out += part * lfilter([1], a, x)
    body = (
        out + 0.5 * band(out, 205, 5) + 0.42 * band(out, 390, 6) + 0.3 * band(out, 720, 6) + 0.16 * band(out, 1500, 4)
    )
    body = high(body, 70)
    body /= np.abs(body).max() + 1e-9
    return body * vel * edges(n, 0.0015, 0.12)


def fiddle(f, dur, vel=0.8, vib=1.0, slide=None, dark=0.5):
    """a bowed lyre with horsehair strings: a rough sawtooth, a breath of bow noise and a small wooden body. slide: start on this note and glide"""
    n = int(SR * dur)
    t = np.arange(n) / SR
    c = (
        vib * 15 * np.sin(2 * np.pi * (5.1 + rng.uniform(-0.25, 0.25)) * t + rng.uniform(0, 6)) * rise(t - 0.22, 0.45)
        - 34 * np.exp(-t / 0.045)
        + wander(n, 3, 3.2)
    )
    if slide:
        c += 1200 * np.log2(slide / f) * (1 - rise(t, 0.16))
    F = f * 2 ** (c / 1200)
    ph = np.cumsum(F) / SR
    dt = F / SR
    s = saw(ph, dt) * 0.75 + saw(ph + 0.31, dt) * 0.25 + 0.25 * np.sin(2 * np.pi * ph)
    s *= 1 + wander(n, 9, 0.07)
    air = band(rng.normal(0, 1, n), 3300, 0.7) * (0.35 + 0.65 * (ph % 1)) * (0.10 + 0.12 * np.exp(-t / 0.06))
    x = s + air
    for q in ((285, 3.2, 6), (455, 4, 5), (760, 2.4, -4), (1180, 3, 5), (2300, 1.6, 4), (3600, 2, -3)):
        x = peak(x, *q)
    x = low(high(x, 95), 5200 - 2600 * dark, 2)
    x /= np.abs(x).max() + 1e-9
    swell = 0.82 + 0.18 * np.sin(np.pi * np.clip(t / dur, 0, 1))
    return x * vel * swell * edges(n, 0.075, min(0.16, dur * 0.4))


def flute(f, dur, vel=0.8, vib=1.0):
    """a willow flute: nearly a pure tone, with a lot of breath"""
    n = int(SR * dur)
    t = np.arange(n) / SR
    v = np.sin(2 * np.pi * 4.9 * t + rng.uniform(0, 6)) * rise(t - 0.3, 0.5) * vib
    c = 9 * v + wander(n, 2.5, 3) - 40 * np.exp(-t / 0.03)
    ph = 2 * np.pi * np.cumsum(f * 2 ** (c / 1200)) / SR
    b = 1 + 0.12 * v + wander(n, 5, 0.05)
    x = (
        np.sin(ph)
        + 0.22 * b * np.sin(2 * ph + 0.4)
        + 0.13 * b * np.sin(3 * ph + 1.1)
        + 0.035 * np.sin(4 * ph)
        + 0.02 * np.sin(5 * ph)
    )
    w = rng.normal(0, 1, n)
    air = band(w, f * 1.02, 9) * 0.55 + band(w, f * 2.03, 7) * 0.22 + high(w, 2600) * 0.022
    x = x * b + air * (0.42 + 1.3 * np.exp(-t / 0.035))
    x /= np.abs(x).max() + 1e-9
    return x * vel * edges(n, 0.05, min(0.14, dur * 0.4))


def horn(f, dur, vel=0.8, bright=0.6):
    """a birch-bark horn: the harder it is blown, the brighter it gets"""
    n = int(SR * dur)
    t = np.arange(n) / SR
    e = rise(t, 0.09) * (1 - 0.22 * rise(t, max(0.3, dur * 0.8))) * rise(t[::-1], min(0.22, dur * 0.4))
    c = -55 * np.exp(-t / 0.035) + wander(n, 4, 3) + 7 * np.sin(2 * np.pi * 4.6 * t) * rise(t - 0.5, 0.6)
    ph = 2 * np.pi * np.cumsum(f * 2 ** (c / 1200)) / SR
    x = np.zeros(n)
    for k in range(1, min(22, int(7000 / f)) + 1):
        x += (
            k**-0.55
            * np.exp(-(k - 1) * (0.36 - 0.24 * bright * vel))
            * e ** (1 + 0.22 * k)
            * np.sin(k * ph + rng.uniform(0, 0.5))
        )
    x = peak(peak(x, 520, 1.4, 5), 1250, 1.6, 3)
    x += band(rng.normal(0, 1, n), 1400, 0.8) * 0.035 * e
    x /= np.abs(x).max() + 1e-9
    return x * vel


VOWELS = dict(
    oo=((320, 5, 1), (720, 8, 0.22), (2400, 14, 0.02)),
    oh=((440, 5, 1), (820, 8, 0.42), (2650, 14, 0.055)),
    ah=((700, 6, 1), (1130, 9, 0.55), (2600, 14, 0.16), (3400, 14, 0.07)),
    mm=((250, 3, 1), (900, 8, 0.05)),
)


def choir(f, dur, vel=0.8, vowel='oh', voices=7, soft=0.22):
    """a handful of people, none of them quite together"""
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for _ in range(voices):
        d = rng.uniform(0, 0.05)
        c = (
            rng.normal(0, 7)
            + rng.uniform(9, 17)
            * np.sin(2 * np.pi * rng.uniform(4.6, 5.7) * t + rng.uniform(0, 6))
            * rise(t - 0.2, 0.6)
            + wander(n, 2, 4)
            - 45 * np.exp(-t / 0.07)
        )
        F = f * 2 ** (c / 1200)
        x += saw(np.cumsum(F) / SR + rng.uniform(), F / SR) * rise(t - d, soft)
    x = low(x, 2600, 1) + 0.05 * voices * rng.normal(0, 1, n) * 0.25
    y = sum(band(x, F, q) * g for F, q, g in VOWELS[vowel]) + 0.06 * low(x, 260)
    y /= np.abs(y).max() + 1e-9
    return y * vel * rise(t[::-1], min(0.4, dur * 0.4))


def drone(f, dur, vel=0.5, dark=700):
    """a wheel turning against two low strings"""
    n = int(SR * dur)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for m, g in ((1, 1), (1.5, 0.55), (2, 0.3)):
        F = f * m * 2 ** ((rng.normal(0, 3) + wander(n, 0.7, 2.5)) / 1200)
        x += g * saw(np.cumsum(F) / SR + rng.uniform(), F / SR)
    x = low(x, dark, 2) * (1 + 0.10 * np.sin(2 * np.pi * 0.23 * t + 1) + wander(n, 3, 0.04))
    x = peak(x, 210, 2, 4)
    x += 0.55 * np.sin(2 * np.pi * f * t)
    x /= np.abs(x).max() + 1e-9
    return x * vel * edges(n, 0.5, 0.5)


def modes(n, parts):
    t = np.arange(n) / SR
    return sum(g * np.exp(-t / d) * np.sin(2 * np.pi * f * t + rng.uniform(0, 0.6)) for f, g, d in parts)


def drum(vel=0.8, f=66, long=0.5, skin=0.5):
    """a big frame drum: the skin gives a little under the blow, so the note falls"""
    n = int(SR * long * 3.2)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for m, g, d in (
        (1, 1, long),
        (1.59, 0.5, long * 0.5),
        (2.14, 0.32, long * 0.36),
        (2.65, 0.2, long * 0.26),
        (3.5, 0.1, long * 0.18),
    ):
        x += g * np.exp(-t / d) * np.sin(2 * np.pi * np.cumsum(f * m * (1 + (0.42 * vel) * np.exp(-t / 0.028))) / SR)
    x += (
        low(rng.normal(0, 1, n), 900 + 2200 * vel * skin) * np.exp(-t / 0.012) * 1.5 * skin * vel
        + band(rng.normal(0, 1, n), 310, 1.2) * np.exp(-t / 0.05) * 0.8 * skin
    )
    x = np.tanh(x * 1.1)
    return x / (np.abs(x).max() + 1e-9) * vel * edges(n, 0.0008, 0.05)


def tap(vel=0.5):
    """fingers on the edge of the drum"""
    n = int(SR * 0.22)
    t = np.arange(n) / SR
    x = (
        modes(n, ((255, 0.8, 0.045), (410, 0.6, 0.03), (640, 0.4, 0.02)))
        + band(rng.normal(0, 1, n), 1900, 0.9) * np.exp(-t / 0.011) * 1.6
    )
    return x / np.abs(x).max() * vel * edges(n, 0.0006, 0.03)


def wood(vel=0.5, f=820):
    n = int(SR * 0.2)
    t = np.arange(n) / SR
    x = modes(n, ((f, 1, 0.03), (f * 1.52, 0.5, 0.02), (f * 2.24, 0.3, 0.012))) + band(
        rng.normal(0, 1, n), f * 2.5, 1.5
    ) * np.exp(-t / 0.004)
    return x / np.abs(x).max() * vel * edges(n, 0.0004, 0.03)


def shaker(vel=0.3, long=0.05):
    """small bones on a string"""
    n = int(SR * (long * 4 + 0.02))
    t = np.arange(n) / SR
    x = high(rng.normal(0, 1, n), 4200) * rise(t, 0.008) * np.exp(-t / long) * (0.6 + 0.4 * np.abs(rng.normal(0, 1, n)))
    return x / np.abs(x).max() * vel * edges(n, 0.002, 0.03)


def anvil(vel=0.5, f=1060):
    n = int(SR * 1.5)
    t = np.arange(n) / SR
    x = (
        modes(
            n,
            (
                (f, 1, 0.42),
                (f * 1.58, 0.7, 0.3),
                (f * 2.31, 0.55, 0.22),
                (f * 2.98, 0.4, 0.16),
                (f * 3.94, 0.3, 0.1),
                (f * 5.1, 0.2, 0.06),
            ),
        )
        + high(rng.normal(0, 1, n), 3000) * np.exp(-t / 0.003) * 1.2
    )
    return x / np.abs(x).max() * vel * edges(n, 0.0004, 0.1)


def bell(f, vel=0.4, long=1.3):
    """gold: small, bright and gone"""
    n = int(SR * long * 2.2)
    x = modes(
        n, ((f, 1, long), (f * 2.76, 0.32, long * 0.35), (f * 5.4, 0.14, long * 0.12), (f * 1.003, 0.5, long * 0.9))
    )
    return x / np.abs(x).max() * vel * edges(n, 0.001, 0.1)


def room(long=2.2, damp=2600, seed=3, pre=0.017):
    """the room: noise that dies away, the high notes first. Left and right differ, so it is wide"""
    r = np.random.default_rng(seed)
    n = int(SR * long * 1.15)
    t = np.arange(n) / SR
    out = []
    for _ in range(2):
        w = r.normal(0, 1, n)
        lo, hi = low(w, damp, 1), high(w, damp, 1)
        x = lo * 10 ** (-3 * t / long) + 0.6 * hi * 10 ** (-3 * t / (long * 0.42))
        x *= rise(t, 0.012)
        for _ in range(9):
            k = int(SR * r.uniform(0.006, 0.07))
            x[k] += r.choice([-1, 1]) * r.uniform(4, 9) * (1 - k / SR / 0.09)
        out.append(np.concatenate([np.zeros(int(SR * pre)), high(x, 170)]) / np.sqrt((x**2).sum()))
    return np.array(out)


def wet(send, ir):
    return np.array([fftconvolve(send[i], ir[i]) for i in (0, 1)])
