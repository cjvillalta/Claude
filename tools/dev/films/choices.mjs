/* the big question at the end of every hall */
import { quiet } from '../browser.mjs';

export default async ({ page, wait, shot }) => {
  await quiet(page);
  for (const hall of await page.evaluate(() => LF.halls.map(h => h.id))) {
    await page.evaluate(hall => {
      const before = LF.halls.slice(
        0,
        LF.halls.findIndex(h => h.id === hall),
      );
      LF.app.S.choices = Object.fromEntries(before.map(h => [h.id, 'settle']));
      if (!document.querySelector('#sheet').hidden) LF.ui.close();
      LF.ui.choice(hall, () => {});
    }, hall);
    await wait(800);
    await shot();
  }
};
