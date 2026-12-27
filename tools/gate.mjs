/* how long an attentive player's band stands at the giants' gate, and how evenly the six giants hit.
   node tools/gate.mjs [-tune]   -tune looks for the `might` (data/giants.js) with which each giant fells the band after about a minute */
import load from './load.mjs';
const LF = load(),
  G = LF.game,
  E = LF.economy,
  AIM = 62,
  WEEK = 168 * 36e5,
  from = Date.UTC(2026, 0, 7, 12),
  t0 = Date.now(),
  sum = o => Object.values(o).reduce((a, b) => a + b, 0),
  mean = a => sum(a) / a.length;
const S = G.fresh(Date.UTC(2026, 0, 1));
S.seed = 12345;
let clock = 0;
const at = [200, 201, 205, 210, 220, 235],
  bands = [];
while (at.length && clock < 4e5 && Date.now() - t0 < 34e3) {
  G.raiseAll(S);
  while (G.feed(S));
  G.forgeAll(S);
  while (S.feathers >= 1 && S.best >= E.draws.from) {
    G.draw(S);
    G.autoBoard(S);
  }
  const rep = G.battle(S).finish(),
    out = G.settleFight(S, rep);
  clock += rep.seconds + E.timing.march + E.timing.pause;
  if (out.choice) G.choose(S, out.choice, 'raid');
  if (S.runBest >= E.rekindle.from && S.wall && S.tries >= 4) G.rekindle(S);
  if (S.best >= at[0]) {
    at.shift();
    bands.push(structuredClone(S));
  }
}
const fight = (S, i) => G.giantFight(S, from + i * WEEK).finish(),
  who = i => LF.foes[G.giantNow(S, from + i * WEEK).id];
for (let i = 0; i < 6; i++) {
  const f = who(i);
  if (process.argv.includes('-tune')) {
    let lo = 0.1,
      hi = 6;
    for (let n = 0; n < 9; n++) {
      f.might = Math.sqrt(lo * hi);
      if (mean(bands.map(S => fight(S, i).seconds)) > AIM) lo = f.might;
      else hi = f.might;
    }
  }
  const r = bands.map(S => fight(S, i));
  console.log(
    f.name.padEnd(13),
    'might',
    (f.might || 1).toFixed(2),
    ' seconds',
    r.map(r => String(Math.round(r.seconds)).padStart(3)).join(' '),
    ' mean',
    mean(r.map(r => r.seconds)).toFixed(0),
    ' left standing',
    r.map((r, k) => Object.keys(bands[k].board).length - r.fell.length).join(' '),
  );
}
console.log('bands at', bands.map(b => b.best).join(' '), 'after', (clock / 3600).toFixed(0), 'h');
