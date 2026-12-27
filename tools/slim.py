"""slim.py [--go] [file or folder ...]: makes see-through pictures smaller without touching a single colour.
In a webp the outline (how see-through each dot is) is stored apart from the colours. Saved the usual way it takes up a quarter of the whole game. This stores it again with 56 steps instead of 176: no dot changes by more than 4 of 255, and the colours are copied over byte for byte, so running it twice costs nothing.
Without --go it only says what it would save. With no names it does all of assets/.
A picture that has changed loses the content label that the project drive had put on it, because that label belongs to the old bytes. The drive puts on a new one when the picture is saved there.
"""

import io, os, struct, sys, glob, multiprocessing as mp
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
STEPS, MOST = (
    75,
    4,
)  # STEPS: Pillow's alpha_quality (75 is 56 steps, 70 is 16 and starts to show in soft shadows). MOST: the biggest change allowed
HERE = os.path.dirname(os.path.abspath(__file__))


def read(b):
    i, out = 12, []
    while i + 8 <= len(b):
        k, n = b[i : i + 4], struct.unpack('<I', b[i + 4 : i + 8])[0]
        out.append((k, b[i + 8 : i + 8 + n]))
        i += 8 + n + (n & 1)
    return out


def write(parts):
    body = b'WEBP' + b''.join(k + struct.pack('<I', len(c)) + c + (b'\0' if len(c) & 1 else b'') for k, c in parts)
    return b'RIFF' + struct.pack('<I', len(body)) + body


def slim(b):
    """The same picture with a smaller outline, or None if there is nothing to gain."""
    parts = read(b)
    kinds = [k for k, _ in parts]
    if b'ALPH' not in kinds or b'VP8 ' not in kinds or b'ANIM' in kinds:
        return None
    a = np.array(Image.open(io.BytesIO(b)).convert('RGBA'))
    flat = np.zeros_like(a)
    flat[..., 3] = a[..., 3]
    o = io.BytesIO()
    Image.fromarray(flat).save(o, 'WEBP', quality=0, method=6, alpha_quality=STEPS)
    new = dict(read(o.getvalue())).get(b'ALPH')
    old = dict(parts)[b'ALPH']
    if new is None or len(new) > len(old) * 0.97:
        return None
    c = write([(k, new if k == b'ALPH' else d) for k, d in parts if k in (b'VP8X', b'ICCP', b'ALPH', b'VP8 ')])
    z = np.array(Image.open(io.BytesIO(c)).convert('RGBA'))
    seen = a[..., 3] > 0
    if np.abs(z[..., 3].astype(int) - a[..., 3]).max() > MOST or (z[..., :3][seen] != a[..., :3][seen]).any():
        return None
    return c


def one(job):
    f, go = job
    b = open(f, 'rb').read()
    c = slim(b)
    if c is None:
        return f, len(b), len(b)
    if go:
        with open(f + '.new', 'wb') as h:
            h.write(c)
        os.replace(f + '.new', f)
    return f, len(b), len(c)


if __name__ == '__main__':
    go = '--go' in sys.argv
    names = [a for a in sys.argv[1:] if a != '--go'] or [os.path.join(HERE, '..', 'assets')]
    files = sorted(f for n in names for f in (glob.glob(n + '/**/*.webp', recursive=True) if os.path.isdir(n) else [n]))
    with mp.Pool() as p:
        rows = p.map(one, [(f, go) for f in files], chunksize=4)
    was, now = sum(r[1] for r in rows), sum(r[2] for r in rows)
    for f, a, b in sorted(rows, key=lambda r: r[2] - r[1])[:12]:
        print('%6d KB less  %s' % ((a - b) // 1024, os.path.relpath(f, HERE)))
    print(
        '%d of %d pictures %s smaller: %.2f MB instead of %.2f, %.2f MB saved'
        % (
            sum(b < a for _, a, b in rows),
            len(rows),
            'are' if go else 'could be',
            now / 1e6,
            was / 1e6,
            (was - now) / 1e6,
        )
    )
