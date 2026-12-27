/* the magpie with the purse: she crosses the board, is tapped, and drops it. STAGE=48, AT="0.9 1.1 1.3 2.2 3" seconds after she comes, WALL=1 while they earn behind a boss, TAB=band with that tab open */
import { quiet, stand } from '../browser.mjs';

export default async ({ page, say, wait, shot }) => {
  const stage = +(say.STAGE || 48);
  await quiet(page);
  await stand(page, stage, Math.min(12, 2 + stage / 10));
  await page.evaluate(
    async ([wall, tab]) => {
      const A = LF.app;
      if (wall) {
        A.S.wall = A.S.stage + 1;
        A.S.tries = 1;
      }
      delete A.S.told.magpie;
      A.S.tally.purses = 0;
      await LF.scene.sheet('magpie');
      A.enter(true);
      if (tab) LF.ui.open(tab);
      await new Promise(r => setTimeout(r, 1200));
      LF.magpie.in = 0;
    },
    [!!say.WALL, say.TAB],
  );
  let was = 0;
  for (const t of (say.AT || '0.9 1.1 1.3 2.2 3').split(' ').map(Number)) {
    await wait((t - was) * 1000);
    was = t;
    await shot();
  }
  const [x, y] = await page.evaluate(() => {
    const [x, y] = LF.magpie.at;
    return LF.scene.toScreen(x, y);
  });
  await page.mouse.click(x, y);
  for (const t of [150, 200, 250, 300, 900]) {
    await wait(t);
    await shot();
  }
};
