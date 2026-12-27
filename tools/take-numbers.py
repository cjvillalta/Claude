"""Turns the economy files into src/data/cairns.js. Run it whenever the economy thread sends new numbers:
   python3 tools/take-numbers.py <folder that holds full-game.json>
   Everything that isn't a table (costs, odds, prices) is written by hand in src/data/economy.js, so it can be read."""
import json, os, sys
src = sys.argv[1]; here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
full = json.load(open(os.path.join(src, 'full-game.json')))
n = lambda v: ('%.4g' % v) if v < 1e15 else ('%.4g' % v).replace('e+', 'e')
rows = [','.join(n(v) for v in r) for r in full['cairns']['rows']]
fast = [','.join(n(v) for v in r[1:]) for r in full['fastTestPace']['rows']]
out = f'''/* Written by tools/take-numbers.py from the economy file, version {full['version']} of {full['updated']}. Change the numbers there, not here.
   rows: cairn, foes' health, foes' damage a second, silver for a clear, silver an hour away, iron an hour away.
   fast: silver for a clear, silver an hour away, at the quick pace that test builds use. */
LF.cairns = {{
  rows: [[{'],['.join(rows)}]],
  fast: [[{'],['.join(fast)}]],
}};
'''
p = os.path.join(here, 'src/data/cairns.js'); open(p, 'w').write(out); print(len(rows), 'cairns,', len(fast), 'fast,', len(out) // 1024, 'KB')
