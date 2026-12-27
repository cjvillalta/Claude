/* every hero's Oath, picture by picture. WHO=ragna,yrsa (all twelve if left out), STAGE=38, AT="0.1 0.35 0.55 0.8 1.2 1.8" seconds after the Oath begins, WHOLE=1 for the whole screen */
import { quiet } from '../browser.mjs';

export default async ({ page, say, shot }) => {
  const stage = +(say.STAGE || 38),
    who = (say.WHO || (await page.evaluate(() => LF.heroOrder.join(',')))).split(','),
    at = (say.AT || '0.1 0.35 0.55 0.8 1.2 1.8').split(' ').map(Number);
  await quiet(page);
  for (const id of who) {
    const began = await page.evaluate(
      async ({ stage, id }) => {
        const A = LF.app,
          S = A.S,
          H = LF.heroes,
          C = LF.cairn(stage),
          near = H[id].reach < 3,
          spots = [near ? [2, 2] : [0, 2], [2, near ? 1 : 2], [2, 3], [near ? 0 : 1, 1]],
          others = ['bersi', 'jorunn', 'ragna', 'yrsa', 'thyra'].filter(x => x !== id),
          ids = [id, ...others.slice(0, 3)];
        for (const x of ids) S.heroes[x] ??= { lv: 1, n: 1 };
        S.stage = stage;
        S.best = S.runBest = stage - 1;
        S.tally.clears = stage;
        window.loop ??= A.loop.bind(A);
        window.now ??= performance.now();
        A.loop = window.loop;
        A.enter(true);
        for (const x of [...ids, C.place.boss, ...Object.values(C.place.foes)].filter(Boolean)) await LF.scene.sheet(x);
        await LF.scene.realm(C.place.realm);
        const row = LF.stageRow(stage),
          sum = f => ids.reduce((s, x) => s + f(H[x]), 0),
          might = 0.75 * Math.sqrt((row.hp / sum(h => h.attack / h.every) / 21) * ((row.dps * 20) / sum(h => h.hp)));
        A.loop = () => {};
        A.finish = () => {};
        const wave = LF.waveFor(stage);
        for (const f of wave) f.attack *= 0.35; // nobody falls before the Oath
        A.battle = new LF.Battle({
          ours: ids.map((x, i) => ({
            id: x,
            c: spots[i][0],
            r: spots[i][1],
            attack: H[x].attack * might,
            hp: H[x].hp * might,
            star: 1,
            oath: 1,
            quick: 1,
            lv: 20,
          })),
          wave,
        });
        LF.scene.show(A.battle, C.place, stage);
        Object.assign(A, { phase: 'fight', acc: 0, tau: 0, part: 1 });
        LF.scene.mile = LF.scene.world;
        const b = A.battle,
          me = b.units.find(u => u.id === id);
        window.step = () => window.loop((window.now += 1000 / 60));
        for (let i = 0; i < 1500 && me.act?.k !== 'oath' && !b.over; i++) {
          for (const u of b.units) if (!u.side && u !== me) u.charge = Math.min(u.charge, 40);
          me.hp = me.max;
          if (b.t > 24) {
            me.charge = 100;
            for (const u of b.units) if (!u.side && u !== me && !u.dead) u.hp = Math.min(u.hp, u.max * 0.6);
            if (id === 'ingolf' && b.t === 25) {
              const x = b.units.find(u => !u.side && u !== me);
              if (!x.dead)
                b.hurt(
                  b.units.find(u => u.side && !u.dead),
                  x,
                  x.hp * 9,
                  { trick: true },
                );
            }
          }
          window.step();
        }
        window.stepped = 0;
        window.until = t => {
          for (; window.stepped < t * 60; window.stepped++) window.step();
        };
        return `${id} at ${b.t / 10} s, ${b.over ? 'over' : me.act?.k}`;
      },
      { stage, id },
    );
    console.log(began);
    for (const t of at) {
      await page.evaluate(t => until(t), t);
      await page.waitForTimeout(40);
      await shot(say.W || say.WHOLE ? null : { x: 0, y: 130, width: 390, height: 520 });
    }
  }
};
