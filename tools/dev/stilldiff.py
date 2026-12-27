import sys, glob, os
from PIL import Image, ImageChops
import numpy as np

a, b = sys.argv[1:3]
for f in sorted(glob.glob(a + '/*.png'), key=lambda p: (int(os.path.basename(p).split('.')[0].split('-')[0]), p)):
    n = os.path.basename(f)
    g = os.path.join(b, n)
    if not os.path.exists(g):
        print(n, 'missing')
        continue
    A, B = Image.open(f).convert('RGB'), Image.open(g).convert('RGB')
    if A.size != B.size:
        print(n, A.size, B.size)
        continue
    d = np.asarray(ImageChops.difference(A, B)).max(2)
    big = d > 24
    ys, xs = np.nonzero(big)
    print(
        n,
        'mean',
        round(float(d.mean()), 2),
        'max',
        int(d.max()),
        'dots over 24:',
        int(big.sum()),
        f'at x {xs.min()}-{xs.max()} y {ys.min()}-{ys.max()}' if len(xs) else '',
    )
