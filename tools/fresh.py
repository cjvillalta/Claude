"""fresh.py [--go]: which drawn art is newer than what the game holds. With --go it packs it.

Figures: art/film/<id>/ against assets/figures/<id>.webp. Cards: art/cards/<id>.png against assets/cards/<id>.webp. Map: art/map/*.webp against assets/map/.
A figure is left alone while its folder still changes (its newest file is under two minutes old) or while it lacks idle1, walk1 and wind (a weekly giant: its eight pictures).
"""

import os, sys, glob, time, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = '/mnt/project-files/art'
go = '--go' in sys.argv
T = os.path.getmtime


def run(*a):
    print('  ', ' '.join(a))
    go and subprocess.run([sys.executable, *a], cwd=ROOT, check=True)


film, wait = [], []
for d in sorted(glob.glob(ART + '/film/*/')):
    id = os.path.basename(d[:-1])
    f = glob.glob(d + '*.png')
    if not f or id == 'moves':
        continue
    out = f'{ROOT}/assets/figures/{id}.webp'
    new = max(map(T, f))
    names = {os.path.basename(x)[:-4].split('-', 1)[1] for x in f}
    if os.path.exists(out) and T(out) >= new:
        continue
    done = (
        {'idle1', 'walk1', 'wind'} <= names
        or {'idle1', 'idle2', 'wind', 'slam1', 'slam2', 'hit', 'hurt', 'after'} <= names
        and not any('/up-' in x for x in f)
    )  # the weekly giants never take a step
    (film if time.time() - new > 120 and done else wait).append(id)
cards = [
    i
    for i in (os.path.basename(f)[:-4] for f in sorted(glob.glob(ART + '/cards/*.png')))
    if not os.path.exists(f'{ROOT}/assets/cards/{i}.webp')
    or T(f'{ROOT}/assets/cards/{i}.webp') < T(f'{ART}/cards/{i}.png')
]
marks = [
    f
    for f in glob.glob(ART + '/map/landmark-*.webp')
    if not os.path.exists(f'{ROOT}/assets/map/{os.path.basename(f)}')
    or T(f'{ROOT}/assets/map/{os.path.basename(f)}') < T(f)
]
if film:
    run('tools/pack-film.py', *film)
if cards:
    run('tools/pack-cards.py', *cards)
if marks:
    run('tools/pack-map.py')
print('new:', film + cards + [os.path.basename(m) for m in marks], ' still being drawn:', wait)
