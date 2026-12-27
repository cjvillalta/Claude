/* looking along the river. LIST=1,51 which stages, DOWN=1 pulls the map down as far as it goes */
import { quiet, stand } from '../browser.mjs';

export default async ({ page, say, wait, shot }) => {
  await quiet(page);
  for (const n of (say.LIST || '1,66,113,187').split(',').map(Number)) {
    await stand(page, n, 6);
    await page.evaluate(down => {
      const M = LF.sail;
      M.stop();
      M.browse();
      if (down) M.look = M.hold(1e5);
    }, say.DOWN);
    await wait(2200);
    await shot();
  }
};
