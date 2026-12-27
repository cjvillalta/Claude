/* the last moment of a fight, a picture every EVERY milliseconds. STAGE=4 which one, K=6 how strong the band is (0.2 loses), EVERY=250, COUNT=8 */
import { quiet, stand } from '../browser.mjs';

export default async ({ page, say, shot }) => {
  await quiet(page);
  await stand(page, +(say.STAGE || 4), +(say.K || 6));
  await page.evaluate(
    ({ win }) => {
      const A = LF.app;
      for (const u of A.battle.units) if (!!u.side === win) u.hp = u.max = 1;
      const loop = A.loop.bind(A);
      let now = performance.now();
      A.loop = () => {};
      window.ahead = ms => {
        for (let k = 0; k < ms / 16.7; k++) loop((now += 16.7));
      };
      for (let i = 0; i < 4000 && A.phase !== 'won' && A.phase !== 'lost'; i++) loop((now += 16.7));
    },
    { win: +(say.K || 6) >= 1 },
  );
  for (let i = 0; i < +(say.COUNT || 8); i++) {
    await shot();
    await page.evaluate(ms => window.ahead(ms), +(say.EVERY || 250));
    await page.waitForTimeout(60);
  }
};
