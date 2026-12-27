/* the band waiting in some places. LIST=52,108 which stages */
import { quiet, stand } from '../browser.mjs';

export default async ({ page, say, wait, shot }) => {
  await quiet(page);
  for (const n of (say.LIST || '1,12,24,36,48').split(',').map(Number)) {
    await stand(page, n);
    await page.evaluate(() => LF.app.arrange(true));
    await wait(500);
    await shot();
  }
};
