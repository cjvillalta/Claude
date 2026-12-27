/* one boss fight as a list of events. node log.mjs stage strength [heroes c r …] */
import load from '/home/user/longfire/tools/load.mjs';
const LF = load(),
  G = LF.game,
  [n, k = 1, ...rest] = process.argv.slice(2),
  N = +n;
const row = LF.stageRow(N),
  H = LF.heroes,
  S = G.fresh(0);
let board = {};
if (rest.length) for (let i = 0; i < rest.length; i += 3) board[rest[i]] = [+rest[i + 1], +rest[i + 2]];
else
  board = G.arrange(
    S,
    N <= 100
      ? ['ragna', 'bersi', 'thyra', 'yrsa', 'dagny', 'jorunn']
      : ['ragna', 'bersi', 'thyra', 'yrsa', 'dagny', 'jorunn', 'skeggi'],
  );
const ids = Object.keys(board),
  d = ids.reduce((s, id) => s + H[id].attack / H[id].every, 0),
  h = ids.reduce((s, id) => s + H[id].hp, 0),
  p = Math.sqrt((row.hp / d / 21) * ((row.dps * 20) / h)) * k;
const ours = ids.map((id, i) => ({
  id,
  c: board[id][0],
  r: board[id][1],
  attack: H[id].attack * p,
  hp: H[id].hp * p,
  star: 1,
  oath: 1,
  quick: 1,
  lv: 10 + i,
}));
const B = new LF.Battle({ ours, wave: LF.waveFor(N) }),
  who = u => {
    const x = B.units[u];
    return x ? x.id + (x.side ? '' : '') + '(' + x.c + ',' + x.r + ')' : '';
  };
let hits = {};
console.log(
  N,
  LF.cairn(N).place.boss,
  JSON.stringify(LF.foes[LF.cairn(N).place.boss].trick),
  'board',
  JSON.stringify(board),
);
while (!B.over) {
  B.step();
  for (const e of B.events) {
    if (['hit', 'heal', 'shot', 'broth', 'chill', 'half', 'drain'].includes(e.k) && !e.big) continue;
    console.log(
      (e.t / 10).toFixed(1).padStart(5),
      e.k.padEnd(7),
      who(e.u),
      e.v !== undefined ? '-> ' + who(e.v) : '',
      e.cells ? JSON.stringify(e.cells) : '',
      e.kind || '',
      e.n ? Math.round((e.n / B.units[e.v].max) * 100) + '%' : '',
      e.says || '',
      e.rows || '',
    );
  }
  B.events.length = 0;
}
console.log('end', B.win ? 'WON' : 'LOST', B.t / 10, 'water', B.water, 'gold', B.gold.length);
