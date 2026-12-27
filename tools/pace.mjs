/* plays the game like an attentive player, without a screen, and prints how long each boss took.
   They start over whenever Kraka would tell them to. The clock counts the trips over the map too, but nobody who stops to look.
   node tools/pace.mjs [minutes] [-v every fight] [-gear leave gear out] [-draw leave draws out] [-settle] [-find leave what floats in the river] [-bird never look up when the magpie comes] [-tell never sit down with Kraka] [-stay never start over] [-full pace of the stores] */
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
/* as Kraka counts it. Asked again only when something about the band has changed */
let asked = '';
const worth = () => {
  const key = S.wall + G.shape(S);
  if (has('-stay') || !G.mayBurn(S) || key === asked) return false;
  asked = key;
  const count = G.ahead(S);
  for (;;) {
    const { done, value } = count.next();
    if (done) return value.worth;
  }
};
/* they catch the magpie every time. She comes more often while they earn behind somebody */
let bird = 0,
  earning = null;
const magpie = () => {
  const M = E.magpie,
    now = !!S.wall && S.stage < S.wall,
    next = ([a, b]) => (a + b) / 2 + 3.6;
  if (now !== earning) {
    bird = clock + (now && !S.tally.purses ? M.soon : next(now ? M.wall : M.road));
    earning = now;
  }
  if (clock < bird || !(now || (S.best >= M.from && !LF.cairn(S.stage).boss))) return;
  G.purse(S);
  bird = clock + next(now ? M.wall : M.road);
};
/* while they earn behind somebody, Kraka tells of the bosses again, and they win one telling every twenty seconds */
let sat = 0;
const tales = () => {
  const R = E.retold;
  if (!S.wall || S.stage >= S.wall) sat = clock;
  for (; clock - sat > 20; sat += 20) {
    const n = G.tellings(S).find(n => G.toldTo(S, n) < R.nine);
    if (!n) return;
    S.retold[n] ??= { n: 0, miss: 0, shown: 0 };
    S.marks += R.marks;
    if (++S.retold[n].n === R.nine) S.feathers += R.feathers;
  }
};
const tens = [], // the minute every tenth stop fell
  seen = {},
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
    fast = G.speed(S),
    rep = G.battle(S).finish(),
    by = rep.win && G.passes(S),
    out = G.settleFight(S, rep),
    k = out.boss ? 'boss' : 'normal';
  clock += by ? E.timing.pass / Math.min(2, fast) : G.lasts(rep, n, S.stage > n, fast);
  if (!has('-find'))
    for (const t of G.inWater(S, LF.cairn(n).hall.id, S.best - n + ((n - 1) % 50) + 1))
      G.fish(S, LF.cairn(n).hall.id, t.id);
  if (!has('-bird')) magpie();
  if (!has('-tell')) tales();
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
  if (out.first && n % 10 === 0) tens.push(`${n}: ${Math.round(clock / 60)}`);
  if (worth()) {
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
  'purses',
  S.tally.purses,
);
console.log('walls', JSON.stringify(walls));
console.log('minutes', tens.join(', '));
console.log(
  'heroes',
  Object.entries(S.heroes)
    .map(([id, h]) => id + ' ' + h.n)
    .join(', '),
);
