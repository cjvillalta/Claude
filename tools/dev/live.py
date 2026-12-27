"""live.py: run right after an update. Notes what is live now (path and first 12 of the sha256), for changed.py."""

import os, hashlib

s = open('/home/user/tools/changed.py').read()
ns = {}
exec(s[: s.index('for d, _, fs')], ns)
R, want = ns['R'], ns['want']
L = []
for d, _, fs in os.walk(R):
    for f in fs:
        p = os.path.relpath(os.path.join(d, f), R)
        if want(p) and p.rsplit('.', 1)[-1] in ('js', 'css', 'html', 'webp') and '/.' not in p:
            L.append(f"{p} {hashlib.sha256(open(R + p, 'rb').read()).hexdigest()[:12]}")
for o in ('/tmp/live.txt', '/home/user/tools/live.txt'):
    open(o, 'w').write('\n'.join(sorted(L)) + '\n')
print(len(L), 'files live')
