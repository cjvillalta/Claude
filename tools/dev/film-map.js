await wait(900);
const at = async (n, sh) => {
  await p.evaluate(async n => {
    LF.tale.due = () => [];
    LF.tale.end();
    LF.ui.notes.length = 0;
    document.querySelector('#note').style.display = 'none';
    const A = LF.app,
      G = LF.game;
    A.placing = false;
    A.S.auto = true;
    while (Math.max(A.S.best, 0) < n - 1) {
      A.jump();
      const s = A.S.stage;
      G.bossFirst(A.S, s);
      A.S.best = A.S.runBest = s;
      A.S.stage = s + 1;
      if (s + 1 > n) break;
    }
    for (const id of ['hakon', 'skeggi'])
      if (!A.S.heroes[id]) A.S.heroes[id] = { ...Object.values(A.S.heroes)[0], stars: 1 };
    A.S.stage = n;
    A.S.best = A.S.runBest = n - 1;
    G.autoBoard(A.S);
    A.enter(true);
    LF.ui.build();
    await LF.sail.warm(n);
    A.S.best = A.S.runBest = n;
    A.S.stage = n + 1;
    A.beat = n;
    A.fresh = false;
    A.part = 1;
    A.phase = 'won';
  }, n);
  await wait(2300);
  await shot(sh);
  await wait(3000);
};
const M = (process.env.LIST || '66,113,187').split(',').map(Number);
let mk = 0;
for (const n of M) await at(n, String(++mk));
