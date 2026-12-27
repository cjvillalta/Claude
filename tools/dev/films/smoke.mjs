/* one look at everything that draws a figure: placing, a fight, changelings with and without somebody opposite, a win, the map, the hall */
import { quiet, stand } from '../browser.mjs';

export default async ({ page, wait, shot }) => {
  await quiet(page);
  await stand(page, 104);
  await page.evaluate(() => LF.app.arrange(true));
  await wait(700);
  await shot();
  await page.evaluate(() => {
    const A = LF.app,
      board = A.S.board;
    A.S.auto = false;
    for (const id of Object.keys(board)) if (board[id][1] > 1) delete board[id];
    A.enter(true);
    A.arrange(true);
  });
  await wait(1300);
  await shot();
  await page.evaluate(() => {
    const A = LF.app;
    A.S.auto = true;
    LF.game.autoBoard(A.S);
    A.enter(true);
    A.arrange(false);
    A.fight();
  });
  await wait(2600);
  await shot();
  await page.evaluate(() => {
    for (const u of LF.app.battle.units) if (u.side) u.hp = 1;
  });
  await wait(1500);
  await shot();
  await wait(2500);
  await shot();
  await page.evaluate(() => LF.ui.open('band'));
  await wait(900);
  await shot();
  const missing = await page.evaluate(() => [...LF.scene.figs.values()].filter(f => !f.film).map(f => f.id));
  console.log(missing.length ? `no pictures for ${missing}` : 'everybody has their pictures');
};
