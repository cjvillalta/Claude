/* the gate, and the giants behind it. WHO=skrymir,logi which of them */
import { quiet, stand } from '../browser.mjs';

export default async ({ page, say, wait, shot }) => {
  await quiet(page);
  await stand(page, 201, 9);
  for (const id of (say.WHO || 'skrymir,logi,hugi,cat,elli,host').split(',')) {
    await page.evaluate(async id => {
      const A = LF.app;
      A.atGate = null;
      LF.game.giantNow = () => LF.giants.find(g => g.id === id);
      A.S.doors.giant = 2;
      await A.toGate();
      A.part = 0.999;
    }, id);
    await wait(2600);
    await shot();
    await page.evaluate(() => {
      const b = LF.app.battle;
      for (const u of b.units) if (u.side && u.trick) u.trick.at = b.t;
    });
    await wait(1150);
    await shot();
  }
};
