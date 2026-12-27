#!/bin/sh
# copy the game and the art sources to the shared project folder: only what changed since the last time, because that folder is slow. What a build makes stays out
exec python3 - <<'PY'
import hashlib, json, os, shutil
from concurrent.futures import ThreadPoolExecutor
SKIP = {'www', 'android', 'ios', 'node_modules', '.git'}; D = '/mnt/project-files/prototype/'; NOTE = '/home/user/tools/backup.json'
def files(root, skip=()):
    for d, ds, fs in os.walk(root):
        if d == root: ds[:] = [q for q in ds if q not in skip]
        for f in fs: yield os.path.relpath(os.path.join(d, f), root)
pairs = {}
for p in files('/home/user/longfire', SKIP): pairs['code/' + p] = '/home/user/longfire/' + p
for p in os.listdir('/home/user/art'):
    if p.endswith(('.py', '.mjs')): pairs['art-source/' + p] = '/home/user/art/' + p
now = {k: hashlib.sha256(open(v, 'rb').read()).hexdigest() for k, v in pairs.items()}
was = json.load(open(NOTE)) if os.path.exists(NOTE) else {}
new = [k for k in now if was.get(k) != now[k]]; gone = [k for k in was if k not in now]
def put(k):
    os.makedirs(os.path.dirname(D + k), exist_ok=True); shutil.copyfile(pairs[k], D + k)
with ThreadPoolExecutor(8) as ex: list(ex.map(put, new))
for k in gone:
    if os.path.exists(D + k): os.remove(D + k)
json.dump(now, open(NOTE, 'w')); print(f'saved {len(new)} changed files, removed {len(gone)}, {len(now)} in all')
PY
