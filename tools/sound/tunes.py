"""tunes.py [name ...]: the game's music, written out note by note and played by band.py. Makes assets/sound/<name>.mp3, each a loop.
A loop's end runs into its own beginning, and .35 s of it is repeated at both ends of the file, so platform/music.js can go round without a seam however the player pads the file.
Notes are written as 'D4:1.5 E4:.5 r:1': pitch, colon, beats. r is a rest. The road song, D E F A | G F E D, comes back in every hall.
"""

import sys, os, json, subprocess, zlib
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import band as B
from band import SR, hz

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = f'{ROOT}/assets/sound'
EDGE = 0.35


class Piece:
    def __init__(self, name, bpm, beats, bars, long=2.2, damp=2600):
        self.name, self.bpm, self.beats, self.bars = name, bpm, beats, bars
        self.sec = 60 / bpm
        self.L = int(round(bars * beats * self.sec * SR))
        self.tail = 7 * SR
        self.dry = np.zeros((2, self.L + self.tail))
        self.send = np.zeros((2, self.L + self.tail))
        self.ir = B.room(long, damp)
        self.r = np.random.default_rng(zlib.crc32(name.encode()))
        B.rng = np.random.default_rng(zlib.crc32(name.encode()) + 1)

    def at(self, bar, beat=0):
        return (bar - 1) * self.beats + beat  # bars count from 1, beats from 0

    def put(self, x, beat, gain=1.0, pan=0.0, wet=0.3, loose=0.006):
        i = int((beat * self.sec + self.r.normal(0, loose)) * SR) % self.L
        x = x[: self.L + self.tail - i] * gain
        a = (pan + 1) * np.pi / 4
        l, r = np.cos(a) * 1.2, np.sin(a) * 1.2
        e = i + len(x)
        self.dry[0, i:e] += x * l * (1 - wet * 0.5)
        self.dry[1, i:e] += x * r * (1 - wet * 0.5)
        self.send[0, i:e] += x * (l * 0.8 + r * 0.2) * wet
        self.send[1, i:e] += x * (r * 0.8 + l * 0.2) * wet

    @staticmethod
    def read(s):
        return [(w.split(':')[0], float(w.split(':')[1])) for w in s.replace('|', ' ').split()]

    def line(self, play, notes, bar, gain=1.0, pan=0.0, wet=0.35, vel=0.8, over=0.06, up=0, grace=0.0, glide=0.0, **k):
        """a tune: one note after the other. over: how long they run into each other. grace: how often a quick note from above comes first. glide: how often a note slides in from the last one"""
        b = self.at(bar)
        was = None
        for n, d in self.read(notes):
            if n != 'r':
                f = hz(n) * 2 ** (up / 12)
                v = vel * (1 + (0.08 if b % self.beats == 0 else 0)) * self.r.uniform(0.9, 1.04)
                q = dict(k)
                if was and glide and abs(np.log2(f / was)) < 0.3 and self.r.random() < glide:
                    q['slide'] = was
                if grace and d >= 1 and self.r.random() < grace:
                    g = f * 2 ** (2 / 12)
                    self.put(play(g, 0.11, v * 0.8), b, gain, pan, wet)
                    self.put(play(f, d * self.sec - 0.08 + over, v, **k), b + 0.085 / self.sec, gain, pan, wet)
                else:
                    self.put(play(f, d * self.sec + over, v, **q), b, gain, pan, wet)
                was = f
            else:
                was = None
            b += d
        return b

    def chords(self, play, rows, bar, each, gain=1.0, wet=0.5, spread=0.5, **k):
        """rows: 'D3 A3 F4 | C3 G3 E4', one chord after the other, each so many beats long"""
        for i, row in enumerate(rows.split('|')):
            ns = row.split()
            for j, n in enumerate(ns):
                self.put(
                    play(hz(n), each * self.sec + 0.35, **k),
                    self.at(bar) + i * each,
                    gain,
                    spread * (2 * j / max(1, len(ns) - 1) - 1) if len(ns) > 1 else 0,
                    wet,
                    0.02,
                )

    def picks(self, rows, bar, step=0.5, gain=0.5, pan=-0.25, wet=0.3, vel=0.62, ring=2.6, swing=0.0, **k):
        """the lyre's pattern: every row is one bar, one string after the other"""
        for i, row in enumerate(rows.split('|')):
            for j, n in enumerate(row.split()):
                if n == '.':
                    continue
                b = self.at(bar + i) + j * step + (swing if j % 2 else 0)
                self.put(
                    B.lyre(
                        hz(n),
                        2.6,
                        vel * (1.18 if j == 0 else 1 if j % 2 == 0 else 0.82) * self.r.uniform(0.88, 1.06),
                        ring,
                        **k,
                    ),
                    b,
                    gain,
                    pan + self.r.uniform(-0.07, 0.07),
                    wet,
                )

    def beat(self, bars, hits):
        """hits: [(function giving a sound, beats, gain, pan, wet)], the same in every one of the bars"""
        for bar in bars:
            for play, at, gain, pan, wt in hits:
                for b in at:
                    self.put(play(), self.at(bar, b), gain * self.r.uniform(0.86, 1.08), pan, wt, 0.005)

    def finish(self, loud=-17.0):
        x = self.dry
        w = B.wet(self.send, self.ir) * 2.1
        n = max(x.shape[1], w.shape[1])
        m = np.zeros((2, n))
        m[:, : x.shape[1]] += x
        m[:, : w.shape[1]] += w
        out = m[:, : self.L].copy()
        for i in range(self.L, n, self.L):
            q = m[:, i : i + self.L]
            out[:, : q.shape[1]] += q
        two = np.concatenate([out, out], 1)
        two = np.array([B.high(c, 34) for c in two])
        two = np.array([B.peak(c, 260, 0.8, -1.5) for c in two])
        out = two[:, self.L :]
        k = np.sqrt((out**2).mean())
        out *= 0.115 / k
        out = np.where(np.abs(out) > 0.6, np.sign(out) * (0.6 + 0.36 * np.tanh((np.abs(out) - 0.6) / 0.36)), out)
        e = int(EDGE * SR)
        full = np.concatenate([out[:, -e:], out, out[:, :e]], 1)
        os.makedirs(OUT, exist_ok=True)
        os.makedirs('/tmp/snd', exist_ok=True)
        raw = (np.clip(full, -1, 1) * 32767).astype('<i2').T.tobytes()
        wav = f'/tmp/snd/{self.name}.wav'
        subprocess.run(
            ['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', wav],
            input=raw,
            check=True,
        )
        r = subprocess.run(
            ['ffmpeg', '-hide_banner', '-i', wav, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True
        ).stderr
        lufs = float(r.split('Integrated loudness:')[1].split('I:')[1].split('LUFS')[0])
        subprocess.run(
            [
                'ffmpeg',
                '-v',
                'error',
                '-y',
                '-i',
                wav,
                '-af',
                f'volume={loud - lufs:.2f}dB,alimiter=limit=.93:level=0',
                '-c:a',
                'libmp3lame',
                '-b:a',
                '112k',
                f'{OUT}/{self.name}.mp3',
            ],
            check=True,
        )
        print(
            f'{self.name:7} {self.L / SR:7.3f} s  {lufs:6.1f} LUFS before  peak {np.abs(out).max():.2f}  {os.path.getsize(f"{OUT}/{self.name}.mp3") // 1024} KB'
        )
        note(self.name, self.L / SR)


def note(name, long):
    """how long every tune is, for platform/music.js"""
    f = f'{ROOT}/src/data/tunes.js'
    t = json.loads(open(f).read().split('LF.tunes = ')[1].rstrip().rstrip(';')) if os.path.exists(f) else {}
    t[name] = round(long, 6)
    open(f, 'w').write(
        '/* written by tools/sound/tunes.py: how many seconds every tune goes before it comes round */\nLF.tunes = '
        + json.dumps(t)
        + ';\n'
    )


SONG = 'D4:1.5 E4:.5 F4:1 A4:1 | G4:1.5 F4:.5 E4:1 D4:1 | F4:1 G4:1 A4:1.5 B4:.5 | A4:3 r:1 | C5:1.5 B4:.5 A4:1 G4:1 | A4:1 F4:1 E4:1 D4:1 | C4:1 E4:1 F4:.5 E4:.5 C4:1 | D4:3 r:1'


def vaka():
    """home: one lyre, one fire"""
    p = Piece('vaka', 66, 4, 16, 1.7, 2200)
    chords = [
        'D3 A3 D4 F4',
        'C3 G3 C4 E4',
        'F3 A3 C4 F4',
        'D3 A3 D4 F4',
        'F3 A3 C4 F4',
        'D3 A3 D4 F4',
        'C3 G3 C4 E4',
        'D3 A3 D4 A3',
    ]
    for r in (0, 8):
        for i, c in enumerate(chords):
            a, b, d, e = c.split()
            p.picks(
                f'{a} {b} {d} {e} {d} {b} {d} {b}',
                r + i + 1,
                0.5,
                0.34 if r == 0 else 0.4,
                -0.3,
                0.34,
                0.45,
                3.2,
                bright=0.35,
            )
        p.line(B.lyre, SONG, r + 1, 0.82, 0.12, 0.36, 0.8, 1.6, ring=3.6, bright=0.6)
    p.line(B.flute, 'r:4 r:4 r:4 E5:1 D5:1 C5:1 A4:1 | C5:3 r:1 | r:4 | G4:2 A4:2 | A4:3 r:1', 1, 0.16, 0.35, 0.6, 0.7)
    p.line(B.fiddle, 'A3:4 G3:4 A3:4 A3:4 | C4:4 A3:4 G3:4 A3:4', 9, 0.15, -0.45, 0.6, 0.7, 0.3, dark=0.9)
    p.line(B.fiddle, 'F4:4 E4:4 F4:4 F4:4 | F4:4 D4:4 E4:4 F4:4', 9, 0.11, 0.5, 0.6, 0.7, 0.3, dark=0.9)
    p.put(B.drone(hz('D2'), 16 * 4 * p.sec + 0.6, 0.5, 420), 0, 0.24, 0, 0.2, 0)
    for bar in range(9, 17):
        p.put(B.drum(0.4, 60, 0.5, 0.12), p.at(bar), 0.28, 0, 0.3)
    return p.finish()


def fells():
    """hall one: walking north over the bare fells"""
    p = Piece('fells', 84, 4, 24, 2.3, 2600)
    D, C, F, A = (
        'D3 A3 F4 A3 D4 A3 F4 A3',
        'C3 G3 E4 G3 C4 G3 E4 G3',
        'F3 C4 A4 C4 F4 C4 A4 C4',
        'A2 E3 C4 E3 A3 E3 C4 E3',
    )
    p.picks('|'.join([D, C, F, D, F, D, C, D]), 1, 0.5, 0.5, -0.32)
    p.picks('|'.join([D, C, F, A, D, C, F, D]), 9, 0.5, 0.46, -0.32)
    p.picks('|'.join([D, C, F, D, F, D, C, D]), 17, 0.5, 0.54, -0.32)
    p.line(B.fiddle, SONG, 1, 0.46, 0.18, 0.42, 0.82, 0.05, grace=0.3, glide=0.35)
    p.line(
        B.flute,
        'A4:1 D5:1.5 E5:.5 D5:1 | C5:1.5 D5:.5 G4:2 | A4:1 C5:1.5 D5:.5 C5:1 | A4:.5 G4:.5 E4:3 | F4:1 A4:1.5 B4:.5 A4:1 | G4:1 E4:1.5 F4:.5 G4:1 | A4:1 G4:.5 F4:.5 E4:1 C4:1 | D4:3.5 r:.5',
        9,
        0.36,
        0.3,
        0.55,
        0.8,
        0.05,
        grace=0.35,
    )
    p.line(B.fiddle, SONG, 17, 0.46, 0.22, 0.42, 0.88, 0.05, grace=0.35, glide=0.35)
    p.line(
        B.fiddle,
        'F3:1.5 G3:.5 A3:1 F3:1 | E3:1.5 D3:.5 C3:1 G3:1 | A3:1 B3:1 C4:2 | F3:3 r:1 | A3:1.5 G3:.5 F3:1 E3:1 | F3:1 D3:1 C3:1 F3:1 | G3:1 G3:1 A3:1 G3:1 | F3:3 r:1',
        17,
        0.27,
        -0.4,
        0.45,
        0.75,
        0.05,
        dark=0.8,
    )
    p.chords(
        B.choir,
        'D3 A3 | C3 G3 | F3 C4 | D3 A3 | F3 C4 | D3 A3 | C3 G3 | D3 A3',
        17,
        4,
        0.13,
        0.7,
        0.5,
        vel=0.8,
        vowel='oh',
    )
    p.chords(
        B.choir,
        'A3 D4 | G3 C4 | A3 C4 | E3 A3 | A3 D4 | G3 C4 | A3 C4 | A3 D4',
        9,
        4,
        0.07,
        0.7,
        0.5,
        vel=0.8,
        vowel='oo',
    )
    p.put(B.drone(hz('D2'), 24 * 4 * p.sec + 0.6, 0.5, 520), 0, 0.26, 0, 0.2, 0)
    big, soft = (lambda: B.drum(0.8, 64, 0.42, 0.45)), (lambda: B.drum(0.5, 78, 0.3, 0.3))
    p.beat(
        range(1, 9),
        [(big, (0,), 0.5, 0, 0.25), (soft, (2, 3.5), 0.34, 0.08, 0.25), (lambda: B.tap(0.5), (1.5, 3), 0.2, 0.3, 0.3)],
    )
    p.beat(
        range(9, 17),
        [
            (big, (0, 2.5), 0.44, 0, 0.25),
            (lambda: B.tap(0.5), (1, 2, 3, 3.5), 0.17, 0.3, 0.3),
            (lambda: B.shaker(0.4), np.arange(0, 4, 0.5), 0.1, -0.45, 0.3),
        ],
    )
    p.beat(
        range(17, 25),
        [
            (big, (0, 1.5, 2.5), 0.56, 0, 0.25),
            (soft, (2, 3, 3.5), 0.36, 0.1, 0.25),
            (lambda: B.tap(0.6), (0.5, 1, 2, 3), 0.2, 0.32, 0.3),
            (lambda: B.shaker(0.4), np.arange(0, 4, 0.5), 0.13, -0.45, 0.3),
        ],
    )
    return p.finish()


def keel():
    """hall two: under the frozen wave. Three beats to a bar, for rowing"""
    p = Piece('keel', 104, 3, 36, 3.0, 2100)
    E, D, C, b, G, A = (
        'E3 B3 E4 G4 E4 B3',
        'D3 A3 D4 F#4 D4 A3',
        'C3 G3 C4 E4 C4 G3',
        'B2 F#3 B3 D4 B3 F#3',
        'G2 D3 G3 B3 G3 D3',
        'A2 E3 A3 C4 A3 E3',
    )
    p.picks('|'.join([E, E, D, D, C, C, b, b, G, G, D, D, A, D, E, E]), 1, 0.5, 0.44, 0.3, 0.4, 0.55, 3.0)
    p.picks('|'.join([C, D, E, E, C, D, G, b, A, b, E, E]), 17, 0.5, 0.46, 0.3, 0.4, 0.6, 3.0)
    p.picks('|'.join([E, D, C, D, E, D, C, b]), 29, 0.5, 0.4, 0.3, 0.45, 0.5, 3.4)
    p.line(
        B.fiddle,
        'E4:2 G4:1 | B4:3 | A4:2 F#4:1 | D4:3 | E4:2 G4:1 | C5:2 B4:1 | B4:3 | F#4:3 | G4:2 B4:1 | D5:3 | A4:2 F#4:1 | F#4:3 | C5:2 A4:1 | G4:1 A4:1 F#4:1 | E4:3 | E4:2 r:1',
        1,
        0.44,
        -0.18,
        0.55,
        0.8,
        0.06,
        grace=0.25,
        glide=0.5,
    )
    p.line(
        B.horn,
        'G3:3 | F#3:2 A3:1 | B3:3 | B3:2 G3:1 | E4:3 | D4:2 C4:1 | B3:3 | B3:3 | A3:2 C4:1 | B3:2 F#3:1 | E3:3 | E3:3',
        17,
        0.24,
        0.1,
        0.6,
        0.7,
        0.08,
        bright=0.35,
    )
    p.line(
        B.flute,
        'B4:3 | A4:2 D5:1 | E5:3 | r:3 | G5:2 E5:1 | F#5:2 E5:1 | D5:3 | r:3 | E5:2 C5:1 | D5:2 B4:1 | B4:3 | r:3',
        17,
        0.2,
        -0.4,
        0.7,
        0.7,
        0.05,
        grace=0.2,
    )
    p.chords(
        B.choir,
        'E3 B3 | D3 A3 | C3 G3 | B2 F#3 | G2 D3 | D3 A3 | A2 E3 | E3 B3',
        1,
        6,
        0.10,
        0.75,
        0.5,
        vel=0.8,
        vowel='mm',
        voices=8,
    )
    p.chords(
        B.choir,
        'C3 G3 E4 | D3 A3 F#4 | E3 B3 G4 | E3 B3 G4 | C3 G3 E4 | D3 A3 F#4 | G2 D3 B3 | B2 F#3 D4 | A2 E3 C4 | B2 F#3 D4 | E3 B3 E4 | E3 B3 E4',
        17,
        3,
        0.12,
        0.75,
        0.6,
        vel=0.8,
        vowel='oh',
        voices=8,
    )
    p.line(B.flute, 'r:3 | r:3 | E4:2 G4:1 | F#4:3 | r:3 | r:3 | G4:2 E4:1 | F#4:3', 29, 0.2, -0.3, 0.75, 0.65)
    p.put(B.drone(hz('E2'), 36 * 3 * p.sec + 0.6, 0.5, 420), 0, 0.23, 0, 0.25, 0)
    n = p.L
    t = np.arange(n) / SR
    k = 6
    sea = B.low(B.band(B.rng.normal(0, 1, n), 520, 0.5), 1500) * (
        0.25 + 0.75 * (0.5 - 0.5 * np.cos(2 * np.pi * k * t / (n / SR))) ** 2
    )
    sea /= np.abs(sea).max()
    p.put(sea, 0, 0.16, -0.5, 0.3, 0)
    p.put(np.roll(sea, n // (2 * k)), 0, 0.16, 0.5, 0.3, 0)
    p.beat(
        range(1, 29),
        [(lambda: B.drum(0.75, 56, 0.55, 0.3), (0,), 0.5, 0, 0.35), (lambda: B.tap(0.4), (2,), 0.13, 0.35, 0.4)],
    )
    p.beat(
        range(17, 29),
        [
            (lambda: B.drum(0.5, 74, 0.3, 0.25), (1.5, 2), 0.26, 0.1, 0.35),
            (lambda: B.shaker(0.3, 0.09), (1, 2), 0.1, -0.4, 0.4),
        ],
    )
    p.beat(range(29, 37), [(lambda: B.drum(0.5, 56, 0.6, 0.15), (0,), 0.34, 0, 0.4)])
    return p.finish()


def holt():
    """hall three: the wood that moves when nobody looks"""
    p = Piece('holt', 176, 6, 32, 2.6, 3000)
    G, F, C, D, b = (
        'G2 D3 Bb3 D4 Bb3 D3',
        'F2 C3 A3 C4 A3 C3',
        'C3 G3 E4 G4 E4 G3',
        'D3 A3 F4 A4 F4 A3',
        'Bb2 F3 D4 F4 D4 F3',
    )
    one = [G, G, F, F, C, G, F, D]
    p.picks('|'.join(one + one[:6] + [D, G]), 1, 1, 0.42, -0.3, 0.42, 0.55, 2.8, bright=0.6)
    p.picks('|'.join([G, b, F, C, G, b, D, D]), 17, 1, 0.38, -0.3, 0.42, 0.5, 2.8)
    p.picks('|'.join(one[:6] + [D, G]), 25, 1, 0.44, -0.3, 0.42, 0.58, 2.8, bright=0.6)
    air = 'D5:3 Bb4:2 A4:1 | G4:5 r:1 | A4:3 C5:2 A4:1 | F4:5 r:1 | E4:3 G4:2 C5:1 | Bb4:2 A4:1 G4:3 | '
    p.line(
        B.flute,
        air + 'F4:3 A4:2 F4:1 | D4:5 r:1 | ' + air + 'A4:2 F4:1 E4:2 D4:1 | G4:5 r:1',
        1,
        0.4,
        0.25,
        0.6,
        0.8,
        0.05,
        grace=0.5,
    )
    p.line(
        B.fiddle,
        'Bb3:3 C4:2 D4:1 | F4:3 D4:2 Bb3:1 | C4:3 A3:3 | G3:5 r:1 | Bb3:2 A3:1 G3:3 | D3:3 F3:3 | A3:3 F3:2 E3:1 | D3:6',
        17,
        0.36,
        0.05,
        0.5,
        0.8,
        0.06,
        glide=0.6,
        dark=0.7,
    )
    p.line(B.flute, air + 'A4:2 F4:1 E4:2 D4:1 | G4:5 r:1', 25, 0.38, 0.28, 0.6, 0.8, 0.05, grace=0.5)
    p.line(B.fiddle, 'Bb3:6 | Bb3:6 | A3:6 | A3:6 | G3:6 | G3:6 | F3:6 | G3:6', 25, 0.16, -0.4, 0.6, 0.7, 0.2, dark=0.9)
    p.line(B.fiddle, 'D3:12 | C3:12 | G3:6 D3:6 | D3:12', 9, 0.13, -0.45, 0.6, 0.7, 0.2, dark=0.9)
    p.chords(
        B.choir,
        'G3 D4 | Bb3 F4 | A3 C4 | G3 C4 | G3 D4 | Bb3 D4 | A3 D4 | F3 A3',
        17,
        6,
        0.10,
        0.8,
        0.6,
        vel=0.8,
        vowel='oo',
        voices=6,
    )
    p.put(B.drone(hz('G2'), 32 * 6 * p.sec + 0.6, 0.5, 380), 0, 0.15, 0, 0.25, 0)
    p.line(lambda f, d, v: B.flute(f, d, v, 0), 'r:6 | r:6 | r:6 | r:3 D4:1 r:.5 D4:1.5', 13, 0.13, -0.7, 0.85, 0.7)
    p.beat(
        range(1, 33),
        [
            (lambda: B.wood(0.5, 760), (0,), 0.13, 0.4, 0.5),
            (lambda: B.wood(0.4, 610), (3, 5), 0.10, 0.5, 0.5),
            (lambda: B.drum(0.5, 70, 0.34, 0.2), (0,), 0.32, 0, 0.35),
        ],
    )
    p.beat(
        range(9, 33),
        [
            (lambda: B.drum(0.35, 92, 0.25, 0.2), (3,), 0.24, 0.1, 0.35),
            (lambda: B.shaker(0.3, 0.07), (2, 5), 0.08, -0.5, 0.5),
        ],
    )
    p.beat(range(25, 33), [(lambda: B.tap(0.4), (1, 2, 4), 0.12, 0.3, 0.4)])
    return p.finish()


def deep():
    """hall four: two hundred anvils"""
    p = Piece('deep', 92, 4, 24, 3.2, 2400)
    hum = 'C3:1.5 C3:.5 Eb3:1 F3:1 | G3:2 F3:1 Eb3:1 | '
    low = hum + 'Ab2:1.5 Ab2:.5 C3:1 Eb3:1 | Bb2:2 D3:1 F3:1 | ' + hum + 'F3:1.5 F3:.5 Eb3:1 C3:1 | G2:2 Bb2:1 D3:1'
    p.line(lambda f, d, v: B.choir(f, d, v, 'oh', 6, 0.1), low, 1, 0.34, -0.12, 0.55, 0.85, 0.05)
    p.line(lambda f, d, v: B.choir(f, d, v, 'oh', 6, 0.1), low, 17, 0.36, -0.12, 0.55, 0.9, 0.05)
    p.line(
        lambda f, d, v: B.choir(f, d, v, 'mm', 6, 0.2),
        'C3:4 Bb2:4 Ab2:4 G2:4 | C3:4 Bb2:4 F3:4 G2:4',
        9,
        0.24,
        -0.12,
        0.6,
        0.8,
        0.2,
    )
    p.line(B.fiddle, low, 1, 0.16, 0.3, 0.4, 0.7, 0.04, up=-12, dark=0.8)
    p.line(B.fiddle, low, 17, 0.2, 0.3, 0.4, 0.8, 0.04, up=-12, dark=0.8)
    tune = 'C4:1.5 D4:.5 Eb4:1 G4:1 | F4:1.5 Eb4:.5 D4:2 | Eb4:1 C4:1 Ab3:2 | Bb3:1 D4:1 F4:2 | Eb4:1.5 F4:.5 G4:1 C5:1 | Bb4:1.5 G4:.5 F4:2 | Ab4:1 G4:.5 F4:.5 Eb4:1 D4:1 | '
    p.line(B.horn, tune + 'D4:3 r:1', 1, 0.34, 0.15, 0.5, 0.8, 0.04, bright=0.55)
    p.line(B.horn, tune + 'C4:3 r:1', 17, 0.36, 0.15, 0.5, 0.9, 0.04, bright=0.7)
    p.line(B.fiddle, tune + 'C4:3 r:1', 17, 0.22, -0.35, 0.45, 0.85, 0.05, grace=0.25)
    p.picks(
        'C4 G4 Eb4 G4 C5 G4 Eb4 G4 | Bb3 F4 D4 F4 Bb4 F4 D4 F4 | Ab3 Eb4 C4 Eb4 Ab4 Eb4 C4 Eb4 | G3 D4 B3 D4 G4 D4 B3 D4 | C4 G4 Eb4 G4 C5 G4 Eb4 G4 | Bb3 F4 D4 F4 Bb4 F4 D4 F4 | F3 C4 Ab3 C4 F4 C4 Ab3 C4 | G3 D4 B3 D4 G4 D4 B3 D4',
        9,
        0.5,
        0.5,
        -0.3,
        0.4,
        0.66,
        2.6,
        bright=0.7,
    )
    for n, d, bar in (
        ('G6', 0, 9),
        ('Eb6', 0.5, 9),
        ('C6', 1, 9),
        ('F6', 0, 10),
        ('D6', 0.5, 10),
        ('Eb6', 0, 11),
        ('C6', 0.5, 11),
        ('G5', 1, 11),
        ('D6', 0, 12),
        ('B5', 0.75, 12),
        ('G6', 0, 13),
        ('C7', 0.5, 13),
        ('F6', 0, 14),
        ('Bb6', 0.5, 14),
        ('Ab6', 0, 15),
        ('F6', 0.5, 15),
        ('G6', 0, 16),
        ('D6', 1, 16),
    ):
        p.put(B.bell(hz(n), 0.5), p.at(bar, d), 0.22, 0.45, 0.6)
    p.put(B.drone(hz('C2'), 24 * 4 * p.sec + 0.6, 0.5, 420), 0, 0.22, 0, 0.2, 0)
    hit = lambda f, v: (lambda: B.anvil(v, f))
    big = lambda: B.drum(0.9, 54, 0.5, 0.45)
    p.beat(
        [*range(1, 9), *range(17, 25)],
        [
            (big, (0, 2), 0.56, 0, 0.3),
            (lambda: B.drum(0.5, 72, 0.3, 0.3), (1.5, 3.5), 0.32, 0.1, 0.3),
            (hit(1040, 0.55), (1,), 0.15, -0.4, 0.5),
            (hit(1270, 0.5), (3,), 0.13, 0.42, 0.5),
            (lambda: B.wood(0.4, 520), (0.5, 2.5), 0.12, 0.3, 0.4),
        ],
    )
    p.beat(range(20, 25, 4), [(hit(1160, 0.5), (3.5, 3.75), 0.11, 0, 0.5)])
    p.beat((8, 24), [(hit(1160, 0.5), (3.25, 3.5, 3.75), 0.10, 0.1, 0.5)])
    p.beat(
        range(9, 17),
        [
            (lambda: B.drum(0.6, 54, 0.5, 0.2), (0,), 0.42, 0, 0.3),
            (lambda: B.tap(0.4), (1, 2.5, 3), 0.14, 0.3, 0.35),
            (hit(1270, 0.35), (3,), 0.06, 0.5, 0.7),
        ],
    )
    return p.finish()


def boss():
    """somebody large is standing in the road"""
    p = Piece('boss', 132, 4, 32, 2.0, 2600)
    D, Bb, G, A = (
        'D3:.5 D3:.5 D3:.5 F3:.5 D3:.5 D3:.5 E3:.5 C3:.5',
        'Bb2:.5 Bb2:.5 Bb2:.5 D3:.5 Bb2:.5 Bb2:.5 C3:.5 A2:.5',
        'G2:.5 G2:.5 G2:.5 Bb2:.5 G2:.5 G2:.5 A2:.5 F2:.5',
        'A2:.5 A2:.5 A2:.5 C#3:.5 A2:.5 A2:.5 B2:.5 G2:.5',
    )
    walk = ' '.join([D, D, Bb, Bb, G, G, A, A])
    saws = lambda f, d, v: B.fiddle(f, d * 0.82, v, 0, None, 0.55)
    for bar, g in ((1, 0.30), (9, 0.32), (25, 0.36)):
        p.line(saws, walk, bar, g, -0.2, 0.25, 0.85, 0)
        p.line(saws, walk, bar, g * 0.55, 0.35, 0.25, 0.8, 0, up=-12)
    p.line(saws, ' '.join([D, D, Bb, Bb]), 21, 0.3, -0.2, 0.25, 0.8, 0)
    call = (
        'D4:2 A4:2 | G4:1.5 F4:.5 E4:2 | F4:2 D4:2 | E4:1 F4:1 D4:2 | D4:2 G4:2 | Bb4:1.5 A4:.5 G4:2 | A4:4 | C#4:3 r:1'
    )
    p.line(B.horn, call, 9, 0.42, 0.1, 0.42, 0.9, 0.04, bright=0.75)
    p.line(B.horn, call, 25, 0.4, 0.12, 0.42, 0.95, 0.04, bright=0.85)
    p.line(B.fiddle, call, 25, 0.24, -0.4, 0.4, 0.9, 0.05, up=12, dark=0.2, glide=0.3)
    p.line(
        B.horn,
        'F3:4 | E3:4 | D3:4 | D3:4 | Bb3:4 | G3:4 | E4:4 | E3:3 r:1',
        25,
        0.24,
        -0.3,
        0.45,
        0.8,
        0.05,
        bright=0.5,
    )
    voices = 'D3 A3 F4 | Bb2 F3 D4 | G2 D3 Bb3 | A2 E3 C#4'
    p.chords(B.choir, voices, 1, 8, 0.16, 0.6, 0.6, vel=0.85, vowel='oh', voices=8)
    p.chords(
        B.choir, 'D3 A3 D4 | D3 Bb3 D4 | D3 G3 Bb3 | C#3 E3 A3', 17, 8, 0.2, 0.65, 0.6, vel=0.9, vowel='ah', voices=8
    )
    p.chords(B.choir, voices, 25, 8, 0.2, 0.6, 0.6, vel=0.9, vowel='ah', voices=8)
    p.put(B.drone(hz('D2'), 32 * 4 * p.sec + 0.6, 0.5, 480), 0, 0.16, 0, 0.2, 0)
    war, tom = (lambda: B.drum(0.95, 50, 0.42, 0.6)), (lambda: B.drum(0.7, 88, 0.24, 0.5))
    skin = lambda: B.tap(0.6)
    p.beat(
        [*range(1, 17), *range(25, 33)],
        [
            (war, (0, 1.5, 3), 0.62, 0, 0.25),
            (tom, (2, 3.5), 0.36, 0.2, 0.25),
            (skin, np.arange(0, 4, 0.5), 0.16, 0.4, 0.25),
            (lambda: B.shaker(0.4, 0.035), np.arange(0.25, 4, 0.5), 0.09, -0.45, 0.25),
        ],
    )
    p.beat((8, 16, 24, 32), [(tom, (2.5, 2.75, 3.25, 3.75), 0.4, -0.2, 0.25)])
    p.beat(range(17, 21), [(war, (0,), 0.62, 0, 0.35), (tom, (2.5, 3), 0.3, 0.2, 0.35)])
    p.beat(
        range(21, 25),
        [
            (war, (0, 1.5, 3), 0.55, 0, 0.3),
            (tom, (0.5, 2, 2.5, 3.5), 0.32, 0.2, 0.3),
            (skin, np.arange(0, 4, 0.5), 0.16, 0.4, 0.25),
        ],
    )
    return p.finish(-16)


ALL = dict(vaka=vaka, fells=fells, keel=keel, holt=holt, deep=deep, boss=boss)
if __name__ == '__main__':
    for n in sys.argv[1:] or ALL:
        ALL[n]()
