"""Turns the story thread's files into data for the game: python3 tools/take-story.py <folder that holds skald-lines.json, screen-lines.json, first-hall-scenes.json ...>
src/data/lines.js   what Kraka says, how she tells the bosses again, and what the heroes say to each other
src/data/story.js   on-screen words, choices, boss hints and named gear, laid over text.js and pieces.js
src/data/scenes.js  the short scenes of every hall, in the order they play
src/data/home.js    what is said about the harbour, the cub, the forge, the book, the giant, the shop and the things on the shelf
Straight quotes become curly ones. Keys that start with an underscore are notes for people and are left out."""

import json, os, re, sys

src = sys.argv[1]
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
HALLS = ['second-hall.json', 'third-hall.json', 'fourth-hall.json']


def curl(s):
    s = re.sub(r'(^|[\s(\[—“])\'(?=\w)', r'\1‘', s)
    s = s.replace("'", '’')
    return re.sub(r'(^|[\s(\[‘])"', r'\1“', s).replace('"', '”')


def walk(v):
    if isinstance(v, str):
        return curl(v)
    if isinstance(v, list):
        return [walk(x) for x in v]
    if isinstance(v, dict):
        return {k: walk(x) for k, x in v.items() if not k.startswith('_')}
    return v


def read(f):
    p = os.path.join(src, f)
    return walk(json.load(open(p))) if os.path.exists(p) else None


def write(name, head, parts):
    out = (
        f'/* {head} Written by tools/take-story.py from the story thread’s files. Change the words there, not here. */\n'
        + ''.join(f'{a}{json.dumps(v, ensure_ascii=False, indent=1)}{z};\n' for a, v, z in parts)
    )
    open(os.path.join(here, 'src/data', name), 'w').write(out)
    print(name, len(out) // 1024, 'KB')


skald, board, screen, first = (
    read(f) for f in ('skald-lines.json', 'board-lines.json', 'screen-lines.json', 'first-hall-scenes.json')
)
halls = [h for h in map(read, HALLS) if h]
lines = skald['lines']
lines['return'] = board.pop('return')
for h in halls:
    lines['boss_beaten'].update(h['boss_beaten'])
    board['boss_hints'].update(h['text'].get('krakaHint', {}))
board['wrong'] = next((h['wrong'] for h in halls if 'wrong' in h), {})
lines['retold'] = read('told-again.json')
write(
    'lines.js',
    'Kraka’s lines. She never guesses, and her numbers are exact.',
    [
        ('LF.lines = ', lines, ''),
        ('/* lines that only fit in one hall */\nLF.hallLines = ', {h['hall']['id']: h['lines'] for h in halls}, ''),
        ('LF.told = ', board, ''),
    ],
)

HOME = dict(
    harbour='name boats opensLine out back early feather',
    cub='name sizes naming fed full home gifts afterSettle',
    forge='name smith opensLine quench asks suggestions named lines',
)
home = {k: {f: h[k][f] for f in want.split() if f in h[k]} for k, want in HOME.items() for h in halls if k in h}
home.update({k: screen[k] for k in ('giant', 'book', 'shop') if k in screen})
if screen.get('harbour'):
    home['harbour'].update(screen['harbour'])
home['shelf'] = read('found-things.json')
write('home.js', 'Words for what opens at home.', [('LF.home = ', home, '')])

text = {k: v for k, v in screen.items() if k not in ('pieces', 'gift', 'bossHint', 'giant', 'book', 'shop', 'harbour')}
text['gifts'] = screen['gift']
by = {k: {} for k in ('places', 'bossBefore', 'bossAfter', 'bossHint', 'foeHint', 'choice', 'after')}
by['bossHint'].update(screen['bossHint'])
for h in halls:
    t = h['text']
    for k in ('places', 'bossBefore', 'bossAfter', 'bossHint', 'foeHint'):
        by[k].update(t.get(k, {}))
    by['choice'][h['hall']['id']] = t['choice']
    by['after'][h['hall']['id']] = dict(raid=t.get('afterRaid', ''), settle=t.get('afterSettle', ''))
    for k in ('holesFirst', 'goldFirst', 'changelingFirst'):
        if k in t:
            text[k] = t[k]
pieces = {int(k): v for k, v in screen['pieces'].items()}
for h in halls:
    pieces.update({int(k): v for k, v in h.get('pieces', {}).items()})
write(
    'story.js',
    'Words on the screen.',
    [
        ('Object.assign(LF.text, ', text, ')'),
        *[(f'Object.assign(LF.text.{k} ??= {{}}, ', v, ')') for k, v in by.items() if v],
        ('LF.pieces = ', dict(sorted(pieces.items())), ''),
    ],
)

scenes = {}
for h in [dict(hall=dict(id=first['hall']), scenes=first['scenes'])] + halls:
    scenes[h['hall']['id']] = [{('n' if k == 'stage' else k): v for k, v in s.items()} for s in h['scenes']]
write(
    'scenes.js',
    'Short scenes. n is the cairn, when is before or after its fight, or settle, raid or end once the hall is won. Each line is [who, words], and * is what everyone sees.',
    [('LF.scenes = ', scenes, '')],
)
print({k: len(v) for k, v in scenes.items()}, 'pieces', list(pieces))
for h in halls:
    print(
        h['hall']['id'],
        'text keys:',
        [k for k in h['text'] if k not in by and k not in ('krakaHint', 'afterRaid', 'afterSettle')],
    )
