"""listed.py <the saved answer of list_files>: writes what is really live to /tmp/live.txt, for changed.py. Better than live.py, which only notes what lies here."""

import json, sys

d = json.load(open(sys.argv[1]))
t = [x['text'] for x in d if x['type'] == 'text' and '"files"' in x['text']][0]
q = json.loads(t[t.index('{') : t.rindex('}') + 1])
L = sorted(f"{f['path']} {f['sha256'][:12]}" for f in q['files'] if f.get('sha256'))
for o in ('/tmp/live.txt', '/home/user/tools/live.txt'):
    open(o, 'w').write('\n'.join(L) + '\n')
print(q['version'], len(L), 'files live')
