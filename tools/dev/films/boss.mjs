/* one boss fight at chosen moments. STAGE=60, AT="4.6 5.6 7" seconds on the fight's clock, K=.8 how strong the band is against what the stage asks for,
   BOARD="ragna 2 2 yrsa 0 1" who stands where (column 0 to 2, row 0 to 4) */
import { quiet } from '../browser.mjs';

export default async ({ page, say, wait, shot }) => {
  const stage = +(say.STAGE || 60);
  await quiet(page);
  await page.evaluate(
    async ({ stage, k, list }) => {
      const A = LF.app,
        S = A.S,
        H = LF.heroes,
        C = LF.cairn(stage),
        board = {};
      for (let i = 0; i < list.length; i += 3) board[list[i]] = [+list[i + 1], +list[i + 2]];
      const ids = Object.keys(board),
        sum = f => ids.reduce((s, id) => s + f(H[id]), 0);
      for (const id of ids) S.heroes[id] ??= { lv: 1, n: 1 };
      S.stage = stage;
      S.best = S.runBest = stage - 1;
      S.tally.clears = stage;
      for (const h of LF.halls.slice(0, Math.floor((stage - 1) / 50))) S.choices[h.id] = 'settle';
      A.enter(true);
      LF.ui.build();
      for (const id of [...ids, C.place.boss, C.place.under, ...Object.values(C.place.foes)].filter(Boolean))
        await LF.scene.sheet(id);
      await LF.scene.realm(C.place.realm);
      const row = LF.stageRow(stage),
        might = k * Math.sqrt((row.hp / sum(h => h.attack / h.every) / 21) * ((row.dps * 20) / sum(h => h.hp))),
        ours = ids.map((id, i) => ({
          id,
          c: board[id][0],
          r: board[id][1],
          attack: H[id].attack * might,
          hp: H[id].hp * might,
          star: 1,
          oath: 1,
          quick: 1,
          lv: 10 + i,
        }));
      // from here on the fight's clock moves only when the film says so
      const loop = A.loop.bind(A);
      let now = performance.now();
      A.loop = () => {};
      A.finish = () => {};
      A.battle = new LF.Battle({ ours, wave: LF.waveFor(stage) });
      LF.scene.show(A.battle, C.place, stage);
      Object.assign(A, { phase: 'fight', acc: 0, tau: 0, part: 1 });
      LF.scene.mile = LF.scene.world;
      window.until = t => {
        for (let i = 0; i < 4000 && A.battle.t < t * 10 && !A.battle.over; i++) loop((now += 1000 / 60));
      };
    },
    {
      stage,
      k: +(say.K || 0.8),
      list: (say.BOARD || 'ragna 2 2 hakon 2 1 skeggi 2 3 yrsa 0 1 dagny 0 2 valgard 2 4').split(' '),
    },
  );
  for (const t of (say.AT || '4.6 5.6 6 6.4 7').split(' ').map(Number)) {
    console.log(
      await page.evaluate(t => {
        until(t);
        const b = LF.app.battle,
          boss = b.units.find(u => u.boss);
        return `${b.t / 10} s  ${boss?.id} ${boss?.act?.k || 'waits'} at ${boss?.c},${boss?.r}  ${LF.scene.warn?.kind || ''} ${b.over ? 'over' : ''}`;
      }, t),
    );
    await wait(60);
    await shot();
  }
};
