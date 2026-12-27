"""pack-people.py [id ...]: the big portraits for the story scenes. Reads see-through pictures from the folders below (the newest wins; cutout.py makes them from the cards),
fades them out at the bottom, writes assets/people/<id>.webp and the list in src/data/people.js. Every picture keeps the card's framing, so all heads sit at the same height.
Portraits in DONE are painted like the heroes and come finished: they are copied as they are.
"""

import sys, os, glob, json, shutil
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FROM = ['/mnt/project-files/art/people', '/home/user/art2/cut']
DONE = '/mnt/project-files/art/people/finished'
NOBODY = {'drowned', 'jotunn'}  # they have a picture, but nobody in the story speaks with it
OUT = f'{ROOT}/assets/people'
W, H = 620, 853
os.makedirs(OUT, exist_ok=True)
got = {}
for d in FROM:
    for f in glob.glob(f'{d}/*.png'):
        i = os.path.basename(f)[:-4]
        if i != 'hall' and (i not in got or os.path.getmtime(f) > os.path.getmtime(got[i])):
            got[i] = f
done = {os.path.basename(f)[:-5]: f for f in glob.glob(f'{DONE}/*.webp')}


def grade(im):
    '''the heroes are cut from their cards. Everybody else is drawn for the scenes in a paler light, so they get more colour and contrast, a warm light round the edge and a darker coat, to stand beside the heroes'''
    a = np.array(im)
    al = im.getchannel('A')
    c = a[..., :3].astype(np.float32) / 255
    g = (c * (0.3, 0.59, 0.11)).sum(-1, keepdims=True)
    c = np.clip(g + (c - g) * 1.22, 0, 1) ** 1.1
    c = 0.47 + (c - 0.47) * 1.16
    solid, near, wide = [
        np.asarray(q, np.float32) / 255
        for q in (al, al.filter(ImageFilter.GaussianBlur(5)), al.filter(ImageFilter.GaussianBlur(16)))
    ]
    rim = np.clip((solid - near) * 2, 0, 1) ** 1.4 * 0.9 + np.clip((solid - wide) * 1.7, 0, 1) ** 2 * 0.35
    y = np.linspace(0, 1, a.shape[0])[:, None]
    c *= (1 - 0.2 * np.clip((y - 0.55) / 0.45, 0, 1))[..., None]
    c = 1 - (1 - np.clip(c, 0, 1)) * (1 - np.array([1, 0.84, 0.58]) * (rim * 0.62)[..., None])
    a[..., :3] = (np.clip(c, 0, 1) * 255).astype(np.uint8)
    return Image.fromarray(a)


for i in sys.argv[1:] or sorted({*got, *done} - NOBODY):
    if i in done:
        shutil.copyfile(done[i], f'{OUT}/{i}.webp')
        print(i, 'copied', os.path.getsize(done[i]) // 1024, 'KB')
        continue
    if i not in got:
        print(i, 'has no picture')
        continue
    im = Image.open(got[i]).convert('RGBA')
    im = im if im.size == (W, H) else im.resize((W, H), Image.LANCZOS)
    if got[i].startswith(FROM[0]):
        im = grade(im)
    a = np.array(im)
    y = np.arange(H) / H
    k = np.clip((1 - y) / 0.14, 0, 1)
    k = (
        k if (a[:2, :, 3] > 60).sum() < 20 else k * np.clip(y / 0.1, 0, 1)
    )  # a crown that goes past the top fades out there too
    a[..., 3] = (a[..., 3] * (k * k * (3 - 2 * k))[:, None]).astype(np.uint8)
    a[a[..., 3] < 3] = 0
    Image.fromarray(a).save(f'{OUT}/{i}.webp', quality=86, method=6, alpha_quality=75)
    print(i, os.path.getsize(f'{OUT}/{i}.webp') // 1024, 'KB')
have = sorted(os.path.basename(f)[:-5] for f in glob.glob(f'{OUT}/*.webp'))
open(f'{ROOT}/src/data/people.js', 'w').write(
    '/* people.js: written by tools/pack-people.py. Who has a big portrait for the story scenes. */\nLF.people = '
    + json.dumps(have)
    + ';\n'
)
