"""link.py: keeps the playable link and the shared project folder in step with this folder. Only the Claude that updates the link needs it.

listed <file>   notes what is really live. The file is the saved answer of the tool that lists a link's files
changed         which files differ from what is live: a count, what to take away, and the list to hand to the tool that updates the link
live            run right after an update: from now on what lies here counts as live
backup          copies what changed since the last time to the project folder, and removes there what is gone here"""

import hashlib, json, os, shutil, sys
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
NOTES = os.path.expanduser('~/.longfire')
LIVE, SAVED = NOTES + '/live.json', NOTES + '/saved.json'
SHARED = '/mnt/project-files/prototype'
ART = '/home/user/art'  # the scripts that made some of the pictures
MADE = {'www', 'android', 'ios', 'node_modules', '.git'}
os.makedirs(NOTES, exist_ok=True)


def under(root, skip=()):
    for d, inner, files in os.walk(root):
        if d == root:
            inner[:] = [q for q in inner if q not in skip]
        for f in files:
            yield os.path.relpath(os.path.join(d, f), root)


def mark(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()


def read(path):
    return json.load(open(path)) if os.path.exists(path) else {}


def write(path, what):
    json.dump(what, open(path, 'w'), indent=1, sort_keys=True)


def in_the_link():
    """the game as a browser gets it. phone.js belongs to the phone builds, and notes for people stay out"""
    return {
        p: mark(f'{ROOT}/{p}')
        for p in under(ROOT, MADE)
        if (p in ('index.html', 'style.css') or p.startswith(('src/', 'assets/')))
        and p != 'src/platform/phone.js'
        and p.endswith(('.js', '.css', '.html', '.webp', '.woff2', '.txt', '.mp3'))
    }


def listed(path):
    said = [x['text'] for x in json.load(open(path)) if x['type'] == 'text' and '"files"' in x['text']][0]
    answer = json.loads(said[said.index('{') : said.rindex('}') + 1])
    write(LIVE, {f['path']: f['sha256'] for f in answer['files'] if f.get('sha256')})
    print(answer['version'], len(read(LIVE)), 'files live')


def changed():
    here, there = in_the_link(), read(LIVE)
    new = sorted(p for p in here if not there.get(p) or not here[p].startswith(there[p][:12]))
    size = sum(os.path.getsize(f'{ROOT}/{p}') for p in new) // 1024
    print(len(new), 'files,', size, 'KB; to remove:', [p for p in there if p not in here])
    print(json.dumps([{'as': p, 'path': f'{ROOT}/{p}'} for p in new]))


def live():
    write(LIVE, in_the_link())
    print(len(read(LIVE)), 'files live')


def backup():
    pairs = {f'code/{p}': f'{ROOT}/{p}' for p in under(ROOT, MADE) if '__pycache__' not in p}
    pairs |= {f'art-source/{p}': f'{ART}/{p}' for p in os.listdir(ART) if p.endswith(('.py', '.mjs'))}
    now, was = {k: mark(p) for k, p in pairs.items()}, read(SAVED)
    new, gone = [k for k in now if was.get(k) != now[k]], [k for k in was if k not in now]

    def put(k):
        os.makedirs(os.path.dirname(f'{SHARED}/{k}'), exist_ok=True)
        shutil.copyfile(pairs[k], f'{SHARED}/{k}')

    with ThreadPoolExecutor(8) as several:
        list(several.map(put, new))
    for k in gone:
        if os.path.exists(f'{SHARED}/{k}'):
            os.remove(f'{SHARED}/{k}')
    write(SAVED, now)
    print(f'saved {len(new)} changed files, removed {len(gone)}, {len(now)} in all')


if __name__ == '__main__':
    what = {f.__name__: f for f in (listed, changed, live, backup)}.get((sys.argv[1:] or [''])[0])
    what(*sys.argv[2:]) if what else print(__doc__)
