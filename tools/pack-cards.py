"""pack-cards.py [ids]: gets the painted portraits ready for the game.

From /mnt/project-files/art/cards/<id>.png (1280 x 1760, face inside 220..1060 x 140..980, eyes inside y 380..820) to
    assets/cards/<id>.webp   the whole card, for a hero's page
    assets/faces/<id>.webp   the face, for small buttons
    assets/eyes/<id>.webp    the eyes, for the strip that crosses the screen with an Oath
A hero whose card isn't painted yet gets all three from the busts of the phone picture, on their own colours.
"""

import sys, os, glob
import numpy as np
from PIL import Image, ImageFilter, ImageDraw

SRC, BUST = '/mnt/project-files/art/cards', '/home/user/art/ui/pic'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = f'{ROOT}/assets'
FIELD = dict(
    ragna=('#c8412f', '#5a1a18'),
    bersi=('#d99a3e', '#6b3a16'),
    yrsa=('#8fb8cc', '#2f4a5c'),
    dagny=('#e6dcc4', '#8f8672'),
    jorunn=('#7d70b0', '#322b4d'),
    thyra=('#4f9a90', '#173e42'),
    hakon=('#a06c42', '#402813'),
    skeggi=('#4f8456', '#1d3522'),
    valgard=('#3f68b8', '#182a55'),
    ingolf=('#e2aeb0', '#74505a'),
    eldrid=('#d8643a', '#4c1a14'),
    groa=('#6f9a5a', '#22371e'),
)
EYES = dict(
    bersi=110, dagny=128, hakon=118, ingolf=120, jorunn=146, skeggi=122, thyra=118, valgard=118, yrsa=126
)  # height of the eyes in the bust
rgb = lambda h: np.array([int(h[i : i + 2], 16) for i in (1, 3, 5)], np.float32)
for d in ('cards', 'faces', 'eyes'):
    os.makedirs(f'{OUT}/{d}', exist_ok=True)


def field(id, w, h, cx=0.6, cy=0.24):
    a, b = map(rgb, FIELD[id])
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.clip(np.hypot((x / w - cx) / 0.75, (y / h - cy) / 0.95), 0, 1)[..., None]
    return Image.fromarray((a * (1 - r) + b * r).astype(np.uint8), 'RGB').convert('RGBA')


def save(im, kind, id, q):
    im.convert('RGB').save(f'{OUT}/{kind}/{id}.webp', quality=q, method=5)


def painted(id):
    im = Image.open(f'{SRC}/{id}.png').convert('RGB')
    save(im.resize((800, 1100), Image.LANCZOS), 'cards', id, 86)
    save(im.crop((227, 330, 1053, 950)).resize((330, 248), Image.LANCZOS), 'faces', id, 88)
    save(im.crop((120, 380, 1160, 740)).resize((1040, 360), Image.LANCZOS), 'eyes', id, 86)


def stand_in(id):
    b = Image.open(f'{BUST}/{id}.png').convert('RGBA')
    f = field(id, 384, 264)
    f.alpha_composite(b)
    save(f.resize((330, 227), Image.LANCZOS), 'faces', id, 88)
    k = 2.55
    big = b.resize((int(384 * k), int(264 * k)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(3, 70, 2))
    e = field(id, 1040, 360, 0.55, 0.4)
    e.alpha_composite(
        big.crop((0, int(EYES.get(id, 118) * k - 176), big.width, int(EYES.get(id, 118) * k + 184))), (30, 0)
    )
    save(e, 'eyes', id, 86)
    c = field(id, 800, 1100, 0.5, 0.3)
    k = 3.3
    big = b.resize((int(384 * k), int(264 * k)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(4, 60, 2))
    x = (big.width - 800) // 2 - 20
    c.alpha_composite(big.crop((x, 0, x + 800, big.height)), (0, 0))
    g = np.zeros((1100, 800), np.float32)
    g[580:] = np.clip(np.arange(520) / 250, 0, 1)[:, None]
    low = Image.fromarray((g * 255).astype(np.uint8))
    c.paste(Image.new('RGBA', c.size, tuple(int(v) for v in rgb(FIELD[id][1]) * 0.72) + (255,)), (0, 0), low)
    save(c, 'cards', id, 86)


for id in sys.argv[1:] or FIELD:
    if os.path.exists(f'{SRC}/{id}.png'):
        painted(id)
        print(id, 'card')
    elif os.path.exists(f'{BUST}/{id}.png'):
        stand_in(id)
        print(id, 'stand-in')
