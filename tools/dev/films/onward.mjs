/* from a win to the next fight, in real time and with a real finger: the boat waits on the map, the button is tapped, the boat sails. LIST=12,19 which stages are won */
import { quiet, stand } from '../browser.mjs';

export default async ({ page, say, wait, shot }) => {
  await quiet(page);
  for (const n of (say.LIST || '12,19').split(',').map(Number)) {
    await stand(page, n, 6);
    await page.evaluate(() => {
      const A = LF.app;
      for (const u of A.battle.units) if (u.side) u.hp = u.max = 1;
      for (let i = 0; i < 4000 && A.phase !== 'won'; i++) A.advance(0.05);
    });
    const told = () =>
      page.evaluate(
        () =>
          `${LF.app.phase}, map ${LF.sail.phase || 'shut'}, stage ${LF.app.S.stage}: ${document.querySelector('#rivergo').textContent}`,
      );
    await wait(2600);
    console.log(await told());
    await shot();
    await page.tap('#rivergo');
    await wait(1100);
    console.log(await told());
    await shot();
    await wait(3000);
    console.log(await told());
    await shot();
  }
};
