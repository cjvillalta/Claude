// one boss fight at chosen moments. STAGE, K (strength), BOARD "ragna 2 2 …", AT "4.4 5 5.6 …" seconds on the fight's clock
p.on('pageerror', e => console.log('PAGE ERROR', e.message, (e.stack || '').split('\n')[1]));
const E = process.env,
  N = +(E.STAGE || 60),
  AT = (E.AT || '4.6 5.6 6 6.4 7').split(' ').map(Number);
await wait(900);
await p.evaluate(() => {
  LF.tale.due = () => [];
  LF.tale.end();
});
await p.evaluate(
  async ({ N, K, BOARD }) => {
    const A = LF.app,
      S = A.S,
      G = LF.game,
      H = LF.heroes;
    A.placing = false;
    S.auto = true;
    const rest = BOARD.split(' '),
      board = {};
    for (let i = 0; i < rest.length; i += 3) board[rest[i]] = [+rest[i + 1], +rest[i + 2]];
    for (const id in board) S.heroes[id] ??= { lv: 1, n: 1 };
    S.stage = N;
    S.best = S.runBest = N - 1;
    S.tally.clears = N;
    for (const h of LF.halls.slice(0, Math.floor((N - 1) / 50))) S.choices[h.id] = 'settle';
    S.told = new Proxy({}, { get: () => 1, set: () => true });
    A.enter(true);
    LF.ui.build?.();
    document.querySelector('#title').style.display = 'none';
    const row = LF.stageRow(N),
      ids = Object.keys(board),
      d = ids.reduce((s, id) => s + H[id].attack / H[id].every, 0),
      h = ids.reduce((s, id) => s + H[id].hp, 0),
      k = Math.sqrt((row.hp / d / 21) * ((row.dps * 20) / h)) * K;
    window.mk = () => {
      const ours = ids.map((id, i) => ({
        id,
        c: board[id][0],
        r: board[id][1],
        attack: H[id].attack * k,
        hp: H[id].hp * k,
        star: 1,
        oath: 1,
        quick: 1,
        lv: 10 + i,
      }));
      return new LF.Battle({ ours, wave: LF.waveFor(N) });
    };
    const C = LF.cairn(N);
    for (const id of [...ids, C.place.boss, ...Object.values(C.place.foes), C.place.under].filter(Boolean))
      await LF.scene.sheet(id);
    await LF.scene.realm(C.place.realm);
  },
  { N, K: +(E.K || 0.8), BOARD: E.BOARD || 'ragna 2 2 hakon 2 1 skeggi 2 3 yrsa 0 1 dagny 0 2 valgard 2 4' },
);
await wait(1500);
await p.evaluate(N => {
  const A = LF.app,
    C = LF.cairn(N);
  LF.tale.end();
  LF.ui.notes.length = 0;
  window.run = A.loop.bind(A);
  A.loop = () => {};
  A.finish = () => {
    A.done = true;
  };
  A.battle = mk();
  LF.scene.show(A.battle, C.place, N);
  A.phase = 'fight';
  A.acc = 0;
  A.tau = 0;
  A.part = 1;
  LF.scene.mile = LF.scene.world;
  window.T0 = performance.now();
  window.tick = s => {
    for (let i = 0; i < s * 60; i++) {
      T0 += 1000 / 60;
      if (!A.battle.over) run(T0);
    }
  };
  for (let i = 0; i < 40; i++) {
    const t = A.battle.t;
    run((T0 += 1000 / 60));
  }
}, N);
let i = 0;
for (const t of AT) {
  const q = await p.evaluate(t => {
    const A = LF.app;
    let n = 0;
    while (A.battle.t < t * 10 && !A.battle.over && n++ < 4000) run((T0 += 1000 / 60));
    const b = A.battle;
    return [
      b.t / 10,
      b.over,
      b.units
        .filter(u => u.boss)
        .map(u => [u.id, u.act?.k, u.c, u.r].join(' '))
        .join(),
      LF.scene.warn?.kind || '',
      'gold ' + b.gold.length + ' water ' + b.water,
    ].join(' | ');
  }, t);
  console.log(q);
  await wait(60);
  await shot(String(++i));
}
