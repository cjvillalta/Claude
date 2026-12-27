/* starting over: the card with Kraka's advice, the hall, the fires going out on the map, the ashes, the fire being fed, and the first steps after it.
   STAGE=109 where they are stuck, FIRE=12 the fire they have, LEVEL=88 everybody's level, RUNS=1 not for the first time */
import { quiet, stand } from '../browser.mjs';

export default async ({ page, say, wait, shot }) => {
  const see = (f, q) => page.evaluate(f, q),
    until = async f => {
      for (let i = 0; i < 80 && !(await see(f)); i++) await wait(100);
    };
  await quiet(page);
  await see(() => (document.querySelector('#note').style.display = ''));
  await stand(page, +(say.STAGE || 109), 8);
  await see(
    ([fire, level, runs]) => {
      const A = LF.app,
        S = A.S;
      Object.assign(S, { fire, runs, embers: 12, silver: 1e3, wall: S.stage, tries: 1 });
      for (const id in S.heroes) S.heroes[id].lv = S.board[id] ? level : 20;
      A.enter(true);
      LF.ui.build();
      for (let i = 0; i < 4000 && A.phase !== 'lost'; i++) A.advance(0.05);
    },
    [+(say.FIRE || 12), +(say.LEVEL || 88), +(say.RUNS || 0)],
  );
  await until(() => LF.ui.counted?.sum);
  await wait(700);
  await shot();
  const told = await see(() => !document.querySelector('#wall .ash').hidden);
  console.log(told ? 'Kraka says it is worth it' : 'Kraka says nothing about it');
  await page.tap(told ? '#wall [data-do=fire]' : '[data-tab=hall]');
  await wait(900);
  await see(() => document.querySelector('#rek').scrollIntoView({ block: 'end' }));
  await wait(200);
  await shot();
  await page.tap('#rek');
  await wait(900);
  await shot();
  await page.tap('#sheet [data-yes]');
  await wait(1300);
  await shot();
  await until(() => document.querySelector('.ashes'));
  await wait(900);
  await shot();
  await page.tap('.ashes .btn');
  await wait(900);
  await shot();
  await until(() => document.querySelector('.ashes .btn.go'));
  await wait(500);
  await shot();
  await page.tap('.ashes .btn');
  await wait(1100);
  await shot();
};
