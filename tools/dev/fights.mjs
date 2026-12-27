/* fights without a screen.
   fights.mjs print before.json      a fingerprint of 2,400 fights, six on every stage. Do it before and after a change to the rules, and the stages that differ are the ones it touched
   fights.mjs differ before.json after.json
   fights.mjs log 60 .9 [ragna 2 2 …]   one fight as a list of what happens, for a band of .9 times the strength the stage asks for */
import crypto from 'crypto';
import fs from 'fs';
import load from '../load.mjs';

const LF = load(),
  H = LF.heroes,
  [what, ...rest] = process.argv.slice(2);
/* how much stronger than at the start these heroes have to be to hold their own on a stage */
const might = (stage, ids) => {
  const row = LF.stageRow(stage),
    sum = f => ids.reduce((s, id) => s + f(H[id]), 0);
  return Math.sqrt((row.hp / sum(h => h.attack / h.every) / 21) * ((row.dps * 20) / sum(h => h.hp)));
};
const band = (board, k, star = () => 1, lv = () => 10) =>
  Object.entries(board).map(([id, [c, r]], i) => ({
    id,
    c,
    r,
    attack: H[id].attack * k,
    hp: H[id].hp * k,
    star: star(i),
    oath: 1,
    quick: 1,
    lv: lv(i),
  }));

if (what === 'print') {
  const out = {};
  let seed;
  const chance = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let n = 1; n <= 400; n++) {
    seed = n * 7919 + 17;
    const rows = [];
    for (let k = 0; k < 6; k++) {
      const size = n < 5 ? 1 + (k % 3) : n <= 50 ? 5 : n <= 100 ? 6 : 7,
        ids = [...LF.heroOrder].sort(() => chance() - 0.5).slice(0, size),
        squares = [0, 1, 2].flatMap(c => [0, 1, 2, 3, 4].map(r => [c, r])).sort(() => chance() - 0.5),
        board = Object.fromEntries(ids.map((id, i) => [id, squares[i]])),
        ours = band(board, might(n, ids) * (0.8 + 0.4 * chance()), () => 1 + (k % 3)),
        rep = new LF.Battle({ ours, wave: LF.waveFor(n) }).finish(),
        fell = rep.fell.map(f => f.id + f.t).join();
      rows.push([rep.win, rep.seconds, +rep.left.toPrecision(9), +rep.bandLeft.toPrecision(9), fell]);
    }
    const hash = crypto.createHash('md5').update(JSON.stringify(rows)).digest('hex').slice(0, 10);
    out[n] = `${hash} ${rows.map(r => (r[0] ? 'W' : 'L') + r[1]).join(' ')}`;
  }
  fs.writeFileSync(rest[0], JSON.stringify(out, null, 1));
  console.log(`2,400 fights noted in ${rest[0]}`);
} else if (what === 'differ') {
  const [a, b] = rest.map(f => JSON.parse(fs.readFileSync(f, 'utf8'))),
    other = Object.keys(a).filter(n => a[n] !== b[n]);
  console.log(other.length ? `${other.length} stages differ: ${other.join(' ')}` : 'All 2,400 fights are the same.');
} else if (what === 'log') {
  const stage = +rest[0],
    k = +(rest[1] || 1),
    list = rest.slice(2),
    boss = LF.cairn(stage).place.boss;
  let board = {};
  if (list.length) for (let i = 0; i < list.length; i += 3) board[list[i]] = [+list[i + 1], +list[i + 2]];
  else board = LF.game.arrange(LF.game.fresh(0), LF.heroOrder.slice(0, stage <= 100 ? 6 : 7));
  const B = new LF.Battle({
      ours: band(
        board,
        might(stage, Object.keys(board)) * k,
        () => 1,
        i => 10 + i,
      ),
      wave: LF.waveFor(stage),
    }),
    who = i => (B.units[i] ? `${B.units[i].id}(${B.units[i].c},${B.units[i].r})` : '');
  console.log(`stage ${stage}, ${boss}: ${JSON.stringify(LF.foes[boss].trick)}\nboard ${JSON.stringify(board)}`);
  while (!B.over) {
    B.step();
    for (const e of B.events)
      if (e.big || !['hit', 'heal', 'shot', 'broth', 'chill', 'half', 'drain'].includes(e.k)) {
        const { t, k, u, v, ...more } = e;
        console.log((t / 10).toFixed(1).padStart(5), k.padEnd(8), who(u), who(v), JSON.stringify(more));
      }
    B.events.length = 0;
  }
  const rep = B.report();
  console.log(rep.win ? 'won' : 'lost', 'after', rep.seconds, 's, foes have', (rep.left * 100).toFixed(0), '% left');
} else console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0]);
