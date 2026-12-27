// the gate: its room, the walk up, the fight, the end; then the six giants
p.on('pageerror', e => console.log('PAGE ERROR', e.message));
const PART = process.env.PART || 'room',
  quiet = () =>
    p.evaluate(() => {
      LF.tale.due = () => [];
      LF.tale.end();
      LF.ui.notes.length = 0;
      const s = document.querySelector('#sheet');
      if (!s.hidden) LF.ui.close();
    });
await wait(900);
await quiet();
await p.evaluate(() => {
  const A = LF.app,
    S = A.S,
    G = LF.game;
  A.placing = false;
  S.auto = true;
  for (let i = 0; i < 25 && S.best < 200; i++) {
    A.jump();
    const s = S.stage;
    G.bossFirst(S, s);
    S.best = S.runBest = s;
    S.stage = s + 1;
  }
  S.tally.clears = 300;
  for (const h of LF.halls) S.choices[h.id] = 'settle';
  S.doors = { harbour: 2, book: 2, cub: 2, forge: 2, giant: 1 };
  G.autoBoard(S);
  A.enter(true);
  A.changed();
  document.querySelector('#title').style.display = 'none';
});
await wait(300);
await quiet();
if (PART === 'room') {
  await p.evaluate(() => {
    LF.ui.room = 'giant';
    LF.ui.open('hall');
  });
  await wait(1500);
  await quiet();
  await shot('1');
  await p.evaluate(() => {
    document.querySelector('#togate').click();
  });
  await wait(900);
  await shot('2');
  await wait(1300);
  await shot('3');
  await wait(2500);
  await shot('4');
  await p.evaluate(() => {
    const A = LF.app;
    A.battle.limit = A.battle.t + 12;
  });
  await wait(1900);
  await shot('5');
  await wait(1500);
  await shot('6');
  await p.evaluate(() => {
    document.querySelector('[data-again]')?.click();
  });
  await wait(2500);
  await p.evaluate(() => {
    for (const u of LF.app.battle.units) if (!u.side) u.atk *= 40;
  });
  await wait(9000);
  await shot('7');
  await p.evaluate(() => {
    document.querySelector('[data-back]')?.click();
  });
  await wait(900);
  await shot('8');
  console.log(
    JSON.stringify(await p.evaluate(() => [LF.app.S.giant, LF.app.phase, !!LF.app.atGate, LF.app.S.feathers])),
  );
} else {
  const L = PART.split(',');
  let k = 0;
  for (const id of L) {
    k++;
    await p.evaluate(async id => {
      const A = LF.app;
      A.atGate = null;
      LF.game.giantNow = () => LF.giants.find(g => g.id === id);
      await A.toGate();
      A.part = 0.999;
    }, id);
    await wait(2600);
    await shot(String(k * 2 - 1));
    await p.evaluate(() => {
      for (const u of LF.app.battle.units) if (u.side && u.trick) u.trick.at = LF.app.battle.t;
    });
    await wait(1150);
    await shot(String(k * 2));
  }
}
