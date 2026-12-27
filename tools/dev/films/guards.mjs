/* the map before a boss: what he is guarding. LIST=10,20 which bosses */
import { quiet, stand } from '../browser.mjs';

export default async ({ page, say, wait, shot }) => {
  await quiet(page);
  for (const n of (say.LIST || '10,20,30,40,50,60,100,170').split(',').map(Number)) {
    await stand(page, n - 1, Math.min(12, 2 + n / 10));
    await page.evaluate(() => {
      const A = LF.app;
      for (const u of A.battle.units) if (u.side) u.hp = u.max = 1;
      for (let i = 0; i < 4000 && A.phase !== 'won'; i++) A.advance(0.05);
    });
    await wait(3400);
    await shot();
  }
};
