/* plays the game like an attentive player, without a screen, and prints how long each boss took.
   node tools/pace.mjs [minutes] [-v every fight] [-gear leave gear out] [-draw leave draws out] [-settle] [-full pace of the stores] */
import load from './load.mjs';
const LF = load(),
  G = LF.game,
  E = LF.economy,
  has = f => process.argv.includes(f);
const [mins = 40] = process.argv
    .slice(2)
    .filter(a => !a.startsWith('-'))
    .map(Number),
  V = has('-v'),
  S = G.fresh(Date.UTC(2026, 0, 1));
S.seed = 12345;
let clock = 0,
  start = 0,
  lost = 0,
  run = 1,
  fires = 0;
const seen = {},
  lens = {},
  walls = {};
while (clock < mins * 60) {
  G.raiseAll(S);
  while (G.feed(S)) fires++;
  if (!has('-gear')) G.forgeAll(S);
  if (!has('-draw'))
    while (S.feathers >= 1 && S.best >= E.draws.from) {
      const d = G.draw(S);
      if (V) console.log('   drew', d.id, d.fresh ? 'new' : d.n);
      G.autoBoard(S);
    }
  const n = S.stage,
    rep = G.battle(S).finish(),
    out = G.settleFight(S, rep),
    k = out.boss ? 'boss' : 'normal';
  clock += rep.seconds + E.timing.march + E.timing.pause;
  (lens[k] ??= []).push(rep.seconds);
  if (!rep.win) {
    lost++;
    (walls[n] ??= []).push(+rep.left.toFixed(2));
  }
  if (V)
    console.log(
      (clock / 60).toFixed(1).padStart(5),
      'cairn',
      n,
      rep.win ? 'won ' : 'LOST',
      rep.seconds.toFixed(1) + 's left',
      rep.left.toFixed(2),
      'band',
      rep.bandLeft.toFixed(2),
      Object.keys(S.board)
        .map(id => id + S.heroes[id].lv)
        .join(' '),
      'fell',
      rep.fell.map(f => f.id).join(','),
      JSON.stringify(rep.oaths),
    );
  if (out.boss && rep.win && !seen[run + ':' + n]) {
    seen[run + ':' + n] = 1;
    console.log(
      `run ${run} cairn ${String(n).padStart(3)} ${out.boss.padEnd(11)} ${((clock - start) / 60).toFixed(1).padStart(5)} min, fight ${rep.seconds}s, tries ${(out.fell || 0) + 1}, fire ${S.fire}, levels ${Object.keys(
        S.board,
      )
        .map(id => id.slice(0, 3) + S.heroes[id].lv)
        .join(' ')}, gear ${S.gear.map(g => Object.values(g).join('.')).join(' ')}`,
    );
  }
  if (out.joined.length && V) console.log('   joined', out.joined.join(', '));
  if (out.choice) {
    const c = G.choose(S, out.choice, has('-settle') ? 'settle' : 'raid');
    console.log('   chose', JSON.stringify(c));
  }
  if (S.runBest >= E.rekindle.from && S.wall && S.tries >= 4) {
    const at = S.runBest,
      got = G.rekindle(S);
    console.log(
      `   rekindled after ${((clock - start) / 60).toFixed(1)} min at ${at}: +${got} embers, back to ${S.stage}`,
    );
    run++;
    start = clock;
  }
}
const avg = a => (a ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-');
console.log(
  'best',
  S.best,
  'fire',
  S.fire,
  'lost',
  lost,
  'normal fight',
  avg(lens.normal),
  's, boss fight',
  avg(lens.boss),
  's; iron',
  Math.round(S.iron),
  'marks',
  Math.round(S.marks),
  'draws',
  S.draws,
);
console.log('walls', JSON.stringify(walls));
console.log(
  'heroes',
  Object.entries(S.heroes)
    .map(([id, h]) => id + ' ' + h.n)
    .join(', '),
);
