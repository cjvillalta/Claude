"""changed.py: which local game files differ from what is live. Reads /tmp/live.txt (path and first 12 of the sha256)."""

import hashlib, os, json

R = '/home/user/longfire/'
live = dict(l.split() for l in open('/tmp/live.txt') if l.strip())
out = []


def want(p):
    return p == 'index.html' or p == 'style.css' or p.startswith(('src/', 'assets/'))


for d, _, fs in os.walk(R):
    for f in fs:
        p = os.path.relpath(os.path.join(d, f), R)
        if want(p) and p.rsplit('.', 1)[-1] in ('js', 'css', 'html', 'webp') and '/.' not in p:
            h = hashlib.sha256(open(R + p, 'rb').read()).hexdigest()[:12]
            if live.get(p) != h:
                out.append(p)
gone = [p for p in live if not os.path.exists(R + p) or not want(p)]
print(len(out), sum(os.path.getsize(R + p) for p in out) // 1024, 'KB; to remove:', gone)
print(json.dumps([{'as': p, 'path': R + p} for p in sorted(out)]))
