/* The nine tellings of each boss: who is in the tale, how strong he is in the first one, and how much bigger he gets each time.
   node tools/tell.mjs [stages] [climbs]   e.g. node tools/tell.mjs 10,20   writes src/data/tellings.js. It takes about a minute for all twenty.

   Everybody is as strong as on the day they walked in, so nothing counts but who stands where. The tool looks for the strongest boss that any line-up it can find still beats.
   That is the ninth telling. The first is one the usual line-up wins, and the seven in between grow evenly. One of the line-ups that win all nine is kept, for Kraka's hints.
   After a change to a hero, a boss or a trick this has to run again. check.mjs says when. */
import fs from 'fs';
import { fileURLToPath } from 'url';
import { Worker, isMainThread, parentPort, workerData } from 'worker_threads';
import load from './load.mjs';

/* by hand: how many stand on the board, and who is there. Nobody whom the player only meets later in the story */
const CASTS = {
  10: [4, 'ragna bersi thyra hakon'],
  20: [4, 'ragna thyra yrsa ingolf groa'],
  30: [5, 'ragna bersi dagny valgard hakon skeggi'],
  40: [5, 'thyra yrsa jorunn ingolf skeggi hakon'],
  50: [5, 'ragna bersi thyra dagny jorunn ingolf valgard'],
  60: [5, 'ragna thyra yrsa jorunn eldrid ingolf hakon'],
  70: [5, 'ragna thyra dagny jorunn skeggi groa hakon'],
  80: [6, 'ragna bersi yrsa jorunn groa hakon eldrid valgard'],
  90: [6, 'ragna bersi dagny yrsa hakon valgard groa skeggi'],
  100: [6, 'thyra yrsa dagny jorunn valgard ingolf hakon groa'],
  110: [6, 'thyra yrsa dagny jorunn skeggi hakon eldrid valgard'],
  120: [6, 'ragna bersi thyra yrsa valgard eldrid groa hakon'],
  130: [6, 'ragna bersi thyra yrsa dagny jorunn eldrid ingolf hakon'],
  140: [6, 'ragna bersi thyra yrsa dagny jorunn ingolf hakon skeggi'],
  150: [6, 'ragna bersi thyra yrsa jorunn groa eldrid valgard ingolf'],
  160: [6, 'ragna bersi thyra dagny jorunn eldrid ingolf skeggi hakon'],
  170: [7, 'bersi thyra yrsa dagny jorunn hakon groa skeggi valgard'],
  180: [7, 'ragna bersi thyra yrsa dagny jorunn eldrid ingolf hakon valgard'],
  190: [7, 'ragna bersi thyra yrsa dagny jorunn groa eldrid skeggi ingolf'],
  200: [7, 'ragna bersi thyra yrsa dagny jorunn valgard hakon skeggi eldrid groa ingolf'],
};
const NINE = 9,
  LEAST = 1.06, // he grows by so much each time, at least
  SLACK = 1.05, // in the first telling the usual line-up could stand so much more
  WAYS = 5, // the ninth can be won in so many ways at least
  UP = 1.03, // the search goes up in steps of so much
  FILE = fileURLToPath(new URL('../src/data/tellings.js', import.meta.url));

if (isMainThread) {
  const only = process.argv[2] ? process.argv[2].split(',').map(Number) : Object.keys(CASTS).map(Number),
    climbs = +(process.argv[3] || 1500),
    all = { ...load().tellings };
  let i = 0;
  await Promise.all(
    Array.from(
      { length: 4 },
      () =>
        new Promise((done, fail) => {
          const w = new Worker(fileURLToPath(import.meta.url), { workerData: { climbs } }),
            next = () => (i < only.length ? w.postMessage(only[i++]) : w.terminate().then(done));
          w.on('message', ({ n, name, row, usual, known }) => {
            all[n] = row;
            const line = Object.entries(row.line).map(([id, [c, r]]) => `${id} ${c}${r}`);
            console.log(
              `${String(n).padStart(3)} ${name.padEnd(26)} ${row.places} of ${row.cast.length}, each ${((row.step - 1) * 100).toFixed(1)} % bigger, ninth ×${(row.step ** (NINE - 1)).toFixed(2)}, usual line-up gets to ${usual}, ${known} ways known to the ninth: ${line.join(', ')}`,
            );
            next();
          });
          w.on('error', fail);
          next();
        }),
    ),
  );
  const rows = Object.keys(all)
    .map(Number)
    .sort((a, b) => a - b)
    .map(n => `  ${n}: ${JSON.stringify(all[n])},`);
  fs.writeFileSync(
    FILE,
    `/* Written by tools/tell.mjs, not by hand. The bosses in Kraka's tellings (engine/telling.js): how many stand on the board, who is there, how strong the boss's side is in the first telling next to the numbers of his stage,
   how much stronger each time, and a line-up that wins all nine, for her hints */
LF.tellings = {
${rows.join('\n')}
};
`,
  );
}

if (!isMainThread) {
  const LF = load(),
    G = LF.game,
    { climbs } = workerData,
    CELLS = [0, 1, 2].flatMap(c => [0, 1, 2, 3, 4].map(r => [c, r]));
  parentPort.on('message', n => {
    let seed = n;
    const rnd = k => Math.floor(((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * k * 0.9999999),
      [places, names] = CASTS[n],
      cast = names.split(' '),
      S = G.sit({ places, cast, n }),
      /* line: [[who, column, row]…]. The same fight the game will fight */
      fight = (line, much) =>
        new LF.Battle({
          ours: G.muster({ ...S, board: Object.fromEntries(line.map(([id, c, r]) => [id, [c, r]])) }),
          wave: LF.waveFor(n, much),
        }).finish(),
      worth = r => (r.win ? 1 + r.bandLeft : 1 - r.left),
      usual = Object.entries(S.board).map(([id, [c, r]]) => [id, c, r]);
    const random = () => {
        const cells = CELLS.slice(),
          ids = cast.slice();
        return usual.map(() => [ids.splice(rnd(ids.length), 1)[0], ...cells.splice(rnd(cells.length), 1)[0]]);
      },
      /* somebody moves, two change places, or somebody from the bench takes over */
      near = line => {
        const l = line.map(q => q.slice()),
          a = l[rnd(l.length)],
          what = rnd(10);
        if (what < 6) {
          const [c, r] = CELLS[rnd(15)],
            b = l.find(q => q[1] === c && q[2] === r);
          if (b) [b[1], b[2]] = [a[1], a[2]];
          [a[1], a[2]] = [c, r];
        } else if (what < 8 && cast.length > l.length) {
          const bench = cast.filter(id => !l.some(q => q[0] === id));
          a[0] = bench[rnd(bench.length)];
        } else {
          const b = l[rnd(l.length)];
          [a[0], b[0]] = [b[0], a[0]];
        }
        return l;
      },
      /* a line-up that wins against so much, or nothing. from: where the search begins */
      climb = (from, much, tries) => {
        let cur = from,
          v = worth(fight(cur, much)),
          since = 0;
        for (let i = 0; v <= 1 && i < tries; i++) {
          const fresh = since > 160,
            q = fresh ? random() : near(cur),
            w = worth(fight(q, much));
          since = w > v || fresh ? 0 : since + 1;
          if (w > v || fresh) [cur, v] = [q, w];
        }
        return v > 1 ? cur : null;
      };
    // how much the usual line-up can stand
    let lo = 1e-12,
      hi = 10;
    for (let i = 0; i < 40; i++) {
      const mid = Math.sqrt(lo * hi);
      if (fight(usual, mid).win) lo = mid;
      else hi = mid;
    }
    // and how much the best one can that is to be found
    let best = lo,
      line = usual;
    for (let much = lo * UP, l; (l = climb(line, much, climbs)); much *= UP) [best, line] = [much, l];
    // a little less than its limit, and a little less again if it should lose there after all: a fight that is a hair easier can go another way
    let first = lo / SLACK;
    while (!fight(usual, first).win) first /= 1.02;
    /* the nine. The ninth is a little below the best if there are too few ways to win it, or nobody who wins all nine */
    for (let top = best; ; top /= 1.01) {
      const step = +Math.max(LEAST, (top / first) ** (1 / (NINE - 1))).toFixed(4),
        from = +(top / step ** (NINE - 1)).toPrecision(5),
        at = k => from * step ** (k - 1),
        wins = l => Array.from({ length: NINE }, (q, i) => i + 1).every(k => fight(l, at(k)).win),
        known = new Map(),
        put = l => known.set(l.map(String).sort().join(' '), l);
      let q = climb(line, at(NINE), climbs);
      if (!q) continue;
      put(q);
      for (let i = 0; i < climbs; i++) {
        const l = near(q),
          r = fight(l, at(NINE));
        if (r.win) {
          put(l);
          q = l;
        }
      }
      const good = [...known.values()].filter(wins);
      if (!good.length || known.size < WAYS || !fight(usual, at(1)).win) continue;
      const left = l => fight(l, at(NINE)).bandLeft,
        star = good.sort((a, b) => left(b) - left(a))[0];
      let k = 1;
      while (k < NINE && fight(usual, at(k + 1)).win) k++;
      parentPort.postMessage({
        n,
        name: LF.foes[LF.cairn(n).place.boss].name,
        usual: k,
        known: known.size,
        row: { places, cast, from, step, line: Object.fromEntries(star.map(([id, c, r]) => [id, [c, r]])) },
      });
      return;
    }
  });
}
