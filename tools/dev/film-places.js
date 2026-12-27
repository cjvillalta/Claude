const L = (process.env.LIST || '52').split(',').map(Number);
await wait(700);
await p.evaluate(() => {
  LF.tale.due = () => [];
  LF.tale.end();
  LF.ui.notes.length = 0;
  const A = LF.app,
    G = LF.game;
  A.placing = false;
  A.S.auto = true;
  for (let i = 0; i < 25 && A.S.best < 199; i++) {
    A.jump();
    const s = A.S.stage;
    G.bossFirst(A.S, s);
    A.S.best = A.S.runBest = s;
    A.S.stage = s + 1;
  }
  document.querySelector('#note').style.display = document.querySelector('#title').style.display = 'none';
  LF.sail.trip = (a, b, o) => o.done();
});
let k = 0;
for (const n of L) {
  k++;
  await p.evaluate(n => {
    const A = LF.app,
      G = LF.game;
    A.placing = false;
    A.S.stage = n;
    A.S.wall = 0;
    G.autoBoard(A.S);
    A.enter(true);
    LF.ui.build();
    A.arrange(true);
  }, n);
  await p
    .waitForFunction(
      n => LF.place.ready(LF.cairn(n).place.realm) && [...LF.scene.figs.values()].every(f => f.ready),
      n,
      { timeout: 9000 },
    )
    .catch(() => console.log('not ready', n));
  await wait(450);
  await shot(String(k));
}
console.log(await p.evaluate(() => Math.round(performance.memory.usedJSHeapSize / 1e6) + ' MB heap'));
