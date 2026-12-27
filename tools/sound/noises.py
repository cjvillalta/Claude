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
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = f'{ROOT}/assets/sound/noises.mp3'
R = np.random.default_rng(41); B.rng = np.random.default_rng(42)

# ---------- what the sounds are built from ----------
def T(sec): return np.arange(int(SR * sec)) / SR
def white(sec): return R.normal(0, 1, int(SR * sec))
def mix(*parts):
    """parts: (sound, when in seconds, how much)"""
    n = max(int(w * SR) + len(x) for x, w, _ in parts); out = np.zeros(n)
    for x, w, g in parts: i = int(w * SR); out[i:i + len(x)] += x * g
    return out
def top(x): return x / (np.abs(x).max() + 1e-9)
def thump(f0, f1, sec, fall=.03, decay=.06):
    """a body or a drum giving under a blow: a low note that drops at once"""
    t = T(sec); return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / fall)) / SR) * np.exp(-t / decay) * rise(t, .002)
def crack(sec, f, q, decay, attack=.0006):
    """a short burst of noise around one height"""
    t = T(sec); return top(band(white(sec), f, q) * np.exp(-t / decay) * rise(t, attack))
def swish(sec, path, wide, loud):
    """air: noise whose height follows path(0..1) and whose strength follows loud(0..1). wide: in octaves"""
    x = white(sec + .1); f, t, Z = stft(x, SR, nperseg=1024, noverlap=768); u = np.clip(t / sec, 0, 1); c = np.array([path(k) for k in u]); g = np.array([loud(k) for k in u]); o = np.log2(np.maximum(f, 20)[:, None] / c[None, :]); return top(istft(Z * np.exp(-.5 * (o / wide) ** 2) * g[None, :], SR, nperseg=1024, noverlap=768)[1][:int(SR * sec)])
def grains(sec, rate, lo, hi, long=.003, shape=lambda u: 1., heavy=1.6):
    """crackling: many tiny clicks, most of them small and a few not"""
    x = np.zeros(int(SR * sec) + 4000); k = R.poisson(rate * sec)
    for u in R.uniform(0, 1, k):
        if R.random() > shape(u): continue
        d = long * R.uniform(.5, 2); f = np.exp(R.uniform(np.log(lo), np.log(hi))); g = crack(min(.08, d * 7), f, R.uniform(1, 3), d, .0002) * R.pareto(heavy + 1) * .3; i = int(u * SR * sec); x[i:i + len(g)] += np.clip(g, -1.5, 1.5)
    return x[:int(SR * sec)]
IRS = {}
def room(x, long=.5, wet=.2, damp=3200):
    """a short hall around it"""
    if (long, damp) not in IRS: IRS[long, damp] = B.room(long, damp, 5, .006).mean(0)
    ir = IRS[long, damp]; w = fftconvolve(x, ir / np.sqrt((ir ** 2).sum())); d = np.zeros(len(w)); d[:len(x)] = x; return d * (1 - wet * .3) + w * wet * np.sqrt((x ** 2).mean() / ((w ** 2).mean() + 1e-12)) * 2
def tail(x, floor=.0012):
    """cut where it can't be heard any more, with a soft end"""
    e = np.sqrt(np.convolve(x * x, np.ones(400) / 400, 'same')); k = np.nonzero(e > floor * np.abs(x).max())[0]; x = x[:min(len(x), (k[-1] if len(k) else len(x)) + 900)].copy(); m = min(len(x) // 3, 900); x[-m:] *= np.linspace(1, 0, m) ** 1.5; return x

# ---------- the board ----------
def hit(i):
    """a blade or an axe finding something: a crack, a thud, and on some of them a little iron"""
    f = [1500, 1850, 1300, 2100, 1650][i]; iron = [0, .30, .1, .42, .2][i]; a = R.uniform(2100, 2700)
    ring = modes(int(SR * .32), ((a, 1, .05), (a * 1.62, .7, .035), (a * 2.41, .45, .022), (a * .58, .35, .03))); return room(mix((crack(.12, f, .8, .012), .0, .9), (crack(.1, 640, .8, .024), .001, .75), (thump(230, 88 + 9 * i, .2, .018, .042), 0, 1.05), (top(ring), .0015, iron)), .28, .13)
def crit(i):
    """the same, meant"""
    a = [1980, 2320, 1760][i]; ring = modes(int(SR * .7), ((a, 1, .14), (a * 1.47, .75, .1), (a * 2.13, .5, .06), (a * 2.9, .3, .035))); return room(mix((swish(.11, lambda u: 900 + 3600 * u, .7, lambda u: u ** 2), 0, .4), (crack(.2, 1400, .6, .02), .055, 1.1), (crack(.2, 520, .8, .045), .055, .9), (thump(260, 62, .4, .025, .085), .055, 1.3), (top(ring), .056, .36), (grains(.25, 90, 1500, 5000, .002, lambda u: 1 - u), .07, .35)), .5, .2)
def hurt(i):
    """a blow taken on a wooden shield"""
    f = [236, 268, 212, 292][i]; return room(mix((top(modes(int(SR * .3), ((f, 1, .045), (f * 1.71, .7, .034), (f * 2.67, .5, .02), (f * 4.3, .25, .01)))), 0, 1), (crack(.08, 950, .8, .011), 0, .7), (thump(150, 74, .16, .02, .035), 0, .6)), .28, .13)
def block(i):
    """two shields that don't give"""
    f = [310, 262][i]; return room(mix((top(modes(int(SR * .4), ((f, 1, .06), (f * 1.58, .8, .05), (f * 2.44, .5, .03), (1720, .35, .07), (2650, .2, .05)))), 0, 1), (crack(.1, 1500, .7, .01), 0, .8), (thump(190, 82, .2, .02, .05), 0, .7)), .3, .16)
def shot(i):
    """a bowstring, then the arrow leaving"""
    f = [148, 166, 134][i]; t = T(.22); string = sum(np.sin(2 * np.pi * f * m * t * (1 + .015 * np.exp(-t / .03))) / m ** .8 * np.exp(-t / (.05 / m ** .5)) for m in range(1, 9)); return room(mix((top(string) * rise(t, .001), 0, .75), (crack(.05, 2400, .8, .006), 0, .5), (swish(.2, lambda u: 4600 * (1 - u) ** 1.3 + 1100, .55, lambda u: np.sin(np.pi * min(1, u * 1.15) ** .5) ** 2), .008, .8)), .25, .1)
def slam(i):
    """something very large comes down"""
    return room(mix((thump(120, 40 + 5 * i, 1.0, .05, .2), 0, 1.3), (B.drum(1, 58 + 6 * i, .26, .7), 0, .8), (top(low(white(.5), 520) * np.exp(-T(.5) / .09)), 0, .8), (crack(.2, 1100, .5, .025), 0, .5), (grains(.75, 120, 400, 2600, .005, lambda u: (1 - u) ** 1.4), .06, .55)), .9, .28)
def fall(i):
    """what was holding it together lets go: ash and snow"""
    f = [560, 470, 640, 520][i]; return room(mix((swish(.34, lambda u: f * (1 - .62 * u) + 90, .8, lambda u: min(1, u / .06) * (1 - u) ** 1.7), 0, 1), (grains(.4, 150, 1500, 6500, .0022, lambda u: (1 - u) ** .8 * min(1, u / .1)), .02, .55), (thump(140, 60, .2, .03, .05), .01, .5)), .4, .16)
def down(i):
    """one of ours falls, and the shield after them"""
    k = lambda f, g: top(modes(int(SR * .22), ((f, 1, .038), (f * 1.68, .6, .028), (f * 2.6, .4, .016)))) * g; return room(mix((thump(150, 52, .4, .03, .09), 0, 1.2), (crack(.2, 420, .8, .04), 0, .7), (k(250, 1), .13, .6), (k(284, 1), .215 + .02 * i, .42), (k(268, 1), .275 + .025 * i, .26), (k(296, 1), .315 + .03 * i, .15), (swish(.35, lambda u: 700, 1, lambda u: (1 - u) ** 2 * min(1, u / .05)), .02, .3)), .6, .22)
def warn(i):
    """a deep breath in"""
    n = 1.0; t = T(n); up = np.clip(t / n, 0, 1); s = B.saw(np.cumsum((52 + 26 * up + 6 * i)) / SR, np.full(len(t), 60 / SR)); s = low(s, 420) * (.55 + .45 * np.sin(2 * np.pi * np.cumsum(11 + 12 * up) / SR)) * up ** 1.3 * rise(t[::-1], .07); return room(mix((top(s), 0, 1), (swish(n, lambda u: 260 + 900 * u ** 2, .7, lambda u: u ** 1.6 * min(1, (1 - u) / .07)), 0, .8)), .5, .18)
def leap(i):
    """up and over"""
    return room(mix((crack(.12, 360, .8, .03), 0, .7), (swish(.42, lambda u: 480 + 2300 * np.sin(np.pi * u) ** 1.2, .6, lambda u: np.sin(np.pi * u) ** 1.2), .01, 1)), .35, .14)
def net(i):
    """a net going out, with stones along its hem"""
    k = [(top(modes(int(SR * .08), ((f, 1, .014), (f * 1.8, .5, .008)))), w, g) for f, w, g in ((720, .30, .4), (860, .335, .3), (640, .355, .35), (790, .40, .22), (910, .43, .16))]; return room(mix((swish(.5, lambda u: 700 + 1500 * np.sin(np.pi * u), .8, lambda u: np.sin(np.pi * u) * (.6 + .4 * np.sin(u * 46))), 0, 1), *k), .3, .12)
def step(i):
    """a boot in the snow"""
    return mix((grains(.2, 700, 700, 4200, .0018, lambda u: np.exp(-((u - .22) / .13) ** 2) + .7 * np.exp(-((u - .62) / .14) ** 2), 2.4), 0, 1), (crack(.12, 260 + 24 * i, .9, .022), .02, .7))

# ---------- the horn and the drums ----------
def call(notes, bright=.75, long=1.):
    x = []; w = 0
    for n, d, g in notes: x.append((B.horn(hz(n), d, .95, bright), w, g)); w += d - .05
    return room(mix(*x), long, .34, 2800)
def oath(i): return [lambda: call([('D4', .17, .8), ('G4', .62, 1)]), lambda: call([('G3', .17, .85), ('D4', .62, 1)]), lambda: call([('G4', .15, .7), ('D4', .13, .7), ('G4', .52, 1)])][i]()
def boss(i): return room(mix((B.horn(hz('D3'), 1.9, 1, .95), 0, 1), (B.horn(hz('D2'), 1.9, 1, 1), .02, .75), (B.horn(hz('G3'), 1.0, .8, .6), .85, .3), (B.drum(1, 52, .55, .7), 0, 1), (B.drum(.9, 50, .5, .6), .62, .7), (B.drum(1, 48, .6, .7), 1.24, .9)), 1.5, .36, 2200)
def win(i): return room(mix((B.horn(hz('D4'), .2, .9, .8), 0, .8), (B.horn(hz('D4'), .18, .9, .8), .19, .8), (B.horn(hz('G4'), 1.25, 1, .85), .36, 1), (B.horn(hz('D4'), 1.25, .85, .6), .37, .55), (B.horn(hz('G3'), 1.25, .85, .6), .36, .6), (B.drum(.9, 70, .3, .5), 0, .7), (B.drum(.8, 78, .25, .5), .19, .5), (B.drum(1, 58, .5, .6), .36, 1), (B.bell(hz('G5'), 1, .7), .37, .16), (B.bell(hz('D6'), 1, .6), .45, .1), (B.shaker(.6, .12), .36, .25)), 1.4, .34, 3000)
def lose(i): return room(mix((B.drum(.9, 52, .6, .4), 0, 1), (B.fiddle(hz('D4'), .75, .8, 1, None, .8), .06, .6), (B.fiddle(hz('G3'), 1.15, .8, 1, hz('D4'), .9), .72, .7), (B.horn(hz('G2'), 1.1, .6, .35), .74, .6), (B.drum(.7, 48, .6, .3), .74, .7)), 1.4, .36, 2000)
def home(i): return room(mix(*[(B.lyre(hz(n), 2.0, .8, 2.2, .5), w, g) for n, w, g in (('G3', 0, .9), ('D4', .075, .8), ('G4', .15, .8), ('D5', .235, .75))]), 1.3, .3, 2600)

# ---------- hands and things ----------
def clink(f, g=1., long=.065):
    """one coin against another"""
    return top(modes(int(SR * long * 6), ((f, 1, long), (f * 1.38, .8, long * .75), (f * 1.93, .6, long * .5), (f * 2.7, .3, long * .25))) + high(white(long * 6), 5000) * np.exp(-T(long * 6)[:int(SR * long * 6)] / .0015) * .8) * g
def coin(i): a = [2850, 3180, 2640, 3010][i]; return room(mix((clink(a, 1), 0, .8), (clink(a * 1.19, 1, .08), [.055, .07, .045, .062][i], 1), (clink(a * 1.07, 1, .045), [.13, .12, .115, .15][i], .4)), .3, .1, 6000)
def purse(i):
    """a whole handful, for the return and the boats"""
    w = np.sort(R.uniform(0, 1, 17) ** 1.25) * .85; return room(mix(*[(clink(R.uniform(2500, 4300), 1, R.uniform(.05, .11)), k, R.uniform(.35, 1) * (1 - .45 * k)) for k in w], (top(modes(int(SR * .3), ((180, 1, .04), (330, .6, .03)))), 0, .5), (swish(.8, lambda u: 3800, .7, lambda u: (1 - u) ** 1.5 * min(1, u / .05)), 0, .2)), .4, .14, 6000)
def level(i): a, b = [('G4', 'D5'), ('D4', 'G4'), ('D5', 'G5')][i]; return room(mix((B.lyre(hz(a), .8, .85, 1.0, .7), 0, .8), (B.lyre(hz(b), 1.0, .95, 1.3, .8), .075, 1), (B.bell(hz(b) * 2, 1, .35), .08, .16)), .7, .22)
def tap(i): f = [980, 1080, 900][i]; return mix((top(modes(int(SR * .07), ((f, 1, .011), (f * 1.9, .45, .006), (f * .52, .6, .012)))), 0, 1), (crack(.03, 3000, .8, .0025), 0, .3))
def place(i): return room(mix((step(i), 0, .8), (thump(170, 78, .2, .02, .045), .012, 1), (crack(.1, 480, .9, .02), .012, .5)), .25, .1)
def forge(i): f = [1060, 1130, 1010][i]; return room(mix((B.anvil(1, f), 0, 1), (thump(260, 120, .12, .012, .025), 0, .6), (B.anvil(.55, f * 1.004), .19, .42), (grains(.4, 60, 3500, 8000, .0012, lambda u: 1 - u), .005, .25)), .9, .24)
def feed(i): return room(mix((swish(1.05, lambda u: 210 + 900 * np.sin(np.pi * u ** .6), 1.0, lambda u: min(1, u / .14) * (1 - u) ** 1.5), 0, 1), (grains(1.0, 55, 1300, 6000, .0025, lambda u: min(1, u / .15) * (1 - u)), .05, .8), (thump(90, 60, .5, .1, .16), 0, .5)), .5, .16)
def bubbles(sec, rate, shape):
    x = np.zeros(int(SR * sec) + 6000)
    for u in R.uniform(0, 1, R.poisson(rate * sec)):
        if R.random() > shape(u): continue
        d = R.uniform(.008, .03); t = T(d * 5); f = R.uniform(420, 1500); g = np.sin(2 * np.pi * np.cumsum(f * (1 + .35 * t / d * .3)) / SR) * np.exp(-t / d) * rise(t, .001) * R.uniform(.2, 1); i = int(u * sec * SR); x[i:i + len(g)] += g
    return x[:int(SR * sec)]
def sail(i):
    """the boat pushes off: water along the planks, a creak and an oar"""
    t = T(.42); f = 47 + 26 * np.sin(np.pi * t / .42) + R.normal(0, 1.2); p = np.cumsum(np.full(len(t), 1.) * f) / SR; creak = (np.diff(np.floor(p), prepend=0) > 0).astype(float) * R.uniform(.6, 1, len(t)); creak = band(creak, 760, 6) + .7 * band(creak, 1240, 8) + .5 * band(creak, 410, 5); knock = top(modes(int(SR * .25), ((190, 1, .05), (318, .7, .035), (520, .4, .02))))
    return room(mix((swish(1.5, lambda u: 520 + 420 * np.sin(np.pi * u), 1.0, lambda u: np.sin(np.pi * u) ** 1.3 * (.75 + .25 * np.sin(u * 21))), 0, .9), (top(bubbles(1.4, 85, lambda u: np.sin(np.pi * u))), .05, .45), (top(creak) * np.sin(np.pi * t / .42), .22, .3), (knock, .06, .55), (knock, .8, .35)), .5, .14)

def fire(sec=7.):
    """the braziers: a low flutter and now and then a crack. Runs into its own beginning"""
    n = int(SR * sec); x = np.zeros(n); w = white(sec); F = np.fft.rfft(w); f = np.fft.rfftfreq(n, 1 / SR); F *= np.exp(-.5 * (np.log2(np.maximum(f, 5) / 170) / .9) ** 2) + .05 * np.exp(-.5 * (np.log2(np.maximum(f, 5) / 1800) / 1) ** 2); body = top(np.fft.irfft(F, n)); q = np.fft.irfft(np.fft.rfft(R.normal(0, 1, n)) * (f < 7), n); body *= 1 + .5 * q / np.abs(q).max(); x += body * .8; c = grains(sec, 9, 900, 5200, .0028, lambda u: 1, 1.2); return top(x) * .5 + top(c) * .8

# ---------- the bosses' own tricks ----------
def short(x, sec, fade=.45):
    """gone after so many seconds, however long the hall still rings"""
    x = x[:int(SR * sec)].copy(); m = min(len(x), int(SR * fade)); x[-m:] *= np.linspace(1, 0, m) ** 1.6; return x
def scream(i):
    """the wind goes through somebody who should have stayed down: up a fourth, from D to G, and away"""
    n = 1.15; t = T(n); u = t / n; f = hz('D4') * 2 ** (5 / 12 * np.sin(np.pi * np.minimum(1, u / .8)) ** .8 - .7 * np.maximum(0, u - .62)) * (1 + .014 * np.sin(2 * np.pi * 6.3 * t) * u); p = np.cumsum(f) / SR; w = f / SR
    v = B.saw(p, w) + .5 * B.saw(p * 1.007 + .3, w) + .55 * R.normal(0, 1, len(t)); v = band(v, 760, 4) + .8 * band(v, 1250, 5) + .42 * band(v, 2700, 6) + .25 * band(v, 3600, 7); loud = rise(t, .09) * np.minimum(1, (1 - u) / .5) ** 1.4
    return room(mix((top(v * loud), 0, 1), (swish(n, lambda k: 900 + 2100 * np.sin(np.pi * k), .9, lambda k: np.sin(np.pi * k) ** .8), 0, .5), (thump(120, 48, .5, .05, .12), .02, .5)), 1.3, .42, 3000)
def lead(i):
    """a light between the trees, and it knows your name"""
    return short(room(mix((B.flute(hz('G5'), .3, .7, .6), 0, .7), (B.flute(hz('D5'), .85, .7, 1.2), .24, .8), (B.bell(hz('D6'), .7, 1.0), .02, .28), (B.bell(hz('G6'), .5, .8), .27, .16), (swish(1.1, lambda u: 1500 - 500 * u, .7, lambda u: np.sin(np.pi * u) ** 1.5), 0, .16)), 1.6, .46, 3600), 1.75)
def sit(i):
    """something heavy and soft settles down, and a breath goes out"""
    return room(mix((thump(92, 41, .7, .07, .17), 0, 1.2), (top(low(white(.4), 300) * np.exp(-T(.4) / .08) * rise(T(.4), .012)), 0, .7), (swish(1.0, lambda u: 620 - 330 * u, .7, lambda u: min(1, u / .14) * (1 - u) ** 1.2), .12, .62), (B.choir(hz('D2') * 2, .8, .5, 'oh', 4, .3), .1, .22)), .8, .26, 1800)
def ask(i):
    """two knocks on the table, and a voice that goes up at the end"""
    k = lambda f, g: top(modes(int(SR * .2), ((f, 1, .03), (f * 1.7, .6, .02), (f * 2.7, .35, .01)))) * g
    return room(mix((k(262, 1), 0, .6), (k(262, 1), .15, .5), (B.fiddle(hz('G4'), .62, .85, .5, hz('D4'), .85), .3, .85), (B.lyre(hz('D4'), .5, .8, .9, .6), .3, .4), (B.lyre(hz('G4'), .8, .9, 1.2, .7), .56, .5)), 1.0, .3)
def splash(i):
    """up through the coins as if they were water"""
    c = [(clink(R.uniform(2400, 4200), 1, R.uniform(.05, .1)), k, R.uniform(.25, .8) * (1 - k)) for k in np.sort(R.uniform(.02, .6, 11))]
    return room(mix((thump(140, 46, .5, .045, .11), 0, 1.1), (swish(.75, lambda u: 1000 + 2400 * (1 - u) ** 2, 1.2, lambda u: min(1, u / .05) * (1 - u) ** 1.7), 0, 1), (top(bubbles(.7, 130, lambda u: (1 - u) ** .8)), .06, .4), *[(x, w, g * .55) for x, w, g in c]), .7, .22, 4200)
def creak(sec, slow, fast, tone):
    """a dry hinge: little jerks, faster in the middle"""
    t = T(sec); f = slow + (fast - slow) * np.sin(np.pi * t / sec) + R.normal(0, 1.4); p = np.cumsum(f) / SR; x = (np.diff(np.floor(p), prepend=0) > 0).astype(float) * R.uniform(.55, 1, len(t)); return top(band(x, tone, 6) + .7 * band(x, tone * 1.63, 8) + .5 * band(x, tone * .54, 5) + .3 * band(x, tone * 2.7, 9)) * np.sin(np.pi * t / sec) ** .6
def door(i):
    """a door, and warm air behind it"""
    a = [690, 610][i]; latch = top(modes(int(SR * .25), ((205, 1, .05), (344, .7, .034), (560, .45, .018), (1900, .25, .02)))); return room(mix((latch, 0, .55), (creak(.62, 34, 92, a), .07, .75), (latch * .8, .72, .5), (swish(.9, lambda u: 380, .8, lambda u: np.sin(np.pi * u)), .05, .28)), .7, .24)
def wave(i):
    """the tide takes another row"""
    return short(room(mix((swish(2.0, lambda u: 260 + 820 * np.sin(np.pi * min(1, u * 1.15)) ** 1.5, 1.15, lambda u: (u / .42) ** 1.6 if u < .42 else max(0, 1 - (u - .42) / .58) ** 1.5), 0, 1), (swish(1.4, lambda u: 4200 - 1800 * u, .9, lambda u: min(1, u / .1) * (1 - u) ** 1.6), .72, .42), (thump(88, 38, .8, .08, .2), .74, .85), (top(bubbles(1.2, 95, lambda u: (1 - u))), .8, .34)), .9, .22, 3400), 2.3)
def gild(i):
    """a square of the floor changes its mind"""
    b = [(B.bell(hz(n), 1, .9), w, g) for n, w, g in (('G5', 0, .5), ('D6', .07, .5), ('G6', .14, .4), ('D7', .21, .26))]; c = [(clink(R.uniform(2900, 4600), 1, R.uniform(.06, .12)), k, .3 * (1 - k)) for k in np.sort(R.uniform(.04, .7, 9))]
    return short(room(mix(*b, *c, (thump(150, 74, .3, .03, .07), 0, .55), (swish(.8, lambda u: 5200 + 1800 * u, .5, lambda u: min(1, u / .08) * (1 - u) ** 1.6), 0, .2)), 1.1, .3, 6000), 1.5)
def pour(i):
    """out of the horn and into the cup"""
    x = []; w = 0
    for k in range(6): d = R.uniform(.075, .11); t = T(d * 1.7); f = (230 + 34 * k) * R.uniform(.95, 1.05); x.append((np.sin(2 * np.pi * np.cumsum(f * (1 + .55 * (t / t[-1]) ** 1.5)) / SR) * np.maximum(0, np.sin(np.pi * t / t[-1])) ** 1.2, w, .9 - .07 * k)); w += d
    return room(mix(*x, (top(bubbles(.8, 170, lambda u: 1 - .5 * u)), .02, .5), (swish(.75, lambda u: 900 + 900 * u, .8, lambda u: min(1, u / .1) * min(1, (1 - u) / .2)), 0, .26)), .35, .14, 4200)
def bite(i):
    """a mouth shuts"""
    f = [520, 430][i]; return room(mix((swish(.16, lambda u: 500 + 1500 * u, .8, lambda u: u ** 1.5), 0, .4), (top(modes(int(SR * .16), ((f, 1, .018), (f * 1.83, .8, .013), (f * 3.1, .55, .008)))), .13, 1), (crack(.1, 1700, .7, .009), .13, .8), (thump(170, 60, .3, .025, .07), .13, 1), (grains(.2, 90, 900, 3200, .003, lambda u: 1 - u), .14, .3)), .45, .18)

# ---------- on the ship map ----------
def out(i):
    """a fire on the bank goes out: a puff and a hiss"""
    return short(mix((thump([128, 112, 140][i], 58, .2, .03, .06), 0, .55), (swish(.5, lambda u: 2500 - 1700 * u, 1.1, lambda u: min(1, u / .05) * max(0, 1 - u) ** 2.2), 0, .9), (grains(.32, 45, 1500, 5200, .002, lambda u: 1 - u), .02, .22)), .5)
def chain(i):
    """links running over an edge, and then water under the keel"""
    links = [(top(modes(int(SR * .16), ((f, 1, .022), (f * 1.52, .7, .016), (f * 2.31, .5, .012), (f * .5, .4, .02)))), w, R.uniform(.35, .7)) for w, f in zip(np.arange(15) * .066 + R.uniform(-.008, .008, 15) + .02, R.uniform(1250, 1900, 15))]
    return short(room(mix(*links, (swish(1.0, lambda u: 300 + 120 * u, .7, lambda u: np.sin(np.pi * u) ** .7), 0, .4), (thump(110, 44, .5, .05, .13), 1.02, 1.2), (swish(.7, lambda u: 900 + 1500 * (1 - u) ** 2, 1.1, lambda u: min(1, u / .06) * max(0, 1 - u) ** 1.8), 1.02, .8), (top(bubbles(.6, 90, lambda u: 1 - u)), 1.06, .35)), .8, .24, 3200), 1.9)

# ---------- how many of each, how loud (dB, the loudest is 0), and whether its height may vary a little ----------
ALL = [('hit', hit, 5, -8, 1), ('crit', crit, 3, -6, 1), ('hurt', hurt, 4, -11, 1), ('block', block, 2, -8, 1), ('shot', shot, 3, -11, 1), ('heavy', slam, 2, -1, 1), ('fall', fall, 4, -10, 1), ('down', down, 2, -5, 1), ('warn', warn, 2, -6, 1), ('leap', leap, 1, -8, 1), ('net', net, 1, -8, 1), ('step', step, 4, -22, 1),
       ('oath', oath, 3, -8, 0), ('boss', boss, 1, -3, 0), ('win', win, 1, -2, 0), ('lose', lose, 1, -3, 0), ('home', home, 1, -7, 0), ('coin', coin, 4, -13, 1), ('purse', purse, 1, -9, 1), ('level', level, 3, -8, 0), ('tap', tap, 3, -16, 1), ('place', place, 2, -9, 1), ('forge', forge, 3, -6, 1), ('feed', feed, 2, -7, 1), ('sail', sail, 1, -8, 1),
       ('scream', scream, 1, -5, 1), ('lead', lead, 1, -9, 0), ('sit', sit, 1, -6, 1), ('ask', ask, 1, -8, 0), ('splash', splash, 1, -5, 1), ('door', door, 2, -8, 1), ('wave', wave, 1, -4, 1), ('gild', gild, 1, -8, 0), ('pour', pour, 1, -9, 1), ('bite', bite, 2, -5, 1), ('out', out, 3, -15, 1), ('chain', chain, 1, -8, 1)]
def even(x):
    """bring its loudest twentieth of a second to one level, and round off what sticks out"""
    k = high(low(x, 9000), 180); w = int(.05 * SR); e = np.sqrt(np.convolve(k * k, np.ones(w) / w, 'same').max()); x = x * (.24 / (e + 1e-9)); return np.where(np.abs(x) > .7, np.sign(x) * (.7 + .24 * np.tanh((np.abs(x) - .7) / .24)), x)
def main():
    GAP, line, at, where, shown = .07, [np.zeros(int(.2 * SR))], .2, {}, []; line[0][int(.05 * SR)] = .95                                     # the first click tells audio.js how far a phone has shifted the file
    for name, make, many, db, vary in ALL:
        spots = []
        for i in range(many): x = even(tail(high(make(i), 45))); spots.append([round(at, 4), round(len(x) / SR, 4)]); line += [x, np.zeros(int(GAP * SR))]; at += (len(x) + int(GAP * SR)) / SR; shown.append((f'{name} {i + 1}', x))
        where[name] = {'loud': round(10 ** (db / 20), 3), 'vary': vary, 'at': spots}
    f = fire(); e = int(.06 * SR); where['fire'] = {'loud': .05, 'at': [[round(at + .06, 4), round(len(f) / SR, 4)]]}; line += [f[-e:], f, f[:e]]; x = np.concatenate(line); os.makedirs('/tmp/snd', exist_ok=True); os.makedirs(os.path.dirname(OUT), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', OUT], input=(np.clip(x, -1, 1) * 32767).astype('<i2').tobytes(), check=True); open(f'{ROOT}/src/data/noises.js', 'w').write('/* written by tools/sound/noises.py: where every sound lies in assets/sound/noises.mp3 (start and length in seconds), how loud it is, and whether its height may vary */\nLF.noises = ' + json.dumps(where).replace('}, ', '},\n  ') + ';\n'); print(f'{len(x) / SR:.1f} s, {os.path.getsize(OUT) // 1024} KB, {len(shown)} sounds')
    if '--look' in sys.argv:
        import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
        c = 9; r = -(-len(shown) // c); fig, ax = plt.subplots(r * 2, c, figsize=(c * 2.6, r * 2.9), gridspec_kw={'height_ratios': [1, 2] * r})
        for a in ax.flat: a.axis('off')
        for k, (n, x) in enumerate(shown):
            a, b = ax[k // c * 2, k % c], ax[k // c * 2 + 1, k % c]; a.plot(x[::max(1, len(x) // 1500)], lw=.5); a.set_ylim(-1, 1); a.set_title(f'{n}  {len(x) / SR:.2f} s', fontsize=9); b.specgram(np.concatenate([x, np.zeros(1200)]) + R.normal(0, 1e-6, len(x) + 1200), NFFT=512, Fs=SR, noverlap=400, cmap='magma', vmin=-130, vmax=-40); b.set_ylim(0, 9000)
        plt.tight_layout(pad=.4); plt.savefig('/tmp/snd/noises.png', dpi=60)
if __name__ == '__main__': main()
